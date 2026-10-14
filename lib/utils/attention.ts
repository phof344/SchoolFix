const HOUR = 60 * 60 * 1000;

export interface AttentionTicket {
  status: string;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  progress_step?: string | null;
  progress_step_at?: string | null;
}

export interface Attention<T extends AttentionTicket> {
  ticket: T;
  reason: string;
  /** When the problem started; the list is sorted oldest first. */
  since: string;
}

/**
 * Tickets an admin should look at. Progress steps change what "stuck" means: a
 * ticket on hold, or waiting for parts or a booked repair that isn't due yet, is
 * waiting on purpose and is not flagged.
 */
export function needsAttention<T extends AttentionTicket>(tickets: T[], now: number): Attention<T>[] {
  const items: Attention<T>[] = [];
  const age = (iso: string) => now - Date.parse(iso);

  for (const t of tickets) {
    if (t.status === "pending" && !t.assigned_to && age(t.created_at) > 24 * HOUR) {
      items.push({ ticket: t, reason: "Unclaimed for over a day", since: t.created_at });
      continue;
    }
    if (t.status === "assigned" && age(t.updated_at) > 48 * HOUR) {
      items.push({ ticket: t, reason: "Assigned but not started", since: t.updated_at });
      continue;
    }
    if (t.status !== "in_progress") continue;

    const step = t.progress_step;
    const due = t.progress_step_at;
    if (step === "on_hold") continue;
    if (step === "parts_ordered" && due) {
      if (age(due) > 0) items.push({ ticket: t, reason: "Parts overdue", since: due });
      continue;
    }
    if (step === "scheduled" && due) {
      if (age(due) > 24 * HOUR) items.push({ ticket: t, reason: "Missed schedule", since: due });
      continue;
    }
    if (age(t.updated_at) > 72 * HOUR) {
      items.push({ ticket: t, reason: "No update in 3+ days", since: t.updated_at });
    }
  }
  return items.sort((a, b) => Date.parse(a.since) - Date.parse(b.since));
}

export function countOnHold(tickets: AttentionTicket[]): number {
  return tickets.filter((t) => t.status === "in_progress" && t.progress_step === "on_hold").length;
}
