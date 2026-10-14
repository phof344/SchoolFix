import { Wrench } from "lucide-react";

interface BrandMarkProps {
  showText?: boolean;
  size?: "md" | "lg";
  /** "inverse" for use on a coloured background. */
  tone?: "default" | "inverse";
}

export function BrandMark({ showText = true, size = "md", tone = "default" }: BrandMarkProps) {
  const inverse = tone === "inverse";
  const box = size === "lg" ? "h-10 w-10 rounded-xl" : "h-8 w-8 rounded-lg";
  const icon = size === "lg" ? "h-5 w-5" : "h-4 w-4";
  const text = size === "lg" ? "text-xl" : "text-lg";
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`flex shrink-0 items-center justify-center text-white shadow-sm ${
          inverse ? "bg-white/15 ring-1 ring-inset ring-white/25" : "bg-primary-600"
        } ${box}`}
        aria-hidden="true"
      >
        <Wrench className={icon} />
      </span>
      {showText ? (
        <span
          className={`font-bold tracking-tight ${
            inverse ? "text-white" : "text-gray-900 dark:text-gray-100"
          } ${text}`}
        >
          SchoolFix
        </span>
      ) : (
        <span className="sr-only">SchoolFix</span>
      )}
    </span>
  );
}
