import type { Transition, Variants } from "framer-motion";

/* Shared motion tokens — kept low-amplitude and fast so animations read as
   polish, never as delay. Every primitive that consumes these still guards
   with `useReducedMotion()` (framer-motion's spring/tween runs in JS, so the
   global `prefers-reduced-motion` CSS rule in globals.css cannot neutralize
   it on its own). */

export const SPRING: Transition = {
  type: "spring",
  stiffness: 300,
  damping: 30,
};

export const fadeInVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.22, ease: "easeOut" } },
};

export const slideUpVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: SPRING },
};

export const scaleInVariants: Variants = {
  hidden: { opacity: 0, scale: 0.97 },
  visible: { opacity: 1, scale: 1, transition: SPRING },
};

export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.04 } },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: SPRING },
};

export const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.15, ease: "easeOut" } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: "easeOut" } },
};

export const drawerPanelVariants: Variants = {
  hidden: { x: "100%" },
  visible: { x: 0, transition: SPRING },
  exit: { x: "100%", transition: SPRING },
};

export const drawerMobileVariants: Variants = {
  hidden: { y: "100%" },
  visible: { y: 0, transition: SPRING },
  exit: { y: "100%", transition: SPRING },
};
