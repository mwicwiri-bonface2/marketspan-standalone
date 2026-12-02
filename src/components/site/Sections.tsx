import { useRef, type MouseEvent } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import { ArrowLeftRight, Handshake, Layers, ArrowRight, Globe2, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import hero from "@/assets/bridge-platforms.jpg";
import { ease, fadeUp, hoverLift } from "@/lib/site-motion";
import { requestEnquiryTopic } from "@/lib/enquiry";

const headline = ["What’s", "beyond", "borders?"];

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 80]);
  return (
    <section ref={ref} id="top" className="relative overflow-hidden">
      <div className="absolute inset-0 bg-hero" aria-hidden />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -left-32 top-10 h-72 w-72 rounded-full bg-primary-glow/30 blur-3xl"
        animate={reduce ? {} : { x: [0, 40, 0], y: [0, 30, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.picture
        aria-hidden
        style={{ y: imgY }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9, ease }}
        className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-[60%] [mask-image:linear-gradient(to_right,transparent,black_35%)] lg:block"
      >
        <source media="(min-width: 1024px)" srcSet={hero} />
        <motion.img
          src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="
          alt=""
          initial={{ scale: 1.06 }}
          animate={reduce ? { scale: 1 } : { scale: [1.06, 1, 1.02, 1] }}
          transition={{
            duration: 12,
            times: [0, 0.15, 0.6, 1],
            repeat: reduce ? 0 : Infinity,
            repeatType: "mirror",
            ease: "easeInOut",
          }}
          width={1536}
          height={1024}
          loading="eager"
          fetchPriority="high"
          className="h-full w-full object-cover"
        />
      </motion.picture>
      <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-8 sm:py-[clamp(4rem,10vw,9rem)]">
        <div className="max-w-xl">
          <motion.span
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease }}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-accent-foreground backdrop-blur"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            Cross-border payments consultancy
          </motion.span>
          <h1
            aria-label={headline.join(" ")}
            className="mt-4 font-display text-[clamp(2.75rem,7vw,4.75rem)] sm:mt-6 font-extrabold leading-[1.02] text-primary"
          >
            {headline.map((w, i) => (
              <motion.span
                key={w}
                className="mr-[0.25em] inline-block"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.15 + i * 0.12, ease }}
              >
                {w}
              </motion.span>
            ))}
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.6, ease }}
            className="mt-4 text-[clamp(1.05rem,1.6vw,1.25rem)] text-foreground/80 sm:mt-6"
          >
            Marketspan helps businesses and financial institutions find and evaluate cross-border
            payment providers for the markets they serve.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.6, ease }}
            className="mt-6 flex flex-col items-start gap-x-6 gap-y-2 sm:mt-8 sm:flex-row sm:items-center"
          >
            <Button
              asChild
              variant="hero"
              size="xl"
              className="group h-auto min-h-13 w-full whitespace-normal py-3 text-center sm:w-auto"
            >
              <a href="#contact" onClick={() => requestEnquiryTopic("cross-border-payments")}>
                Discuss your payment needs{" "}
                <ArrowRight className="transition-transform group-hover:translate-x-1" />
              </a>
            </Button>
            <a
              href="#uae-setup"
              className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary underline decoration-primary/40 decoration-2 underline-offset-4 transition-[text-decoration-color,gap] duration-200 hover:gap-2.5 hover:decoration-primary"
            >
              Setting up a company in the UAE?
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
            </a>
          </motion.div>
        </div>
        <motion.picture
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.7, ease }}
          className="mt-12 block lg:hidden"
        >
          <source media="(max-width: 1023px)" srcSet={hero} />
          <img
            src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs="
            alt="Blue bridge connecting two platforms, representing cross-border partnerships"
            width={1536}
            height={1024}
            loading="eager"
            className="aspect-[3/2] w-full rounded-2xl object-cover shadow-card"
          />
        </motion.picture>
      </div>
    </section>
  );
}

const services = [
  {
    icon: ArrowLeftRight,
    title: "Entering a new market",
    text: "Find providers that can help you collect local payments or pay overseas suppliers and compare their fees and settlement terms.",
  },
  {
    icon: Handshake,
    title: "Choosing a payment partner",
    text: "Shortlist providers that fit your business and see what each one requires before you apply.",
  },
  {
    icon: Layers,
    title: "Planning an API integration",
    text: "Work out what your team needs from a payment provider and what to confirm before engineering starts.",
  },
];

function spotlight(e: MouseEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

export function Services() {
  return (
    <section
      id="services"
      className="mx-auto max-w-6xl scroll-mt-24 px-5 py-[clamp(4rem,8vw,6rem)]"
    >
      <motion.p
        {...fadeUp}
        className="text-sm font-semibold uppercase tracking-wider text-accent-foreground"
      >
        Services
      </motion.p>
      <motion.h2
        {...fadeUp}
        className="mt-2 text-[clamp(2rem,4.5vw,3rem)] font-extrabold text-primary"
      >
        What we help you decide
      </motion.h2>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s, i) => (
          <motion.article
            key={s.title}
            {...fadeUp}
            transition={{ ...fadeUp.transition, delay: i * 0.08 }}
            whileHover={hoverLift}
            onMouseMove={spotlight}
            className="group spotlight relative overflow-hidden rounded-2xl border border-border bg-card p-7 shadow-card transition-colors hover:border-primary/40 sm:last:col-span-2 lg:last:col-span-1"
          >
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-accent text-accent-foreground transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
              <s.icon className="h-6 w-6" />
            </div>
            <h3 className="mt-6 text-xl font-bold text-card-foreground">{s.title}</h3>
            <p className="mt-3 leading-relaxed text-muted-foreground">{s.text}</p>
          </motion.article>
        ))}
      </div>
      <motion.p
        {...fadeUp}
        className="mt-8 rounded-2xl border border-border bg-accent/50 transition-colors duration-300 hover:border-primary/40 p-5 text-base leading-relaxed text-foreground sm:p-6 sm:text-lg"
      >
        We shortlist payment providers, arrange introductions and help you through the application
        process. Your chosen provider delivers the payment service.
      </motion.p>
      <motion.div
        {...fadeUp}
        className="group mt-5 flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card transition-colors duration-300 hover:border-primary/40 sm:flex-row sm:items-center sm:gap-6 sm:p-6"
      >
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
          <Globe2 className="h-6 w-6" aria-hidden />
        </div>
        <div className="min-w-0">
          <h3 className="text-xl font-bold text-card-foreground">
            Collecting in local currencies across Africa?
          </h3>
          <p className="mt-1.5 leading-relaxed text-muted-foreground">
            We help you check which providers can onboard your business, what they charge and where
            they can settle your funds.
          </p>
        </div>
      </motion.div>
    </section>
  );
}

export function UaeSetup() {
  return (
    <section
      id="uae-setup"
      aria-labelledby="uae-setup-heading"
      className="scroll-mt-24 border-y border-border bg-band"
    >
      <div className="mx-auto max-w-6xl px-5 py-[clamp(3rem,6vw,4.5rem)]">
        <motion.div
          {...fadeUp}
          className="group grid gap-6 rounded-2xl border border-border bg-card p-6 shadow-card transition-colors duration-300 hover:border-primary/40 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-10"
        >
          <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:gap-6">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Building2 className="h-6 w-6" aria-hidden />
            </div>
            <div className="min-w-0">
              <h2
                id="uae-setup-heading"
                className="text-[clamp(1.5rem,3vw,2.125rem)] font-extrabold leading-tight text-primary"
              >
                UAE Business Setup
              </h2>
              <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                Starting a company in the UAE or expanding an existing business here? We help you
                compare mainland and free zone options, connect with a company formation partner and
                work through the application steps.
              </p>
            </div>
          </div>
          <Button
            asChild
            variant="brandOutline"
            size="xl"
            className="h-auto min-h-13 whitespace-normal py-3 text-center"
          >
            <a href="#contact" onClick={() => requestEnquiryTopic("UAE-business-setup")}>
              Discuss your UAE setup <ArrowRight aria-hidden />
            </a>
          </Button>
        </motion.div>
      </div>
    </section>
  );
}
