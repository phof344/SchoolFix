"use client";

import { useEffect, useRef, useState } from "react";
import type { TicketUpdate } from "@/lib/types/database";
import { createClient } from "@/lib/supabase/client";
import { Skeleton } from "@/components/ui/Skeleton";
import { TicketTimeline } from "@/components/tickets/TicketTimeline";

interface TicketActivityProps {
  ticketId: string;
  createdAt?: string;
  refreshKey?: number;
}

export type ActivityUpdate = TicketUpdate & {
  user?: { full_name?: string | null; email?: string | null } | null;
};

export function TicketActivity({
  ticketId,
  createdAt,
  refreshKey = 0,
}: TicketActivityProps) {
  const [updates, setUpdates] = useState<ActivityUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const latestIdRef = useRef(ticketId);
  const loadedIdRef = useRef<string | null>(null);

  useEffect(() => {
    latestIdRef.current = ticketId;
    if (loadedIdRef.current !== ticketId) {
      setLoading(true);
      loadedIdRef.current = ticketId;
    }
    const supabase = createClient();
    supabase
      .from("ticket_updates")
      .select("*, user:profiles(full_name,email)")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (latestIdRef.current !== ticketId) return;
        setUpdates((data as ActivityUpdate[] | null) ?? []);
        setLoading(false);
      });
  }, [ticketId, refreshKey]);

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading activity">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="flex-1 space-y-2 pt-1">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (updates.length === 0 && !createdAt) {
    return (
      <p className="text-sm text-gray-500 dark:text-gray-400">No activity yet.</p>
    );
  }

  return <TicketTimeline updates={updates} createdAt={createdAt} />;
}
