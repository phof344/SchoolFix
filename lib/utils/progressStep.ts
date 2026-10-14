import { format } from "date-fns";
import { CalendarClock, Package, PauseCircle, Search, type LucideIcon } from "lucide-react";
import type { ProgressStep } from "@/lib/types/database";

interface StepMeta {
  label: string;
  icon: LucideIcon;
  /** Past-tense phrase used after the actor's name in the timeline. */
  verb: string;
}

const STEP_META: Record<ProgressStep, StepMeta> = {
  inspected: { label: "Inspected", icon: Search, verb: "inspected the problem" },
  parts_ordered: { label: "Parts ordered", icon: Package, verb: "ordered parts" },
  on_hold: { label: "Waiting / on hold", icon: PauseCircle, verb: "put this on hold" },
  scheduled: { label: "Scheduled", icon: CalendarClock, verb: "scheduled the repair" },
};

export const PROGRESS_STEPS = Object.keys(STEP_META) as ProgressStep[];

export function isProgressStep(value: unknown): value is ProgressStep {
  return typeof value === "string" && value in STEP_META;
}

export function getStepMeta(step: ProgressStep): StepMeta {
  return STEP_META[step];
}

/** "Oct 20" for parts ETAs, "Oct 18, 3:30 PM" for scheduled repairs. */
export function formatStepDate(step: ProgressStep, at: string | null | undefined): string | null {
  if (!at) return null;
  const date = new Date(at);
  return step === "scheduled" ? format(date, "MMM d, h:mm a") : format(date, "MMM d");
}

/** Short label for lists, e.g. "Parts ordered · Oct 20" or "Scheduled · Oct 18, 3:30 PM". */
export function stepLabel(step: ProgressStep, at?: string | null): string {
  const when = formatStepDate(step, at);
  return when ? `${STEP_META[step].label} · ${when}` : STEP_META[step].label;
}

/** Timeline sentence after the actor's name, e.g. "ordered parts · expected Oct 20". */
export function describeStep(step: ProgressStep, at?: string | null): string {
  const when = formatStepDate(step, at);
  if (!when) return STEP_META[step].verb;
  return step === "scheduled" ? `scheduled the repair for ${when}` : `${STEP_META[step].verb} · expected ${when}`;
}
