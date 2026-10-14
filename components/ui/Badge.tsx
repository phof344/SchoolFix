import React from "react";

interface BadgeProps {
  variant?: "default" | "success" | "warning" | "danger" | "info";
  children: React.ReactNode;
  className?: string;
}

const variants = {
  default: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
  success:
    "bg-success-100 text-success-700 dark:bg-success-500/15 dark:text-success-400",
  warning:
    "bg-warning-100 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400",
  danger:
    "bg-danger-100 text-danger-700 dark:bg-danger-500/15 dark:text-danger-400",
  info: "bg-info-100 text-info-700 dark:bg-info-500/15 dark:text-info-400",
};

export function Badge({
  variant = "default",
  children,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
