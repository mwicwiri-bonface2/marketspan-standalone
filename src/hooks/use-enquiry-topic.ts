import { useEffect, useState } from "react";
import { subscribeToEnquiryTopic, type EnquiryTopic } from "@/lib/enquiry";

/** The enquiry topic the visitor last chose, from a page button or the form; null until then. */
export function useEnquiryTopic() {
  const [topic, setTopic] = useState<EnquiryTopic | null>(null);
  useEffect(() => subscribeToEnquiryTopic(setTopic), []);
  return topic;
}
