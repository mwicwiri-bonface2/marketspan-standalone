import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  callbackSchema,
  checkSpam,
  deliverCallback,
  recordSubmission,
  buildWhatsAppMessage,
  whatsappLink,
  type CallbackData,
} from "@/lib/callback";

const interests = callbackSchema.shape.interest.options;
type Errors = Partial<Record<keyof CallbackData, string>>;

export function CallbackForm() {
  const startedAt = useRef(Date.now());
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [handoffUrl, setHandoffUrl] = useState("");
  const [opened, setOpened] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const fd = new FormData(e.currentTarget);
    const parsed = callbackSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) {
      const errs: Errors = {};
      for (const issue of parsed.error.issues)
        errs[issue.path[0] as keyof CallbackData] ??= issue.message;
      setErrors(errs);
      toast.error("Please check the highlighted fields.");
      const firstField = parsed.error.issues[0]?.path[0];
      if (typeof firstField === "string") {
        e.currentTarget.querySelector<HTMLElement>(`[name="${firstField}"]`)?.focus();
      }
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const spam = checkSpam(parsed.data, {
        honeypot: String(fd.get("website") ?? ""),
        startedAt: startedAt.current,
      });
      if (spam) {
        toast.error(spam);
        return;
      }
      const didOpen = deliverCallback(parsed.data);
      setOpened(didOpen);
      setHandoffUrl(whatsappLink(buildWhatsAppMessage(parsed.data)));
      if (didOpen) recordSubmission(parsed.data);
      setDone(true);
      if (didOpen) toast.success("WhatsApp is open with your details — just tap send.");
      else toast.info("Your browser blocked the new window. Open WhatsApp below to continue.");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <motion.div
        initial={false}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-2xl border border-border bg-card p-10 text-center shadow-card"
        role="status"
      >
        <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
        <h3 className="mt-4 text-2xl font-bold text-card-foreground">
          {opened ? "Almost there" : "Continue in WhatsApp"}
        </h3>
        <p className="mt-2 text-muted-foreground">
          {opened
            ? "WhatsApp opened with your request. Send the message to request your callback."
            : "Your browser blocked the new window. Open WhatsApp and send your request."}
        </p>
        <Button asChild variant="hero" className="mt-6">
          <a href={handoffUrl} target="_blank" rel="noopener noreferrer">
            <MessageCircle /> Open WhatsApp
          </a>
        </Button>
        <Button
          variant="ghost"
          className="mt-6"
          onClick={() => {
            setDone(false);
            startedAt.current = Date.now();
          }}
        >
          Submit another request
        </Button>
      </motion.div>
    );
  }

  const field = (name: keyof CallbackData) => ({
    id: name,
    name,
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `${name}-err` : undefined,
  });
  const Err = ({ name }: { name: keyof CallbackData }) =>
    errors[name] ? (
      <p id={`${name}-err`} className="text-sm text-destructive">
        {errors[name]}
      </p>
    ) : null;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid gap-5 rounded-2xl border border-border bg-card p-6 text-left shadow-card sm:grid-cols-2 sm:p-8"
    >
      {/* Honeypot: hidden from people, tempting to bots */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="name">Full name *</Label>
        <Input
          {...field("name")}
          required
          autoComplete="name"
          placeholder="Jane Wanjiku"
          maxLength={100}
        />
        <Err name="name" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="phone">Phone number *</Label>
        <Input
          {...field("phone")}
          required
          type="tel"
          autoComplete="tel"
          placeholder="+254 7XX XXX XXX"
          maxLength={20}
        />
        <Err name="phone" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="email">Email *</Label>
        <Input
          {...field("email")}
          required
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          maxLength={255}
        />
        <Err name="email" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="company">Company</Label>
        <Input
          {...field("company")}
          autoComplete="organization"
          placeholder="Optional"
          maxLength={120}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="interest">What can we help with? *</Label>
        <select
          {...field("interest")}
          required
          defaultValue={interests[0]}
          className="h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {interests.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="preferredTime">Best time to call</Label>
        <Input
          {...field("preferredTime")}
          placeholder="e.g. Weekdays after 2pm EAT"
          maxLength={60}
        />
      </div>
      <div className="grid gap-2 sm:col-span-2">
        <Label htmlFor="message">Tell us where you're headed</Label>
        <Textarea
          {...field("message")}
          rows={4}
          placeholder="Markets, volumes, timelines…"
          maxLength={1000}
        />
      </div>
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Submitting opens WhatsApp with your details ready to send.
        </p>
        <Button type="submit" variant="hero" size="xl" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <MessageCircle />} Request a callback
        </Button>
      </div>
    </form>
  );
}
