"use client";

import { useState } from "react";
import { CheckCircle2, ListPlus, Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusUpdateModal } from "@/components/maintenance/StatusUpdateModal";
import { PostProgressModal } from "@/components/maintenance/PostProgressModal";

interface MaintenanceActionsProps {
  ticketId: string;
  userId: string;
  status: string;
  /** True when the ticket is unassigned and pending, so starting (or completing) claims it. */
  claimable?: boolean;
}

type Dialog = "start" | "complete" | "progress" | null;

export function MaintenanceActions({
  ticketId,
  userId,
  status,
  claimable = false,
}: MaintenanceActionsProps) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);

  const openQueue = claimable && status === "pending";
  const canStart = status === "assigned" || openQueue;
  // Steps need someone responsible, so the open queue has to be claimed first.
  const canPost = status === "assigned" || status === "in_progress";
  // "Done" is allowed from every active state, including straight from the queue.
  const canComplete = canStart || status === "in_progress";

  if (!canStart && !canPost && !canComplete) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {canStart && (
        <Button onClick={() => setDialog("start")} className="flex-1 sm:flex-none">
          <Play className="mr-2 h-4 w-4" aria-hidden="true" />
          Start work
        </Button>
      )}
      {canPost && (
        <Button
          variant={canStart ? "secondary" : "primary"}
          onClick={() => setDialog("progress")}
          className="flex-1 sm:flex-none"
        >
          <ListPlus className="mr-2 h-4 w-4" aria-hidden="true" />
          Post update
        </Button>
      )}
      {canComplete && (
        <Button variant="secondary" onClick={() => setDialog("complete")} className="flex-1 sm:flex-none">
          <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />
          Mark completed
        </Button>
      )}

      <StatusUpdateModal
        isOpen={dialog === "start"}
        onClose={close}
        ticketId={ticketId}
        userId={userId}
        action="start"
        claim={openQueue}
      />
      <StatusUpdateModal
        isOpen={dialog === "complete"}
        onClose={close}
        ticketId={ticketId}
        userId={userId}
        action="complete"
        claim={openQueue}
      />
      <PostProgressModal isOpen={dialog === "progress"} onClose={close} ticketId={ticketId} />
    </div>
  );
}
