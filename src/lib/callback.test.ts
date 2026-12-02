import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import {
  checkSpam,
  fingerprint,
  whatsappLink,
  readLog,
  recordSubmission,
  deliverCallback,
  buildWhatsAppMessage,
  callbackSchema,
  MIN_FILL_MS,
  COOLDOWN_MS,
  type CallbackData,
} from "./callback";

const d: CallbackData = {
  name: "Jane Doe",
  email: "j@x.com",
  phone: "+254 700 000000",
  interest: "Cross-border payments",
};

describe("callback rules", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());
  it("sends to the business WhatsApp number", () => {
    expect(whatsappLink()).toBe("https://wa.me/254702698797");
  });
  it("blocks honeypot fills", () => {
    expect(checkSpam(d, { honeypot: "bot", startedAt: 0, now: 10000, log: [] })).not.toBeNull();
  });
  it("blocks duplicate within cooldown, allows after", () => {
    const log = [{ at: 0, fingerprint: fingerprint(d) }];
    expect(checkSpam(d, { honeypot: "", startedAt: 0, now: 60000, log })).not.toBeNull();
    expect(checkSpam(d, { honeypot: "", startedAt: 0, now: COOLDOWN_MS + 1, log })).toBeNull();
  });
  it("ignores saved data that is not an array", () => {
    localStorage.setItem("ms_callback_log", "{}");
    expect(readLog()).toEqual([]);
    expect(checkSpam(d, { honeypot: "", startedAt: 0, now: 10000 })).toBeNull();
  });
  it("ignores broken JSON", () => {
    localStorage.setItem("ms_callback_log", "{broken");
    expect(readLog()).toEqual([]);
  });
  it("retains valid spam entries while discarding invalid ones", () => {
    const valid = { at: 1000, fingerprint: fingerprint(d) };
    localStorage.setItem("ms_callback_log", JSON.stringify([null, { at: "1000" }, valid]));
    expect(readLog()).toEqual([valid]);
    expect(checkSpam(d, { honeypot: "", startedAt: 0, now: 10000 })).not.toBeNull();
  });
  it("does not fail delivery bookkeeping when browser storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("Storage denied");
    });
    expect(() => recordSubmission(d)).not.toThrow();
  });
  it("tolerates unavailable browser storage when checking spam", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage denied");
    });
    expect(checkSpam(d, { honeypot: "", startedAt: 0, now: 10000 })).toBeNull();
  });
  it("reports a blocked WhatsApp window rather than successful opening", () => {
    vi.spyOn(window, "open").mockReturnValue(null);
    expect(deliverCallback(d)).toBe(false);
  });
  it("preserves the three-second minimum fill time", () => {
    expect(MIN_FILL_MS).toBe(3000);
    expect(checkSpam(d, { honeypot: "", startedAt: 0, now: 2999, log: [] })).not.toBeNull();
    expect(checkSpam(d, { honeypot: "", startedAt: 0, now: 3000, log: [] })).toBeNull();
  });
  it("preserves the three-request burst limit", () => {
    const log = [1, 2, 3].map((n) => ({ at: 1000, fingerprint: `other-${n}` }));
    expect(checkSpam(d, { honeypot: "", startedAt: 0, now: 10000, log })).not.toBeNull();
    expect(
      checkSpam(d, { honeypot: "", startedAt: 0, now: 10000, log: log.slice(0, 2) }),
    ).toBeNull();
  });
  it("keeps required callback fields and message encoding after the schema upgrade", () => {
    expect(callbackSchema.safeParse(d).success).toBe(true);
    expect(callbackSchema.safeParse({ ...d, email: "invalid" }).success).toBe(false);
    expect(callbackSchema.safeParse({ ...d, name: "" }).success).toBe(false);
    const url = new URL(whatsappLink(buildWhatsAppMessage(d)));
    expect(url.searchParams.get("text")).toContain("Name: Jane Doe");
    expect(url.searchParams.get("text")).toContain("Email: j@x.com");
  });
});
