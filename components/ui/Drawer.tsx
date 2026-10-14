"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  backdropVariants,
  drawerMobileVariants,
  drawerPanelVariants,
} from "@/components/motion/transitions";
import { X } from "lucide-react";
import { lockOverlayScroll, unlockOverlayScroll } from "@/lib/overlayScrollLock";

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  returnFocusId?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Drawer({
  isOpen,
  onClose,
  title,
  returnFocusId,
  footer,
  children,
}: DrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const returnFocusIdRef = useRef(returnFocusId);
  const reduce = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    returnFocusIdRef.current = returnFocusId;
  }, [returnFocusId]);

  useEffect(() => {
    if (!isOpen) return;

    triggerRef.current = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // A dialog opened from inside the drawer (portaled elsewhere) handles its own Escape.
        const active = document.activeElement;
        if (active && !panelRef.current?.contains(active) && active.closest('[role="dialog"]')) {
          return;
        }
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab") {
        const panel = panelRef.current;
        if (!panel) return;
        const focusables = panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    lockOverlayScroll();
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      unlockOverlayScroll();
      const returnTarget = returnFocusIdRef.current
        ? document.getElementById(returnFocusIdRef.current)
        : null;
      (returnTarget ?? triggerRef.current)?.focus?.();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    window.history.pushState({ drawerOpen: true }, "");
    const handlePopState = () => {
      onCloseRef.current();
    };
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      if (window.history.state?.drawerOpen) {
        window.history.back();
      }
    };
  }, [isOpen]);

  const panelVariants = reduce
    ? { hidden: { x: 0, y: 0 }, visible: { x: 0, y: 0 }, exit: { x: 0, y: 0 } }
    : isDesktop
      ? drawerPanelVariants
      : drawerMobileVariants;

  const titleId = useId();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="backdrop"
            className="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm"
            variants={backdropVariants}
            initial={reduce ? false : "hidden"}
            animate="visible"
            exit="exit"
            transition={reduce ? { duration: 0 } : undefined}
            onClick={onClose}
          />
          <div className="fixed inset-0 z-40 flex items-end justify-end sm:items-stretch">
            <motion.div
              ref={panelRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-labelledby={title ? titleId : undefined}
              aria-label={title ? undefined : "Drawer"}
              className="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-surface-light pb-[env(safe-area-inset-bottom)] shadow-xl focus:outline-none sm:h-full sm:max-h-none sm:w-full sm:max-w-lg sm:rounded-none sm:rounded-l-2xl sm:pb-0 dark:bg-surface-dark"
              variants={panelVariants}
              initial={reduce ? false : "hidden"}
              animate="visible"
              exit="exit"
              transition={reduce ? { duration: 0 } : undefined}
            >
              <div className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-gray-700">
                {title && (
                  <h2
                    id={titleId}
                    className="text-lg font-semibold text-gray-900 dark:text-gray-100"
                  >
                    {title}
                  </h2>
                )}
                <button
                  onClick={onClose}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus-ring dark:hover:bg-gray-800 dark:hover:text-gray-300"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 text-gray-900 dark:text-gray-100">
                {children}
              </div>
              {footer && (
                <div className="border-t border-gray-200 p-4 text-gray-900 dark:border-gray-700 dark:text-gray-100">
                  {footer}
                </div>
              )}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
