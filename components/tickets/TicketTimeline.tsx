"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Circle,
  MessageSquare,
  PlusCircle,
  UserCheck,
  Wrench,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { TicketStatus, TicketUpdate } from "@/lib/types/database";
import { formatStatus } from "@/lib/utils/status";
import { describeStep, getStepMeta, isProgressStep } from "@/lib/utils/progressStep";
import type { ProgressStep } from "@/lib/types/database";
import { RelativeTime } from "@/components/tickets/detail/RelativeTime";

type TimelineUpdate = TicketUpdate & {
  user?: { full_name?: string | null; email?: string | null } | null;
};

interface TicketTimelineProps {
  updates: TimelineUpdate[];
  createdAt?: string;
}

type Order = "newest" | "oldest";

const ORDER_STORAGE_KEY = "ticket-timeline-order";

const DEFAULT_NOTES = new Set([
  "Ticket created",
  "Ticket assigned",
  "Work started",
  "Work completed",
  "Ticket cancelled",
]);

const EVENT_STYLES: Record<string, { icon: LucideIcon; className: string }> = {
  assigned: {
    icon: UserCheck,
    className: "bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300",
  },
  in_progress: {
    icon: Wrench,
    className: "bg-info-100 text-info-700 dark:bg-info-500/15 dark:text-info-400",
  },
  completed: {
    icon: CheckCircle2,
    className: "bg-success-100 text-success-700 dark:bg-success-500/15 dark:text-success-400",
  },
  cancelled: {
    icon: XCircle,
    className: "bg-danger-100 text-danger-700 dark:bg-danger-500/15 dark:text-danger-400",
  },
};

const NEUTRAL_STYLE = {
  icon: Circle,
  className: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
};

const CREATED_STYLE = { ...NEUTRAL_STYLE, icon: PlusCircle };

const COMMENT_STYLE = { ...NEUTRAL_STYLE, icon: MessageSquare };

const STEP_TONES: Record<ProgressStep, string> = {
  inspected: "bg-info-100 text-info-700 dark:bg-info-500/15 dark:text-info-400",
  parts_ordered: "bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300",
  on_hold: "bg-warning-100 text-warning-700 dark:bg-warning-500/15 dark:text-warning-400",
  scheduled: "bg-info-100 text-info-700 dark:bg-info-500/15 dark:text-info-400",
};

// A row whose status did not change is a comment, unless it is a reassignment
// (AssignTicketModal keeps the status when the ticket was already assigned).
// Progress-step rows also keep the status unchanged, so they are excluded here.
function isComment(update: TimelineUpdate): boolean {
  return update.old_status === update.new_status && !update.step && update.note !== "Ticket assigned";
}

function describe(oldStatus: TicketStatus | null, newStatus: TicketStatus | null): string {
  switch (newStatus) {
    case "assigned":
      return "assigned this ticket";
    case "in_progress":
      return "started work";
    case "completed":
      return "marked this completed";
    case "cancelled":
      return "cancelled this ticket";
  }
  if (oldStatus && newStatus) {
    return `changed status from ${formatStatus(oldStatus)} to ${formatStatus(newStatus)}`;
  }
  if (newStatus) return `set status to ${formatStatus(newStatus)}`;
  return "updated this ticket";
}

interface TimelineEvent {
  key: string;
  at: string;
  actor: string | null;
  text: string;
  note: string | null;
  style: { icon: LucideIcon; className: string };
}

function readStoredOrder(): Order | null {
  try {
    const value = window.localStorage.getItem(ORDER_STORAGE_KEY);
    return value === "newest" || value === "oldest" ? value : null;
  } catch {
    return null;
  }
}

export function TicketTimeline({ updates, createdAt }: TicketTimelineProps) {
  const [order, setOrder] = useState<Order>("newest");

  useEffect(() => {
    const stored = readStoredOrder();
    if (stored) setOrder(stored);
  }, []);

  const changeOrder = (next: Order) => {
    setOrder(next);
    try {
      window.localStorage.setItem(ORDER_STORAGE_KEY, next);
    } catch {
      // Storage unavailable; the choice just won't persist.
    }
  };

  const events: TimelineEvent[] = [];
  if (createdAt) {
    events.push({
      key: "created",
      at: createdAt,
      actor: null,
      text: "Ticket opened",
      note: null,
      style: CREATED_STYLE,
    });
  }
  for (const update of updates) {
    if (createdAt && update.note === "Ticket created") continue;
    const actor = update.user?.full_name?.trim() || update.user?.email || "Staff";
    if (isProgressStep(update.step)) {
      events.push({
        key: update.id,
        at: update.created_at,
        actor,
        text: describeStep(update.step, update.step_at),
        note: update.note,
        style: { icon: getStepMeta(update.step).icon, className: STEP_TONES[update.step] },
      });
      continue;
    }
    if (isComment(update)) {
      if (!update.note) continue;
      events.push({
        key: update.id,
        at: update.created_at,
        actor,
        text: "commented",
        note: update.note,
        style: COMMENT_STYLE,
      });
      continue;
    }
    events.push({
      key: update.id,
      at: update.created_at,
      actor,
      text: describe(update.old_status, update.new_status),
      note: update.note && !DEFAULT_NOTES.has(update.note) ? update.note : null,
      style: (update.new_status && EVENT_STYLES[update.new_status]) || NEUTRAL_STYLE,
    });
  }
  if (order === "newest") events.reverse();

  return (
    <div className="space-y-4">
      {events.length > 1 && (
        <div
          role="group"
          aria-label="Sort activity"
          className="inline-flex rounded-lg border border-gray-200 p-0.5 text-xs dark:border-gray-700"
        >
          {(["newest", "oldest"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={order === value}
              onClick={() => changeOrder(value)}
              className={`min-h-[44px] rounded-md px-3 font-medium focus-ring ${
                order === value
                  ? "bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100"
                  : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              }`}
            >
              {value === "newest" ? "Newest first" : "Oldest first"}
            </button>
          ))}
        </div>
      )}
      <div className="relative">
        <div className="absolute left-4 top-0 h-full w-0.5 bg-gray-200 dark:bg-gray-700" />
        <div className="space-y-6" role="list">
          {events.map((event) => {
            const Icon = event.style.icon;
            return (
              <div key={event.key} role="listitem" className="flex gap-4">
                <div className="relative z-10 h-8 w-8 shrink-0 rounded-full bg-white dark:bg-gray-900">
                  <div
                    className={`flex h-full w-full items-center justify-center rounded-full ${event.style.className}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                </div>
                <div className="min-w-0 flex-1 pt-1">
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {event.actor ? (
                        <>
                          <span className="font-medium text-gray-900 dark:text-gray-100">
                            {event.actor}
                          </span>{" "}
                          {event.text}
                        </>
                      ) : (
                        <span className="font-medium text-gray-900 dark:text-gray-100">
                          {event.text}
                        </span>
                      )}
                    </p>
                    <RelativeTime
                      iso={event.at}
                      className="shrink-0 text-xs text-gray-500 dark:text-gray-400"
                    />
                  </div>
                  {event.note && (
                    <p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-gray-100 p-3 text-sm text-gray-700 dark:bg-gray-800/60 dark:text-gray-300">
                      {event.note}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
