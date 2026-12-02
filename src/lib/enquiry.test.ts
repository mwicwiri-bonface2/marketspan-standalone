import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  COOLDOWN_MS,
  ENQUIRY_TOPICS,
  ENQUIRY_SUCCESS_MESSAGE,
  MIN_FILL_MS,
  checkSpam,
  fingerprint,
  isValidPhone,
  readLog,
  recordSubmission,
  submitEnquiry,
  validateEnquiry,
  type EnquiryData,
} from "./enquiry";

const valid: EnquiryData = {
  full_name: "John Smith",
  email: "john@company.com",
  company: "Acme FZ-LLC",
  phone: "",
  callback_requested: false,
  topic: "cross-border-payments",
  description: "We want to collect payments from customers in East Africa.",
  hp_website: "",
};

describe("enquiry validation", () => {
  it("accepts a submission without a phone number", () => {
    expect(validateEnquiry(valid).ok).toBe(true);
  });

  it("accepts international phone numbers from any country", () => {
    for (const phone of [
      "+971 50 123 4567",
      "+44 20 7946 0958",
      "+1 (415) 555-0132",
      "+254702698797",
      "0044 20 7946 0958",
      "+91 98765 43210",
    ]) {
      expect(isValidPhone(phone), phone).toBe(true);
      expect(validateEnquiry({ ...valid, phone }).ok, phone).toBe(true);
    }
  });

  it("rejects values that are not phone numbers", () => {
    for (const phone of ["abc", "123", "++441234567890", "+44 20 7946 0958 1234 5678"]) {
      expect(isValidPhone(phone), phone).toBe(false);
      expect(validateEnquiry({ ...valid, phone }).ok, phone).toBe(false);
    }
  });

  it("requires a phone number only when a callback is requested", () => {
    const result = validateEnquiry({ ...valid, callback_requested: true, phone: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.phone).toMatch(/call you back/i);
      expect(result.firstField).toBe("phone");
    }
    expect(
      validateEnquiry({ ...valid, callback_requested: true, phone: "+971 50 123 4567" }).ok,
    ).toBe(true);
  });

  it("requires name, email, a topic and a description", () => {
    for (const patch of [
      { full_name: "" },
      { email: "nope" },
      { topic: "" },
      { topic: "Something else" },
      { description: "too short" },
    ]) {
      expect(validateEnquiry({ ...valid, ...patch }).ok).toBe(false);
    }
  });

  it("treats the company as optional", () => {
    expect(validateEnquiry({ ...valid, company: "" }).ok).toBe(true);
  });

  it("accepts personal as well as business email addresses", () => {
    for (const email of ["amina.yusuf@gmail.com", "j.smith@outlook.com", "john@company.com"]) {
      expect(validateEnquiry({ ...valid, email }).ok, email).toBe(true);
    }
  });

  it("uses the agreed confirmation message", () => {
    expect(ENQUIRY_SUCCESS_MESSAGE).toBe(
      "Thanks for reaching out to Marketspan. We've received your enquiry and will be in touch within 48 hours.",
    );
  });
});

describe("serializer limits", () => {
  it("enforces the backend maximum lengths", () => {
    const over = (n: number) => "a".repeat(n + 1);
    for (const [key, max] of [
      ["full_name", 120],
      ["company", 150],
      ["description", 5000],
    ] as const) {
      expect(validateEnquiry({ ...valid, [key]: "a".repeat(Math.max(max, 10)) }).ok, key).toBe(
        true,
      );
      expect(validateEnquiry({ ...valid, [key]: over(max) }).ok, key).toBe(false);
    }
    expect(validateEnquiry({ ...valid, email: `${"a".repeat(246)}@acme.com` }).ok).toBe(false);
    expect(validateEnquiry({ ...valid, phone: "+1 " + "2".repeat(30) }).ok).toBe(false);
  });
  it("requires at least 10 characters of description", () => {
    expect(validateEnquiry({ ...valid, description: "123456789" }).ok).toBe(false);
    expect(validateEnquiry({ ...valid, description: "1234567890" }).ok).toBe(true);
  });
  it("defaults callback_requested to false", () => {
    const { callback_requested: _c, hp_website: _h, ...rest } = valid;
    const r = validateEnquiry(rest);
    expect(r.ok && r.data.callback_requested).toBe(false);
  });
});

describe("enquiry anti-spam", () => {
  type Log = { at: number; fingerprint: string }[];
  const spam = (over: { honeypot?: string; now?: number; log?: Log }) =>
    checkSpam(valid, { honeypot: "", startedAt: 0, now: 10000, log: [], ...over });

  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("blocks honeypot fills", () => {
    expect(spam({ honeypot: "bot" })).not.toBeNull();
  });
  it("blocks duplicates within the cooldown, allows after", () => {
    const log = [{ at: 0, fingerprint: fingerprint(valid) }];
    expect(spam({ now: 60000, log })).not.toBeNull();
    expect(spam({ now: COOLDOWN_MS + 1, log })).toBeNull();
  });
  it("keeps the three-second minimum fill time", () => {
    expect(spam({ now: MIN_FILL_MS - 1 })).not.toBeNull();
    expect(spam({ now: MIN_FILL_MS })).toBeNull();
  });
  it("keeps the three-enquiry burst limit", () => {
    const log = [1, 2, 3].map((n) => ({ at: 1000, fingerprint: `other-${n}` }));
    expect(spam({ log })).not.toBeNull();
    expect(spam({ log: log.slice(0, 2) })).toBeNull();
  });
  it("ignores corrupt stored data", () => {
    localStorage.setItem("ms_enquiry_log", "{broken");
    expect(readLog()).toEqual([]);
    localStorage.setItem("ms_enquiry_log", "{}");
    expect(readLog()).toEqual([]);
  });
  it("survives blocked browser storage", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage denied");
    });
    expect(() => recordSubmission(valid)).not.toThrow();
  });
});

function clientReplying(status: number, data: unknown = {}) {
  const calls: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    calls.push(config);
    const response = { status, statusText: "", headers: {}, config, data };
    if (status >= 200 && status < 300) return response;
    throw new AxiosError("fail", "ERR_BAD_RESPONSE", config, null, response);
  };
  return { client: axios.create({ baseURL: "/api/v1", adapter }), calls };
}

describe("enquiry delivery", () => {
  it("uses the relative /api/v1 base URL, not an external one", async () => {
    const { api } = await import("./enquiry");
    expect(api.defaults.baseURL).toBe("/api/v1");
  });

  it("POSTs the visitor's details to /api/v1/enquiries/ and succeeds on 201", async () => {
    const { client, calls } = clientReplying(201, { id: 1 });
    expect(await submitEnquiry(valid, { client })).toEqual({ ok: true });
    expect(calls[0]?.method).toBe("post");
    expect(`${calls[0]?.baseURL}${calls[0]?.url}`).toBe("/api/v1/enquiries/");
    expect(JSON.parse(String(calls[0]?.data))).toEqual({
      full_name: "John Smith",
      email: "john@company.com",
      company: "Acme FZ-LLC",
      phone: "",
      callback_requested: false,
      topic: "cross-border-payments",
      description: valid.description,
      hp_website: "",
    });
  });

  it("sends each topic exactly as the backend's Enquiry.Topic choices store it", async () => {
    expect([...ENQUIRY_TOPICS]).toEqual([
      "cross-border-payments",
      "choosing-a-payment-partner",
      "API-integration-planning",
      "UAE-business-setup",
      "Other",
    ]);
    for (const topic of ENQUIRY_TOPICS) {
      const { client, calls } = clientReplying(201);
      await submitEnquiry({ ...valid, topic }, { client });
      const body = JSON.parse(String(calls[0]?.data));
      expect(body.topic).toBe(topic);
      expect(body.description).toBe(valid.description);
    }
  });

  it("sends the API integration topic as API-integration-planning", async () => {
    const { client, calls } = clientReplying(201);
    await submitEnquiry({ ...valid, topic: "API-integration-planning" }, { client });
    expect(JSON.parse(String(calls[0]?.data)).topic).toBe("API-integration-planning");
  });

  it("shows a topic error returned by the backend", async () => {
    const { client } = clientReplying(400, { topic: ['"x" is not a valid choice.'] });
    expect(await submitEnquiry(valid, { client })).toEqual({
      ok: false,
      reason: "invalid",
      errors: { topic: '"x" is not a valid choice.' },
    });
  });

  it("returns the backend's field errors on 400", async () => {
    const { client } = clientReplying(400, { email: ["Enter a valid email address."] });
    expect(await submitEnquiry(valid, { client })).toEqual({
      ok: false,
      reason: "invalid",
      errors: { email: "Enter a valid email address." },
    });
  });

  it("does not report success for server errors or rate limits", async () => {
    expect(await submitEnquiry(valid, clientReplying(500))).toEqual({
      ok: false,
      reason: "server",
    });
    expect(await submitEnquiry(valid, clientReplying(429))).toEqual({
      ok: false,
      reason: "rate-limited",
    });
    expect(await submitEnquiry(valid, clientReplying(403))).toEqual({
      ok: false,
      reason: "rejected",
    });
  });

  it("reports network failures", async () => {
    const client = axios.create({
      adapter: async (config) => {
        throw new AxiosError("Network Error", "ERR_NETWORK", config);
      },
    });
    expect(await submitEnquiry(valid, { client })).toEqual({ ok: false, reason: "network" });
  });
});
