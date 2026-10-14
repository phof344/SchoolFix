"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { createClient } from "@/lib/supabase/client";

interface CancelTicketButtonProps {
  ticketId: string;
  userId: string;
  className?: string;
}

export function CancelTicketButton({ ticketId, userId, className }: CancelTicketButtonProps) {
  const [cancelling, setCancelling] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const router = useRouter();

  const handleCancel = async () => {
    setCancelling(true);
    const supabase = createClient();
    try {
      const { data: ticket, error: fetchError } = await supabase
        .from("tickets")
        .select("status")
        .eq("id", ticketId)
        .single();
      if (fetchError) throw fetchError;

      const { error: updateError } = await supabase
        .from("tickets")
        .update({ status: "cancelled" })
        .eq("id", ticketId);
      if (updateError) throw updateError;

      // Best-effort: the "Reporters can log their own cancellation" policy allows this row,
      // but the ticket is already cancelled, so a failed history insert is not surfaced.
      await supabase.from("ticket_updates").insert({
        ticket_id: ticketId,
        user_id: userId,
        old_status: ticket?.status,
        new_status: "cancelled",
        note: "Ticket cancelled",
      });

      toast.success("Ticket cancelled");
      router.refresh();
      setConfirmOpen(false);
    } catch {
      toast.error("Could not cancel the ticket. Please try again.");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <>
      <Button variant="danger" onClick={() => setConfirmOpen(true)} className={className}>
        Cancel ticket
      </Button>
      <Modal isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} title="Cancel ticket">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Are you sure you want to cancel this ticket?
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
            Keep ticket
          </Button>
          <Button variant="danger" loading={cancelling} onClick={handleCancel}>
            Yes, cancel it
          </Button>
        </div>
      </Modal>
    </>
  );
}
