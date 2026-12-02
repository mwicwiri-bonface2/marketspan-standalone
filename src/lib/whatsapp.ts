import { siteConfig } from "@/config/site";
import type { EnquiryTopic } from "@/lib/enquiry";

/** Direct WhatsApp contact link. Independent of the enquiry form. */
export function whatsappLink(text?: string) {
  const base = `https://wa.me/${siteConfig.whatsappNumber}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

const CLOSING = "Could we arrange a short introductory call?";

// What the visitor wants to talk about, for each enquiry topic. "Other" uses the general wording.
const SUBJECTS: Partial<Record<EnquiryTopic, string>> = {
  "cross-border-payments": "I would like to discuss cross-border payments for my business.",
  "choosing-a-payment-partner": "I would like help choosing a payment partner for my business.",
  "API-integration-planning": "I would like to discuss planning a payment API integration.",
  "UAE-business-setup": "I would like to discuss setting up a business in the UAE.",
};

/** The message a visitor starts with on WhatsApp, worded for the topic they chose when known. */
export function whatsappMessage(topic?: EnquiryTopic | "" | null) {
  const subject =
    (topic ? SUBJECTS[topic] : undefined) ?? "I would like to find out more about your services.";
  return `Hello Marketspan, ${subject} ${CLOSING}`;
}
