import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DESCRIPTION_MAX,
  ENQUIRY_SUCCESS_MESSAGE,
  ENQUIRY_TOPIC_OPTIONS,
  checkSpam,
  recordSubmission,
  submitEnquiry,
  requestEnquiryTopic,
  subscribeToEnquiryTopic,
  validateEnquiry,
  FIELD_ORDER,
  type EnquiryErrors,
  type EnquiryTopic,
} from "@/lib/enquiry";
import { whatsappLink, whatsappMessage } from "@/lib/whatsapp";

type Status = "idle" | "sending" | "sent" | "error";
type FieldName = keyof EnquiryErrors;

// Taller than the default controls so they are comfortable to tap on phones.
const control =
  "h-11 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-destructive/40";

function readValues(form: HTMLFormElement) {
  const fd = new FormData(form);
  return { ...Object.fromEntries(fd), callback_requested: fd.get("callback_requested") === "on" };
}

export function EnquiryForm() {
  const startedAt = useRef(Date.now());
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [callback, setCallback] = useState(false);
  const [topic, setTopic] = useState<EnquiryTopic | "">("");
  const formRef = useRef<HTMLFormElement>(null);
  // A ref as well as state: two submits in the same tick must not both get through.
  const busy = useRef(false);
  // Set while the Send button is being pressed, so a message appearing on blur cannot move the
  // button out from under the pointer and swallow the click.
  const pressingSubmit = useRef(false);
  const sending = status === "sending";

  // Page buttons such as "Discuss your UAE setup" pre-select a topic; visitors can still change it.
  useEffect(
    () =>
      subscribeToEnquiryTopic((next) => {
        setTopic(next);
        setErrors(({ topic: _cleared, ...rest }) => rest);
      }),
    [],
  );

  // Re-checks one field so its message appears or clears as soon as the visitor leaves or fixes it.
  function recheck(name: FieldName) {
    const form = formRef.current;
    if (!form) return;
    const result = validateEnquiry(readValues(form));
    const message = result.ok ? undefined : result.errors[name];
    setErrors(({ [name]: _previous, ...rest }) => (message ? { ...rest, [name]: message } : rest));
  }
  function fieldNameOf(target: EventTarget): FieldName | null {
    const name = (target as HTMLElement).getAttribute?.("name");
    return FIELD_ORDER.find((key) => key === name) ?? null;
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return;
    const form = e.currentTarget;
    const checked = validateEnquiry(readValues(form));
    if (!checked.ok) {
      setErrors(checked.errors);
      toast.error("Please check the highlighted fields.");
      form.querySelector<HTMLElement>(`[name="${checked.firstField}"]`)?.focus();
      return;
    }
    setErrors({});

    const spam = checkSpam(checked.data, {
      honeypot: checked.data.hp_website,
      startedAt: startedAt.current,
    });
    if (spam) {
      toast.error(spam);
      return;
    }

    busy.current = true;
    setStatus("sending");
    const result = await submitEnquiry(checked.data);
    busy.current = false;
    if (result.ok) {
      recordSubmission(checked.data);
      setStatus("sent");
      return;
    }
    if (result.reason === "invalid") {
      setErrors(result.errors);
      setStatus("idle");
      toast.error("Please check the highlighted fields.");
      const first = FIELD_ORDER.find((key) => result.errors[key]);
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    if (result.reason === "rate-limited") {
      toast.error("Too many enquiries. Please try again later.");
    }
    setStatus("error");
  }

  if (status === "sent") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-2xl border border-border bg-card p-10 text-center shadow-card"
        role="status"
      >
        <motion.span
          className="mx-auto block w-fit"
          initial={{ scale: 0, rotate: -45 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }}
        >
          <CheckCircle2 className="h-12 w-12 text-primary" />
        </motion.span>
        <h3 className="mt-4 text-2xl font-bold text-card-foreground">Enquiry sent</h3>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">{ENQUIRY_SUCCESS_MESSAGE}</p>
        <Button
          variant="ghost"
          className="mt-6"
          onClick={() => {
            setStatus("idle");
            setCallback(false);
            startedAt.current = Date.now();
          }}
        >
          Send another enquiry
        </Button>
      </motion.div>
    );
  }

  const field = (name: FieldName) => ({
    id: name,
    name,
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `${name}-err` : undefined,
  });
  const err = (name: FieldName) =>
    errors[name] ? (
      <p id={`${name}-err`} className="text-sm text-destructive">
        {errors[name]}
      </p>
    ) : null;

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onBlur={(event) => {
        if (pressingSubmit.current) {
          pressingSubmit.current = false;
          return;
        }
        const name = fieldNameOf(event.target);
        if (name) recheck(name);
      }}
      onChange={(event) => {
        const name = fieldNameOf(event.target);
        if (name && errors[name]) recheck(name);
      }}
      noValidate
      aria-label="Enquiry form"
      aria-busy={sending}
      className="relative grid gap-5 rounded-2xl border border-border bg-card p-5 text-left shadow-card transition-[box-shadow,border-color] duration-300 focus-within:border-primary/40 focus-within:shadow-cta sm:grid-cols-2 sm:p-8"
    >
      {/* Honeypot: hidden from people, tempting to bots */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="hp_website">Website</label>
        <input id="hp_website" name="hp_website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="full_name">Full name *</Label>
        <Input
          {...field("full_name")}
          required
          autoComplete="name"
          placeholder="John Smith"
          maxLength={120}
          className={control}
        />
        {err("full_name")}
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="email">Email *</Label>
        <Input
          {...field("email")}
          required
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@company.com"
          maxLength={254}
          className={control}
        />
        {err("email")}
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="company">Company (optional)</Label>
        <Input
          {...field("company")}
          autoComplete="organization"
          placeholder="Your company name"
          maxLength={150}
          className={control}
        />
        {err("company")}
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="topic">What can we help with? *</Label>
        <select
          {...field("topic")}
          required
          value={topic}
          onChange={(event) => {
            const next = event.target.value as EnquiryTopic | "";
            setTopic(next);
            // Tells the WhatsApp links which topic the visitor picked by hand.
            if (next) requestEnquiryTopic(next);
          }}
          className={`${control} w-full cursor-pointer rounded-md border border-input bg-card px-3 text-base text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring md:text-sm ${topic === "" ? "text-muted-foreground" : ""}`}
        >
          <option value="" disabled>
            Choose a topic
          </option>
          {ENQUIRY_TOPIC_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {err("topic")}
      </div>
      <div className="grid content-start gap-2 sm:col-span-2">
        <Label htmlFor="description">Tell us a little about what you need *</Label>
        <Textarea
          {...field("description")}
          required
          rows={4}
          placeholder="e.g. We want to collect local payments in a new market."
          maxLength={DESCRIPTION_MAX}
          className="aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-destructive/40"
        />
        {err("description")}
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="phone">{callback ? "Phone number *" : "Phone number (optional)"}</Label>
        <Input
          {...field("phone")}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          aria-required={callback}
          placeholder="+971 50 123 4567"
          maxLength={32}
          className={control}
        />
        {err("phone")}
      </div>
      <label
        htmlFor="callback_requested"
        className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-foreground sm:mt-6 sm:self-start"
      >
        <input
          id="callback_requested"
          name="callback_requested"
          type="checkbox"
          checked={callback}
          onChange={(event) => {
            setCallback(event.target.checked);
            if (errors.phone) recheck("phone");
          }}
          className="h-5 w-5 shrink-0 cursor-pointer accent-primary"
        />
        <span>Please call me back (a phone number is needed for this)</span>
      </label>
      {status === "error" && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground sm:col-span-2"
        >
          We couldn’t send your enquiry. Please try again in a moment, or{" "}
          <a
            href={whatsappLink(whatsappMessage(topic))}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-primary underline underline-offset-4"
          >
            contact us on WhatsApp
          </a>
          .
        </div>
      )}
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">Fields marked * are required.</p>
        <Button
          type="submit"
          variant="hero"
          size="xl"
          disabled={sending}
          onPointerDown={() => (pressingSubmit.current = true)}
          className="w-full sm:w-auto"
        >
          {sending ? <Loader2 className="animate-spin" /> : <Send />}
          {sending ? "Sending…" : "Send enquiry"}
        </Button>
      </div>
    </form>
  );
}
