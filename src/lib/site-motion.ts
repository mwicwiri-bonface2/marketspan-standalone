export const ease = [0.22, 1, 0.36, 1] as const;

// Shared scroll-in motion. MotionConfig reducedMotion="user" (root route) removes the movement
// for visitors who ask for less motion; only a short opacity fade remains.
export const fadeUp = {
  initial: { opacity: 0, y: 28, filter: "blur(6px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.75, ease },
};

// Subtle lift used by interactive cards.
export const hoverLift = {
  y: -6,
  scale: 1.015,
  transition: { type: "spring" as const, stiffness: 300, damping: 20 },
};
