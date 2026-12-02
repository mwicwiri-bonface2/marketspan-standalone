import { useSyncExternalStore } from "react";

export const ENQUIRY_TOPICS = [
  "Cross-border payments",
  "Choosing a payment partner",
  "API integration planning",
  "UAE Business Setup",
  "Other",
] as const;
export type EnquiryTopic = (typeof ENQUIRY_TOPICS)[number];

// One small external store so the homepage buttons can preselect the topic in the enquiry form
// and the form's own dropdown can still change it. Browser-safe, no dependencies.
let current: EnquiryTopic | "" = "";
const listeners = new Set<() => void>();

export function getEnquiryTopic() {
  return current;
}

export function setEnquiryTopic(topic: EnquiryTopic | "") {
  if (topic === current) return;
  current = topic;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useEnquiryTopic() {
  return useSyncExternalStore(subscribe, getEnquiryTopic, () => "" as const);
}
