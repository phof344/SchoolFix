"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AdminTicket } from "@/lib/types/database";
import { Drawer } from "@/components/ui/Drawer";
import { TicketDetailPanel } from "./TicketDetailPanel";
import { AdminTicketActions } from "./AdminTicketActions";
import { TicketActivity } from "./TicketActivity";
import { CommentComposer } from "@/components/tickets/detail/CommentComposer";
import { createClient } from "@/lib/supabase/client";

interface TicketDrawerProps {
  ticket: AdminTicket | null;
  onClose: () => void;
  returnFocusId?: string;
}

export function TicketDrawer({
  ticket,
  onClose,
  returnFocusId,
}: TicketDrawerProps) {
  const router = useRouter();
  const lastTicketRef = useRef<AdminTicket | null>(null);
  const activityId = useId();
  const [activityKey, setActivityKey] = useState(0);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => setCurrentUserId(data.user?.id ?? null));
  }, []);

  if (ticket) lastTicketRef.current = ticket;
  const displayTicket = ticket ?? lastTicketRef.current;

  return (
    <Drawer
      isOpen={!!ticket}
      onClose={onClose}
      title="Ticket details"
      returnFocusId={returnFocusId}
      footer={
        displayTicket && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <AdminTicketActions
              ticket={displayTicket}
              onUpdate={router.refresh}
              onActionComplete={() => setActivityKey((k) => k + 1)}
              onDeleted={() => {
                onClose();
                router.refresh();
              }}
            />
            <Link
              href={`/admin/tickets/${displayTicket.id}`}
              className="inline-flex min-h-[44px] items-center text-sm font-medium text-primary-600 hover:underline focus-ring dark:text-primary-400"
            >
              Open full page
            </Link>
          </div>
        )
      }
    >
      {displayTicket && (
        <div className="space-y-6">
          <TicketDetailPanel ticket={displayTicket} />
          <section aria-labelledby={activityId}>
            <h3
              id={activityId}
              className="mb-3 text-base font-semibold text-gray-900 dark:text-gray-100"
            >
              Activity
            </h3>
            <TicketActivity
              ticketId={displayTicket.id}
              createdAt={displayTicket.created_at}
              refreshKey={activityKey}
            />
            {currentUserId && (
              <div className="mt-6">
                <CommentComposer
                  ticketId={displayTicket.id}
                  userId={currentUserId}
                  status={displayTicket.status}
                  onPosted={() => setActivityKey((k) => k + 1)}
                />
              </div>
            )}
          </section>
        </div>
      )}
    </Drawer>
  );
}
