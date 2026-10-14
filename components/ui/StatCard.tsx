import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

type Tone = "neutral" | "warning" | "info" | "success" | "danger";

interface StatCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: Tone;
  href?: string;
}

const TONES: Record<Tone, string> = {
  neutral: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  warning: "bg-warning-100 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400",
  info: "bg-info-100 text-info-700 dark:bg-info-500/15 dark:text-info-400",
  success: "bg-success-100 text-success-700 dark:bg-success-500/15 dark:text-success-400",
  danger: "bg-danger-100 text-danger-700 dark:bg-danger-500/15 dark:text-danger-400",
};

export function StatCard({ label, value, icon: Icon, tone = "neutral", href }: StatCardProps) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-gray-600 dark:text-gray-400">{label}</p>
          <p
            className="mt-1 truncate text-2xl font-bold tabular-nums text-gray-900 dark:text-gray-100"
            title={typeof value === "string" ? value : undefined}
          >
            {value}
          </p>
        </div>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${TONES[tone]}`}
          aria-hidden="true"
        >
          <Icon className="h-5 w-5" />
        </span>
      </div>
      {href && (
        <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary-600 dark:text-primary-400">
          View
          <ChevronRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      )}
    </>
  );

  const base = "block rounded-lg bg-surface-light p-5 shadow-md dark:bg-surface-dark";

  if (href) {
    return (
      <Link
        href={href}
        className={`group ${base} transition hover:-translate-y-0.5 hover:shadow-lg focus-ring dark:hover:bg-surface-dark-muted`}
      >
        {body}
      </Link>
    );
  }

  return <div className={base}>{body}</div>;
}
