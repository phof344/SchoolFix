"use client";

import { format, formatDistanceToNow } from "date-fns";

interface RelativeTimeProps {
  iso: string;
  className?: string;
}

export function RelativeTime({ iso, className }: RelativeTimeProps) {
  const date = new Date(iso);
  return (
    <time
      dateTime={iso}
      title={format(date, "PPpp")}
      className={className}
      suppressHydrationWarning
    >
      {formatDistanceToNow(date, { addSuffix: true })}
    </time>
  );
}
