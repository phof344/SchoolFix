"use client";

import { useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import { Check, LayoutGrid, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getCategoryMeta } from "@/lib/utils/category";
import { getStatusBadgeVariant } from "@/lib/utils/status";
import { Badge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterChips } from "@/components/ui/FilterChips";
import { RelativeTime } from "@/components/tickets/detail/RelativeTime";
import type { BoardTicket } from "@/lib/types/database";

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In progress" },
];

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  assigned: "Assigned",
  in_progress: "In progress",
};

export function StatusBoard({ tickets }: { tickets: BoardTicket[] }) {
  const [items, setItems] = useState(tickets);
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: items.length };
    for (const item of items) {
      result[item.status] = (result[item.status] ?? 0) + 1;
    }
    return result;
  }, [items]);

  const filtered = useMemo(
    () => (statusFilter === "all" ? items : items.filter((item) => item.status === statusFilter)),
    [items, statusFilter]
  );

  const toggleMeToo = async (ticket: BoardTicket) => {
    if (busyId) return;
    setBusyId(ticket.ticket_id);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error("Please sign in again to vote.");
        return;
      }

      if (ticket.me_too) {
        const { error } = await supabase
          .from("ticket_me_too")
          .delete()
          .eq("ticket_id", ticket.ticket_id)
          .eq("user_id", user.id);
        if (error) {
          toast.error("Could not remove your vote. Please try again.");
        } else {
          setItems((current) =>
            current.map((item) =>
              item.ticket_id === ticket.ticket_id
                ? { ...item, me_too: false, me_too_count: Math.max(0, item.me_too_count - 1) }
                : item
            )
          );
        }
      } else {
        const { error } = await supabase
          .from("ticket_me_too")
          .insert({ ticket_id: ticket.ticket_id, user_id: user.id });
        if (error) {
          toast.error("Could not add your vote. Please try again.");
        } else {
          setItems((current) =>
            current.map((item) =>
              item.ticket_id === ticket.ticket_id
                ? { ...item, me_too: true, me_too_count: item.me_too_count + 1 }
                : item
            )
          );
        }
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Status board"
        description="Open issues across the school. Add your name with Me too so duplicate reports are not needed."
      />

      <FilterChips
        label="Filter by status"
        options={STATUS_FILTERS}
        counts={counts}
        value={statusFilter}
        onChange={setStatusFilter}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={LayoutGrid}
          title="Nothing open right now"
          description="New and in-progress issues will appear here. Reported problems are listed by category and general area only."
        />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((ticket) => {
            const { icon: Icon, label } = getCategoryMeta(ticket.category);
            return (
              <li
                key={ticket.ticket_id}
                className="flex flex-col rounded-lg border border-gray-200 bg-surface-light p-4 shadow-sm dark:border-gray-700 dark:bg-surface-dark"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-900 dark:text-gray-100">{label}</p>
                      <p className="flex items-center gap-1 truncate text-sm text-gray-600 dark:text-gray-400">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {ticket.location || "Location not given"}
                      </p>
                    </div>
                  </div>
                  <Badge variant={getStatusBadgeVariant(ticket.status)} className="shrink-0">
                    {STATUS_LABELS[ticket.status] ?? ticket.status}
                  </Badge>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    <RelativeTime iso={ticket.created_at} />
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleMeToo(ticket)}
                    disabled={busyId === ticket.ticket_id}
                    aria-pressed={ticket.me_too}
                    className={`flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition focus-ring disabled:opacity-60 ${
                      ticket.me_too
                        ? "border-primary-600 bg-primary-600 text-white hover:bg-primary-700 dark:border-primary-400 dark:bg-primary-500"
                        : "border-gray-300 text-gray-700 hover:border-primary-400 hover:text-primary-700 dark:border-gray-600 dark:text-gray-200 dark:hover:border-primary-500 dark:hover:text-primary-300"
                    }`}
                  >
                    {ticket.me_too ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <span aria-hidden="true">+1</span>
                    )}
                    Me too{ticket.me_too_count > 0 ? ` · ${ticket.me_too_count}` : ""}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
