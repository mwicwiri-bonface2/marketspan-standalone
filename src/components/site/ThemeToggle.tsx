import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTheme, setTheme, subscribeToTheme } from "@/lib/theme";

export function ThemeToggle() {
  const mode = useSyncExternalStore(subscribeToTheme, getTheme, () => "light");

  return (
    <Button
      variant="ghost"
      size="icon"
      type="button"
      onClick={() => setTheme(mode === "dark" ? "light" : "dark")}
      aria-label={mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      className="min-h-11 min-w-11 shrink-0 rounded-full border border-border text-foreground hover:border-primary/50"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={mode}
          initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="grid place-items-center"
        >
          {mode === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}
