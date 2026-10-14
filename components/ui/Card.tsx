import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}

export function Card({
  children,
  className = "",
  hover = false,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-lg bg-surface-light p-6 shadow-md dark:bg-surface-dark ${
        hover
          ? "transition hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99] dark:hover:bg-surface-dark-muted"
          : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
