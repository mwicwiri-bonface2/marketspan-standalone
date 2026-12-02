import { motion } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { whatsappLink, whatsappMessage } from "@/lib/whatsapp";
import { useEnquiryTopic } from "@/hooks/use-enquiry-topic";
import { Logo } from "./Logo";
import { navLinks } from "@/lib/site-navigation";
import { ease } from "@/lib/site-motion";

/** Separate, direct contact option that sits beside the enquiry form. */
export function WhatsAppContact() {
  const topic = useEnquiryTopic();
  return (
    <div className="mt-8 flex flex-col items-center gap-3">
      <p className="text-muted-foreground">Prefer to talk straight away?</p>
      <Button asChild variant="whatsapp" size="lg" className="group">
        <a href={whatsappLink(whatsappMessage(topic))} target="_blank" rel="noopener noreferrer">
          <MessageCircle className="transition-transform duration-300 group-hover:rotate-12" />{" "}
          Message us on WhatsApp
        </a>
      </Button>
    </div>
  );
}

export function WhatsAppFab() {
  const topic = useEnquiryTopic();
  return (
    <motion.a
      href={whatsappLink(whatsappMessage(topic))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Marketspan on WhatsApp"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1, type: "spring" }}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.95 }}
      className="fixed bottom-5 left-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-whatsapp-foreground shadow-lg"
    >
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-full bg-whatsapp"
        animate={{ scale: [1, 1.45], opacity: [0.35, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 2.5, ease: "easeOut" }}
      />
      <MessageCircle className="relative h-7 w-7" />
    </motion.a>
  );
}

export function Footer() {
  return (
    <motion.footer
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.7, ease }}
      className="border-t border-border"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-10 sm:flex-row sm:items-center">
        <motion.div whileHover={{ scale: 1.04 }} transition={{ type: "spring", stiffness: 300 }}>
          <Logo className="h-10" />
        </motion.div>
        <nav className="flex flex-wrap gap-6" aria-label="Footer">
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="link-underline relative text-sm text-muted-foreground transition-colors duration-200 hover:text-primary"
            >
              {l.label}
            </a>
          ))}
          <a
            href={whatsappLink(whatsappMessage())}
            target="_blank"
            rel="noopener noreferrer"
            className="link-underline relative text-sm text-muted-foreground transition-colors duration-200 hover:text-primary"
          >
            {siteConfig.whatsappDisplay}
          </a>
        </nav>
      </div>
      <p className="pb-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Marketspan. All rights reserved.
      </p>
    </motion.footer>
  );
}
