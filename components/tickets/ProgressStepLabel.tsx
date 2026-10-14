import type { ProgressStep } from "@/lib/types/database";
import { getStepMeta, isProgressStep, stepLabel } from "@/lib/utils/progressStep";

interface ProgressStepLabelProps {
  status: string;
  step: ProgressStep | string | null | undefined;
  stepAt?: string | null;
  className?: string;
}

/** "Parts ordered · Oct 20" with its icon. Renders nothing unless the ticket is in progress with a step. */
export function ProgressStepLabel({ status, step, stepAt, className = "" }: ProgressStepLabelProps) {
  if (status !== "in_progress" || !isProgressStep(step)) return null;
  const { icon: Icon } = getStepMeta(step);
  const warn = step === "on_hold";
  return (
    <span
      className={`inline-flex min-w-0 items-center gap-1 text-xs font-medium ${
        warn ? "text-warning-700 dark:text-warning-400" : "text-gray-600 dark:text-gray-400"
      } ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{stepLabel(step, stepAt)}</span>
    </span>
  );
}
