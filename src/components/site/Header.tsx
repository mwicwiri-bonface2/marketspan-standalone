import { useEffect, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { useActiveSection } from "@/hooks/use-active-section";
import { navLinks, sectionIds } from "@/lib/site-navigation";

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const menuButton = useRef<HTMLButtonElement>(null);
  const active = useActiveSection(sectionIds);
  const pendingSection = useRef<string | null>(null);
  const fallbackTimer = useRef<number | undefined>(undefined);

  // The mobile menu sits inside the sticky header, so closing it pulls everything below the
  // header up by the menu's height. Jumping to a section while the menu is still open
  // therefore lands past it. Instead, close the menu first and scroll once it has finished
  // closing, so the browser measures the section where it will actually be.
  function goToSection(event: MouseEvent<HTMLAnchorElement>, href: string) {
    event.preventDefault();
    pendingSection.current = href.slice(1);
    setOpen(false);
    // Safety net in case the closing animation never reports completion.
    window.clearTimeout(fallbackTimer.current);
    fallbackTimer.current = window.setTimeout(scrollToPendingSection, 1500);
  }
  function scrollToPendingSection() {
    window.clearTimeout(fallbackTimer.current);
    const id = pendingSection.current;
    pendingSection.current = null;
    if (!id) return;
    document.getElementById(id)?.scrollIntoView();
    // Keep the address bar in step, as a normal in-page link would.
    window.history.replaceState(window.history.state, "", `#${id}`);
  }
  useEffect(() => () => window.clearTimeout(fallbackTimer.current), []);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    const media = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (media.matches) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    media.addEventListener("change", closeOnDesktop);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      media.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`sticky top-0 z-40 border-b bg-background/80 backdrop-blur-lg transition-[box-shadow,border-color] duration-300 ${scrolled ? "border-border shadow-card" : "border-border/60"}`}
    >
      <div className="mx-auto flex h-18 max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <a
          href="#top"
          aria-label="Marketspan home"
          className="min-w-0 transition-transform duration-300 hover:scale-[1.03]"
        >
          <Logo className="h-10 sm:h-12" />
        </a>
        <nav className="hidden items-center gap-6 lg:flex xl:gap-8" aria-label="Main">
          {navLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              aria-current={active === l.href.slice(1) ? "true" : undefined}
              className={`link-underline relative text-sm font-medium transition-colors hover:text-primary ${active === l.href.slice(1) ? "text-primary" : "text-foreground/80"}`}
            >
              {l.label}
              {active === l.href.slice(1) && (
                <motion.span
                  layoutId="nav-dot"
                  className="absolute -bottom-2 left-0 right-0 h-0.5 rounded-full bg-primary"
                />
              )}
            </a>
          ))}
          <ThemeToggle />
          <Button asChild variant="brandOutline">
            <a href="#contact">Request an introductory call</a>
          </Button>
        </nav>
        <div className="flex shrink-0 items-center gap-2 lg:hidden">
          <ThemeToggle />
          <Button
            ref={menuButton}
            variant="ghost"
            size="icon"
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            className="min-h-11 min-w-11 rounded-full border border-border text-foreground"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={open ? "x" : "menu"}
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="grid place-items-center"
              >
                {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </motion.span>
            </AnimatePresence>
          </Button>
        </div>
      </div>
      <AnimatePresence onExitComplete={scrollToPendingSection}>
        {open && (
          <motion.nav
            id="mobile-navigation"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-border lg:hidden"
            aria-label="Mobile"
          >
            <div className="flex flex-col gap-1 px-5 py-4">
              {navLinks.map((l, i) => (
                <motion.a
                  key={l.href}
                  href={l.href}
                  onClick={(event) => goToSection(event, l.href)}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * i, duration: 0.25 }}
                  className="rounded-md px-3 py-3 font-medium text-foreground transition-all hover:translate-x-1 hover:bg-accent"
                >
                  {l.label}
                </motion.a>
              ))}
              <Button asChild variant="hero" size="lg" className="mt-2">
                <a href="#contact" onClick={(event) => goToSection(event, "#contact")}>
                  Request an introductory call
                </a>
              </Button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
      <motion.div
        aria-hidden
        style={{ scaleX: progress }}
        className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary"
      />
    </motion.header>
  );
}
