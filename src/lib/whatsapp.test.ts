import { describe, expect, it } from "vitest";
import { ENQUIRY_TOPICS } from "./enquiry";
import { whatsappLink, whatsappMessage } from "./whatsapp";

describe("WhatsApp contact link", () => {
  it("points at the business WhatsApp number", () => {
    expect(whatsappLink()).toBe("https://wa.me/971586883019");
  });
  it("encodes a prefilled message", () => {
    const url = new URL(whatsappLink("Hi Marketspan & team"));
    expect(url.searchParams.get("text")).toBe("Hi Marketspan & team");
  });
});

describe("WhatsApp prefilled message", () => {
  it("reflects the visitor's enquiry topic", () => {
    expect(whatsappMessage("UAE-business-setup")).toBe(
      "Hello Marketspan, I would like to discuss setting up a business in the UAE. Could we arrange a short introductory call?",
    );
    expect(whatsappMessage("cross-border-payments")).toBe(
      "Hello Marketspan, I would like to discuss cross-border payments for my business. Could we arrange a short introductory call?",
    );
  });
  it("uses a general message when no topic, or Other, is chosen", () => {
    const general =
      "Hello Marketspan, I would like to find out more about your services. Could we arrange a short introductory call?";
    expect(whatsappMessage()).toBe(general);
    expect(whatsappMessage("")).toBe(general);
    expect(whatsappMessage("Other")).toBe(general);
  });
  it("gives every topic one clean line that survives the link", () => {
    for (const topic of ENQUIRY_TOPICS) {
      const message = whatsappMessage(topic);
      expect(message, topic).toMatch(
        /^Hello Marketspan, I would like .+\. Could we arrange a short introductory call\?$/,
      );
      expect(message, topic).not.toMatch(/\s{2,}|\n/);
      expect(new URL(whatsappLink(message)).searchParams.get("text"), topic).toBe(message);
    }
  });
});
