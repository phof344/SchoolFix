"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

/* Re-keys on pathname so content re-enters on every route change, including
   navigations that share a layout (admin/*, tickets/*). Low amplitude and
   fast; fully skipped under prefers-reduced-motion. */
export function PageTransition({ children, className }: PageTransitionProps) {
  const reduce = useReducedMotion();
  const pathname = usePathname();

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      key={pathname}
      className={className}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
