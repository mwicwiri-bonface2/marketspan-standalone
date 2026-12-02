import lightLogo from "@/assets/marketspan-logo-light.svg";
import darkLogo from "@/assets/marketspan-logo-dark.svg";
import { cn } from "@/lib/utils";

// Transparent logo; the matching version shows automatically for the active theme.
export function Logo({ className }: { className?: string }) {
  const alt = "Marketspan — What's beyond borders?";
  return (
    <span className={cn("inline-flex items-center", className)}>
      <img
        src={lightLogo}
        alt={alt}
        width={300}
        height={53}
        className="h-full w-auto object-contain dark:hidden"
      />
      <img
        src={darkLogo}
        alt={alt}
        width={300}
        height={53}
        className="hidden h-full w-auto object-contain dark:block"
      />
    </span>
  );
}
