"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Loader2, X } from "lucide-react";
import { lockOverlayScroll, unlockOverlayScroll } from "@/lib/overlayScrollLock";

interface PhotoViewerProps {
  isOpen: boolean;
  onClose: () => void;
  photoUrl: string;
  alt: string;
}

/** Full-screen view of the original, uncropped photo. */
export function PhotoViewer({ isOpen, onClose, photoUrl, alt }: PhotoViewerProps) {
  const [mounted, setMounted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const trigger = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    lockOverlayScroll();
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      unlockOverlayScroll();
      trigger?.focus?.();
    };
  }, [isOpen]);

  if (!mounted || !isOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ticket photo"
      className="fixed inset-0 z-[60] flex flex-col bg-black/90"
      onClick={onClose}
    >
      <div className="flex items-center justify-end gap-2 p-3" onClick={(e) => e.stopPropagation()}>
        <a
          href={photoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-md px-3 text-sm font-medium text-white/90 hover:bg-white/10 hover:text-white focus-ring focus-visible:ring-offset-black"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          Open original
        </a>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close photo"
          className="flex h-11 w-11 items-center justify-center rounded-md text-white/90 hover:bg-white/10 hover:text-white focus-ring focus-visible:ring-offset-black"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-6">
        {!loaded && (
          <Loader2 className="absolute h-8 w-8 animate-spin text-white/70" aria-label="Loading photo" />
        )}
        {/* The original file, not a resized copy, so every detail is visible. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoUrl}
          alt={alt}
          onLoad={() => setLoaded(true)}
          onClick={(e) => e.stopPropagation()}
          className={`max-h-full max-w-full rounded-md object-contain shadow-2xl transition-opacity duration-200 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    </div>,
    document.body
  );
}
