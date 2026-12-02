import { z } from "zod";
import { siteConfig } from "@/config/site";

export const callbackSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(100),
  email: z.string().trim().email("Enter a valid email address").max(255),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s()-]{7,20}$/, "Enter a valid phone number"),
  company: z.string().trim().max(120).optional().or(z.literal("")),
  interest: z.enum([
    "Cross-border payments",
    "Payment partnerships",
    "API integration planning",
    "Something else",
  ]),
  preferredTime: z.string().trim().max(60).optional().or(z.literal("")),
  message: z.string().trim().max(1000).optional().or(z.literal("")),
});
export type CallbackData = z.infer<typeof callbackSchema>;

const STORAGE_KEY = "ms_callback_log";
export const COOLDOWN_MS = 10 * 60 * 1000;
export const MIN_FILL_MS = 3000;

const logEntrySchema = z.object({ at: z.number().finite(), fingerprint: z.string() });
type LogEntry = z.infer<typeof logEntrySchema>;

export function fingerprint(d: Pick<CallbackData, "email" | "phone">) {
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

/** Client-side anti-spam. A future server check should repeat these rules. */
export function checkSpam(
  d: CallbackData,
  opts: { honeypot: string; startedAt: number; now?: number; log?: LogEntry[] },
): string | null {
  const now = opts.now ?? Date.now();
  if (opts.honeypot) return "Submission blocked.";
  if (now - opts.startedAt < MIN_FILL_MS)
    return "That was quick! Please review your details and try again.";
  const log = opts.log ?? readLog();
  const recent = log.filter((e) => now - e.at < COOLDOWN_MS);
  if (recent.some((e) => e.fingerprint === fingerprint(d)))
    return "We already have your request. Please wait a few minutes before sending another.";
  if (recent.length >= 3) return "Too many requests. Please try again later.";
  return null;
}

export function recordSubmission(d: CallbackData) {
  const now = Date.now();
  const log = readLog().filter((e) => now - e.at < 24 * 60 * 60 * 1000);
  log.push({ at: now, fingerprint: fingerprint(d) });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(log));
  } catch {
    // Spam bookkeeping is best effort, not confirmation of message delivery.
  }
}

export function buildWhatsAppMessage(d: CallbackData) {
  return [
    "*New callback request — Marketspan website*",
    `Name: ${d.name}`,
    `Phone: ${d.phone}`,
    `Email: ${d.email}`,
    d.company ? `Company: ${d.company}` : null,
    `Interested in: ${d.interest}`,
    d.preferredTime ? `Best time to call: ${d.preferredTime}` : null,
    d.message ? `Message: ${d.message}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

export function whatsappLink(text?: string) {
  const base = `https://wa.me/${siteConfig.whatsappNumber}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/**
 * Delivery channel. Today: open WhatsApp prefilled. Later: replace with a
 * server function that stores the request and sends automatically.
 */
export function deliverCallback(d: CallbackData) {
  const popup = window.open("", "_blank");
  if (!popup) return false;
  // Open synchronously to preserve the browser's user-gesture permission, then
  // sever the opener before navigating. Unlike noopener window.open, this lets
  // the form detect a blocked popup and offer an explicit handoff link.
  popup.opener = null;
  popup.location.replace(whatsappLink(buildWhatsAppMessage(d)));
  return true;
}
