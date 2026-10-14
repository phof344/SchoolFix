"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import type { TicketStatus } from "@/lib/types/database";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { createClient } from "@/lib/supabase/client";
import { formatStatus } from "@/lib/utils/status";

interface AdminStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketId: string;
  userId: string;
  currentStatus: TicketStatus;
  hasAssignee: boolean;
}

const STATUSES: TicketStatus[] = ["pending", "assigned", "in_progress", "completed", "cancelled"];
const NOTE_MAX = 500;

export function AdminStatusModal({
  isOpen,
  onClose,
  ticketId,
  userId,
  currentStatus,
  hasAssignee,
}: AdminStatusModalProps) {
  const [status, setStatus] = useState<TicketStatus>(currentStatus);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (isOpen) {
      setStatus(currentStatus);
      setNote("");
    }
  }, [isOpen, currentStatus]);

  const needsAssignee = (status === "assigned" || status === "in_progress") && !hasAssignee;
  const clearsAssignee = status === "pending" && hasAssignee && currentStatus !== "pending";
  const noteError =
    note.length > NOTE_MAX ? `Note must be ${NOTE_MAX} characters or fewer` : undefined;
  const unchanged = status === currentStatus;

  const handleSubmit = async () => {
    if (unchanged || needsAssignee || noteError) return;
    setLoading(true);
    const supabase = createClient();
    try {
      const changes: { status: TicketStatus; completed_at?: null; assigned_to?: null } = { status };
      if (status !== "completed") changes.completed_at = null;
      if (status === "pending") changes.assigned_to = null;

      const { error } = await supabase.from("tickets").update(changes).eq("id", ticketId);
      if (error) throw error;

      await supabase.from("ticket_updates").insert({
        ticket_id: ticketId,
        user_id: userId,
        old_status: currentStatus,
        new_status: status,
        note: note.trim() || null,
      });

      toast.success(`Status changed to ${formatStatus(status)}`);
      onClose();
      router.refresh();
    } catch {
      toast.error("Could not update the status. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Update status">
      <div className="space-y-4">
        <Select
          label="Status"
          options={STATUSES.map((s) => {
            const label = formatStatus(s);
            return { value: s, label: s === currentStatus ? `${label} (current)` : label };
          })}
          value={status}
          onChange={(e) => setStatus(e.target.value as TicketStatus)}
          error={needsAssignee ? "Assign someone to this ticket first." : undefined}
        />
        {clearsAssignee && (
          <p className="text-sm text-warning-700 dark:text-warning-400">
            Moving back to pending removes the current assignee.
          </p>
        )}
        <Textarea
          label="Note (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          error={noteError}
          placeholder="Why is the status changing?"
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            loading={loading}
            disabled={unchanged || needsAssignee || !!noteError}
          >
            Update status
          </Button>
        </div>
      </div>
    </Modal>
  );
}
