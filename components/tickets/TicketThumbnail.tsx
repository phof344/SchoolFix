import Image from "next/image";
import { ImageOff } from "lucide-react";

interface TicketThumbnailProps {
  photoUrl: string | null | undefined;
  size: "sm" | "md";
}

const SIZES = {
  sm: { box: "h-12 w-12", px: "48px" },
  md: { box: "h-16 w-16", px: "64px" },
};

export function TicketThumbnail({ photoUrl, size }: TicketThumbnailProps) {
  const { box, px } = SIZES[size];
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-md border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800 ${box}`}
    >
      {photoUrl ? (
        <Image src={photoUrl} alt="Ticket photo" fill sizes={px} className="object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-gray-400 dark:text-gray-500">
          <ImageOff className="h-5 w-5" aria-hidden="true" />
          <span className="sr-only">No photo</span>
        </span>
      )}
    </div>
  );
}
