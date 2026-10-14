"use client";

import { useState } from "react";
import Image from "next/image";
import { Maximize2 } from "lucide-react";
import { PhotoViewer } from "@/components/tickets/PhotoViewer";

interface TicketPhotoProps {
  photoUrl: string | null | undefined;
  sizes?: string;
}

// Warm the browser cache with the original file so the full-screen viewer opens instantly.
const preloaded = new Set<string>();
function preloadOriginal(url: string) {
  if (preloaded.has(url)) return;
  preloaded.add(url);
  const img = new window.Image();
  img.src = url;
}

export function TicketPhoto({
  photoUrl,
  sizes = "(max-width: 1024px) 100vw, 672px",
}: TicketPhotoProps) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (!photoUrl) return null;

  return (
    <>
      <button
        type="button"
        aria-label="View full photo"
        className="group relative block aspect-video w-full cursor-zoom-in overflow-hidden rounded-lg border border-gray-200 bg-gray-100 focus-ring dark:border-gray-700 dark:bg-gray-800"
        onClick={() => setOpen(true)}
        onPointerEnter={() => preloadOriginal(photoUrl)}
        onFocus={() => preloadOriginal(photoUrl)}
      >
        {!loaded && <span className="absolute inset-0 animate-pulse bg-gray-200 dark:bg-gray-700" aria-hidden="true" />}
        {/* Blurred fill behind the photo so portrait shots don't sit in empty bars. Same URL as below, so one download. */}
        <Image
          src={photoUrl}
          alt=""
          aria-hidden="true"
          fill
          priority
          sizes={sizes}
          className="scale-110 object-cover opacity-40 blur-xl"
        />
        {/* object-contain: the whole photo is visible, nothing cropped. */}
        <Image
          src={photoUrl}
          alt="Ticket photo"
          fill
          priority
          sizes={sizes}
          onLoad={() => setLoaded(true)}
          className="object-contain"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-md bg-black/60 px-2 py-1 text-xs font-medium text-white opacity-90 transition group-hover:bg-black/75 group-hover:opacity-100"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          Full size
        </span>
      </button>
      <PhotoViewer isOpen={open} onClose={() => setOpen(false)} photoUrl={photoUrl} alt="Ticket photo" />
    </>
  );
}
