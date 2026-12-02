import { motion } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 800);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <motion.a
      href="#top"
      aria-label="Back to top"
      initial={false}
      animate={{ opacity: show ? 1 : 0, y: show ? 0 : 12 }}
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      style={{ pointerEvents: show ? "auto" : "none" }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.92 }}
      className="group fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full border border-border bg-card text-primary shadow-lg"
    >
      <ArrowUp className="h-6 w-6 transition-transform group-hover:-translate-y-0.5" />
    </motion.a>
  );
}
