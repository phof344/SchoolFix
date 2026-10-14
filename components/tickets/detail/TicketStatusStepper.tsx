import { Check, XCircle } from "lucide-react";
import type { ProgressStep, TicketStatus } from "@/lib/types/database";
import { isProgressStep, stepLabel } from "@/lib/utils/progressStep";

interface TicketStatusStepperProps {
  status: TicketStatus;
  compact?: boolean;
  /** Current progress step, shown under "In Progress" while the ticket is in progress. */
  progressStep?: ProgressStep | null;
  progressStepAt?: string | null;
}

const STEPS: { status: TicketStatus; label: string }[] = [
  { status: "pending", label: "Pending" },
  { status: "assigned", label: "Assigned" },
  { status: "in_progress", label: "In Progress" },
  { status: "completed", label: "Completed" },
];

type StepState = "done" | "current" | "upcoming";

function StepCircle({ state, index }: { state: StepState; index: number }) {
  return (
    <span
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
        state === "done"
          ? "bg-primary-600 text-white"
          : state === "current"
            ? "bg-white text-primary-700 ring-2 ring-primary-600 dark:bg-gray-900 dark:text-primary-300"
            : "bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500"
      }`}
    >
      {state === "done" ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}
    </span>
  );
}

function CancelledCircle() {
  return (
    <span className="rounded-full bg-white dark:bg-gray-900">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-danger-100 text-danger-700 dark:bg-danger-500/15 dark:text-danger-400">
        <XCircle className="h-4 w-4" aria-hidden="true" />
      </span>
    </span>
  );
}

function labelClass(state: StepState): string {
  return state === "current"
    ? "font-semibold text-gray-900 dark:text-gray-100"
    : state === "done"
      ? "text-gray-700 dark:text-gray-300"
      : "text-gray-400 dark:text-gray-500";
}

export function TicketStatusStepper({
  status,
  compact = false,
  progressStep,
  progressStepAt,
}: TicketStatusStepperProps) {
  const stepText =
    status === "in_progress" && isProgressStep(progressStep) ? stepLabel(progressStep, progressStepAt) : null;
  const subLabel = (s: TicketStatus) =>
    s === "in_progress" && stepText ? (
      <span className="block text-[11px] font-medium leading-tight text-primary-700 dark:text-primary-300">{stepText}</span>
    ) : null;
  const cancelled = status === "cancelled";
  const currentIndex = cancelled ? -1 : STEPS.findIndex((s) => s.status === status);
  const stateOf = (i: number): StepState =>
    i < currentIndex || (i === currentIndex && status === "completed")
      ? "done"
      : i === currentIndex
        ? "current"
        : "upcoming";

  if (compact) {
    const columns = cancelled ? STEPS.length + 1 : STEPS.length;
    const inset = `${50 / columns}%`;
    return (
      <ol
        aria-label="Ticket progress"
        className="relative grid"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        <span
          aria-hidden="true"
          className="absolute top-4 h-0.5 -translate-y-1/2 bg-gray-200 dark:bg-gray-700"
          style={{ left: inset, right: inset }}
        />
        {STEPS.map((step, i) => {
          const state = stateOf(i);
          return (
            <li
              key={step.status}
              aria-current={state === "current" ? "step" : undefined}
              className="relative flex flex-col items-center gap-1 text-center"
            >
              <StepCircle state={state} index={i} />
              <span className={`text-xs ${labelClass(state)}`}>{step.label}</span>
              {subLabel(step.status)}
            </li>
          );
        })}
        {cancelled && (
          <li aria-current="step" className="relative flex flex-col items-center gap-1 text-center">
            <CancelledCircle />
            <span className="text-xs font-semibold text-danger-700 dark:text-danger-400">
              Cancelled
            </span>
          </li>
        )}
      </ol>
    );
  }

  return (
    <ol
      aria-label="Ticket progress"
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-0"
    >
      {STEPS.map((step, i) => {
        const state = stateOf(i);
        const isLast = i === STEPS.length - 1 && !cancelled;
        return (
          <li
            key={step.status}
            aria-current={state === "current" ? "step" : undefined}
            className="flex items-center gap-3 sm:flex-1"
          >
            <StepCircle state={state} index={i} />
            <span className={`text-sm ${labelClass(state)}`}>
              {step.label}
              {subLabel(step.status)}
            </span>
            {!isLast && (
              <span
                aria-hidden="true"
                className={`mx-3 hidden h-0.5 flex-1 sm:block ${
                  i < currentIndex ? "bg-primary-600" : "bg-gray-200 dark:bg-gray-700"
                }`}
              />
            )}
          </li>
        );
      })}
      {cancelled && (
        <li aria-current="step" className="flex items-center gap-3">
          <CancelledCircle />
          <span className="text-sm font-semibold text-danger-700 dark:text-danger-400">
            Cancelled
          </span>
        </li>
      )}
    </ol>
  );
}
