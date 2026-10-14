import type { ProgressStep } from "@/lib/types/database";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ProgressStepLabel } from "./ProgressStepLabel";

interface TicketStatusProps {
  status: string;
  step?: ProgressStep | string | null;
  stepAt?: string | null;
  /** "inline": badge and step side by side. "stacked": step under the badge (table cells). */
  layout?: "inline" | "stacked";
}

export function TicketStatus({ status, step, stepAt, layout = "inline" }: TicketStatusProps) {
  return (
    <span
      className={`inline-flex min-w-0 ${
        layout === "stacked" ? "flex-col items-start gap-1" : "flex-wrap items-center gap-x-2 gap-y-1"
      }`}
    >
      <StatusBadge status={status} className="shrink-0" />
      <ProgressStepLabel status={status} step={step} stepAt={stepAt} />
    </span>
  );
}
