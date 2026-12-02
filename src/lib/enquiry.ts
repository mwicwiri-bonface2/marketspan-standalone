import { z } from "zod";
import axios, { type AxiosInstance } from "axios";
import { siteConfig } from "@/config/site";

export const ENQUIRY_SUCCESS_MESSAGE =
  "Thanks for reaching out to Marketspan. We've received your enquiry and will be in touch within 48 hours.";

/**
 * Optional, international phone numbers: any country code, common separators, 7 to 15 digits
 * (the E.164 maximum). Empty is valid; whether it is required depends on the callback option.
 */
export function isValidPhone(value: string) {
  const v = value.trim();
  if (v === "") return true;
  if (!/^\+?[0-9\s().-]+$/.test(v)) return false;
  const digits = v.replace(/\D/g, "").length;
  return digits >= 7 && digits <= 15;
}

/**
 * Options for "What can we help with?". Buttons on the page can pre-select one of these.
 * Each `value` is the exact stored value of the backend's Enquiry.Topic choices (what we send in
 * the `topic` field); each `label` is the text the visitor sees. Keep both lists identical to the
 * backend's TextChoices.
 */
export const ENQUIRY_TOPIC_OPTIONS = [
  { value: "cross-border-payments", label: "Cross-border payments" },
  { value: "choosing-a-payment-partner", label: "Choosing a payment partner" },
  { value: "API-integration-planning", label: "API integration planning" },
  { value: "UAE-business-setup", label: "UAE Business Setup" },
  { value: "Other", label: "Other" },
] as const;
export const ENQUIRY_TOPICS = [
  "cross-border-payments",
  "choosing-a-payment-partner",
  "API-integration-planning",
  "UAE-business-setup",
  "Other",
] as const;
export type EnquiryTopic = (typeof ENQUIRY_TOPICS)[number];

// The backend accepts up to 5,000 characters of description.
export const DESCRIPTION_MAX = 5000;

// Mirrors the backend serializer for POST /api/v1/enquiries/ (same field names and limits).
export const enquirySchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(1, "Please enter your full name")
    .max(120, "Full name must be 120 characters or fewer"),
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address")
    .max(254, "Email must be 254 characters or fewer")
    .email("Enter a valid email address"),
  company: z.string().trim().max(150, "Company name must be 150 characters or fewer"),
  phone: z
    .string()
    .trim()
    .max(32, "Phone number must be 32 characters or fewer")
    .refine(isValidPhone, "Enter a valid phone number, including the country code"),
  callback_requested: z.boolean().default(false),
  topic: z.enum(ENQUIRY_TOPICS, { error: "Please choose what we can help with" }),
  description: z
    .string()
    .trim()
    .min(10, "Please tell us what you need in at least 10 characters")
    .max(DESCRIPTION_MAX, "Please keep this to 5,000 characters or fewer"),
  hp_website: z.string().default(""),
});
export type EnquiryData = z.infer<typeof enquirySchema>;
export type EnquiryErrors = Partial<Record<keyof EnquiryData, string>>;

export const FIELD_ORDER = [
  "full_name",
  "email",
  "company",
  "topic",
  "description",
  "phone",
] as const;

export type ValidationResult =
  | { ok: true; data: EnquiryData }
  | { ok: false; errors: EnquiryErrors; firstField: (typeof FIELD_ORDER)[number] };

/** Validates the form values. The phone number is required only when a callback is requested. */
export function validateEnquiry(raw: unknown): ValidationResult {
  const result = enquirySchema.safeParse(raw);
  const errors: EnquiryErrors = {};
  if (!result.success) {
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof EnquiryData | undefined;
      if (key) errors[key] ??= issue.message;
    }
  }
  const values = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const wantsCallback = values["callback_requested"] === true;
  const phone = typeof values["phone"] === "string" ? values["phone"].trim() : "";
  if (wantsCallback && phone === "") {
    errors.phone = "Please add a phone number so we can call you back";
  }
  const firstField = FIELD_ORDER.find((key) => errors[key]);
  if (result.success && !firstField) return { ok: true, data: result.data };
  return { ok: false, errors, firstField: firstField ?? "full_name" };
}

// ---- Topic pre-selection ----

const TOPIC_EVENT = "marketspan-enquiry-topic";

/** Called by page buttons ("Discuss your UAE setup") to pre-select a topic in the one enquiry form. */
export function requestEnquiryTopic(topic: EnquiryTopic) {
  window.dispatchEvent(new CustomEvent<EnquiryTopic>(TOPIC_EVENT, { detail: topic }));
}

export function subscribeToEnquiryTopic(onTopic: (topic: EnquiryTopic) => void) {
  const listener = (event: Event) => {
    const topic = (event as CustomEvent<unknown>).detail;
    if (ENQUIRY_TOPICS.some((known) => known === topic)) onTopic(topic as EnquiryTopic);
  };
  window.addEventListener(TOPIC_EVENT, listener);
  return () => window.removeEventListener(TOPIC_EVENT, listener);
}

// ---- Client-side anti-spam (best effort; a server-side check must repeat these rules) ----

const STORAGE_KEY = "ms_enquiry_log";
export const COOLDOWN_MS = 10 * 60 * 1000;
export const MIN_FILL_MS = 3000;

const logEntrySchema = z.object({ at: z.number().finite(), fingerprint: z.string() });
type LogEntry = z.infer<typeof logEntrySchema>;

export function fingerprint(d: Pick<EnquiryData, "email" | "phone">) {
  return `${d.email.toLowerCase()}|${d.phone.replace(/\D/g, "")}`;
}

export function readLog(): LogEntry[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(data)) return [];
    return data.flatMap((entry: unknown) => {
      const result = logEntrySchema.safeParse(entry);
      return result.success ? [result.data] : [];
    });
  } catch {
    return [];
  }
}

export function checkSpam(
  d: Pick<EnquiryData, "email" | "phone">,
  opts: { honeypot: string; startedAt: number; now?: number; log?: LogEntry[] },
): string | null {
  const now = opts.now ?? Date.now();
  if (opts.honeypot) return "Submission blocked.";
  if (now - opts.startedAt < MIN_FILL_MS)
    return "That was quick! Please review your details and try again.";
  const log = opts.log ?? readLog();
  const recent = log.filter((e) => now - e.at < COOLDOWN_MS);
  if (recent.some((e) => e.fingerprint === fingerprint(d)))
    return "We already have your enquiry. Please wait a few minutes before sending another.";
  if (recent.length >= 3) return "Too many enquiries. Please try again later.";
  return null;
}

/** Call only after an enquiry has actually been delivered. */
export function recordSubmission(d: Pick<EnquiryData, "email" | "phone">) {
  const now = Date.now();
  const log = readLog().filter((e) => now - e.at < 24 * 60 * 60 * 1000);
  log.push({ at: now, fingerprint: fingerprint(d) });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(log));
  } catch {
    // Spam bookkeeping is best effort and never affects whether the enquiry was sent.
  }
}

// ---- Delivery ----

/** Shared client for the Marketspan backend. Relative base URL: the site is served by the same server. */
export const api = axios.create({
  baseURL: siteConfig.apiBaseUrl,
  timeout: 15000,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
  withCredentials: true,
  xsrfCookieName: "csrftoken",
  xsrfHeaderName: "X-CSRFToken",
});

export type SubmitResult =
  | { ok: true }
  | { ok: false; reason: "invalid"; errors: EnquiryErrors }
  | { ok: false; reason: "network" | "rejected" | "server" | "rate-limited" };

export interface SubmitOptions {
  client?: AxiosInstance;
  path?: string;
}

const FIELDS = [
  "full_name",
  "email",
  "company",
  "phone",
  "callback_requested",
  "topic",
  "description",
] as const;

/** Turns a validation response such as {"email": ["Enter a valid email."]} into field errors. */
export function fieldErrorsFrom(body: unknown): EnquiryErrors {
  const errors: EnquiryErrors = {};
  if (typeof body !== "object" || body === null) return errors;
  const source = body as Record<string, unknown>;
  const nested = source["errors"];
  const map = (typeof nested === "object" && nested !== null ? nested : source) as Record<
    string,
    unknown
  >;
  for (const key of FIELDS) {
    const value = map[key];
    const text = Array.isArray(value) ? value[0] : value;
    if (typeof text === "string" && text) errors[key] = text;
  }
  return errors;
}

/** Posts the enquiry to POST /api/v1/enquiries/. Success means the backend answered 2xx. */
export async function submitEnquiry(
  d: EnquiryData,
  opts: SubmitOptions = {},
): Promise<SubmitResult> {
  const client = opts.client ?? api;
  try {
    await client.post(opts.path ?? siteConfig.enquiry.path, {
      full_name: d.full_name,
      email: d.email,
      company: d.company,
      phone: d.phone,
      callback_requested: d.callback_requested,
      topic: d.topic,
      description: d.description,
      hp_website: d.hp_website,
    });
    return { ok: true };
  } catch (error) {
    if (!axios.isAxiosError(error) || !error.response) return { ok: false, reason: "network" };
    const { status, data } = error.response;
    if (status === 400 || status === 422) {
      const errors = fieldErrorsFrom(data);
      if (Object.keys(errors).length > 0) return { ok: false, reason: "invalid", errors };
      return { ok: false, reason: "rejected" };
    }
    if (status === 429) return { ok: false, reason: "rate-limited" };
    if (status >= 500) return { ok: false, reason: "server" };
    return { ok: false, reason: "rejected" };
  }
}
