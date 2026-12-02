import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { fadeUp } from "@/lib/site-motion";
import { Header } from "@/components/site/Header";
import { Hero, Services, UaeSetup } from "@/components/site/Sections";
import { BackToTop } from "@/components/site/More";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { Footer, WhatsAppContact, WhatsAppFab } from "@/components/site/Extras";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main id="main-content" tabIndex={-1}>
        <Hero />
        <Services />
        <UaeSetup />
        <section
          id="contact"
          className="mx-auto max-w-4xl scroll-mt-24 px-5 py-20 text-center sm:py-24"
        >
          <motion.h2
            {...fadeUp}
            className="text-[clamp(2rem,4.5vw,3rem)] font-extrabold text-primary"
          >
            Request an introductory call
          </motion.h2>
          <motion.p {...fadeUp} className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
            Tell us what you need. We'll get back to you within 48 hours.
          </motion.p>
          <motion.div {...fadeUp} className="relative mt-10">
            <EnquiryForm />
          </motion.div>
          <WhatsAppContact />
        </section>
      </main>
      <Footer />
      <WhatsAppFab />
      <BackToTop />
    </div>
  );
}
