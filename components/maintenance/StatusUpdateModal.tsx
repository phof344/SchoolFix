"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { createClient } from "@/lib/supabase/client";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { getStatusLabel } from "@/lib/utils/status";

interface StatusUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketId: string;
  userId: string;
  action: "start" | "complete";
  /** Start work on an unassigned ticket from the shared queue, making it the caller's. */
  claim?: boolean;
}

export function StatusUpdateModal({
  isOpen,
  onClose,
  ticketId,
  userId,
  action,
  claim = false,
}: StatusUpdateModalProps) {
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const NOTE_MAX = 500;

  const handleNoteBlur = () => {
    if (note.length > NOTE_MAX) {
      setNoteError(`Note must be ${NOTE_MAX} characters or fewer`);
    } else {
      setNoteError(undefined);
    }
  };

  const handleSubmit = async () => {
    if (note.length > NOTE_MAX) {
      setNoteError(`Note must be ${NOTE_MAX} characters or fewer`);
      return;
    }
    setLoading(true);
    try {
      const newStatus = action === "start" ? "in_progress" : "completed";
      const { data: ticket } = await supabase
        .from("tickets")
        .select("status")
        .eq("id", ticketId)
        .single();

      if (claim) {
        // Only succeeds while nobody else has claimed the ticket.
        const { data: claimed, error: claimError } = await supabase
          .from("tickets")
          .update({ status: newStatus, assigned_to: userId })
          .eq("id", ticketId)
          .is("assigned_to", null)
          .eq("status", "pending")
          .select("id");
        if (claimError) throw claimError;
        if (!claimed || claimed.length === 0) {
          toast.error("Another maintenance worker already took this ticket");
          onClose();
          router.refresh();
          return;
        }
      } else {
        const { error: updateError } = await supabase
          .from("tickets")
          .update({ status: newStatus })
          .eq("id", ticketId);
        if (updateError) throw updateError;
      }

      await supabase.from("ticket_updates").insert({
        ticket_id: ticketId,
        user_id: userId,
        old_status: ticket?.status,
        new_status: newStatus,
        note: note || (action === "start" ? "Work started" : "Work completed"),
      });

      toast.success(`Ticket marked as ${getStatusLabel(newStatus)}`);
      onClose();
      setNote("");
      setNoteError(undefined);
      router.refresh();
    } catch {
      toast.error("Could not update the ticket. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={action === "start" ? "Start work" : "Mark as completed"}
    >
      <div className="space-y-4">
        {claim && (
          <p className="text-sm text-gray-600 dark:text-gray-400">
            This ticket is open to all maintenance staff.{" "}
            {action === "start" ? "Starting work assigns it to you." : "Completing it records you as the person who fixed it."}
          </p>
        )}
        <Textarea
          label="Notes (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={handleNoteBlur}
          error={noteError}
          placeholder="Add any notes..."
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            {action === "start" ? "Start work" : "Mark completed"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
