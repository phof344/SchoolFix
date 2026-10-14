import React from "react";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export function Skeleton({ className = "", ...props }: SkeletonProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-md bg-gray-100 dark:bg-gray-800 ${className}`}
      {...props}
    >
      <div className="absolute inset-0 animate-skeleton-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent dark:via-gray-700/60" />
    </div>
  );
}