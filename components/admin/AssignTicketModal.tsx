"use client";

import { useState, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { createClient } from "@/lib/supabase/client";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";

interface AssignTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketId: string;
  userId: string;
  currentStatus: string;
}

export function AssignTicketModal({
  isOpen,
  onClose,
  ticketId,
  userId,
  currentStatus,
}: AssignTicketModalProps) {
  const [maintenance, setMaintenance] = useState<Array<{id:string; full_name?:string|null; email?:string|null}>>([]);
  const [selected, setSelected] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!isOpen) return;
    const supabase = createClient();
    let active = true;
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("role", "maintenance")
      .then(({ data }) => {
        if (active) setMaintenance(data || []);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  const handleSubmit = async () => {
    if (!selected) {
      toast.error("Pick a maintenance worker first");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const newStatus = currentStatus === "pending" ? "assigned" : currentStatus;
      const { error: assignError } = await supabase
        .from("tickets")
        .update({ assigned_to: selected, status: newStatus })
        .eq("id", ticketId);
      if (assignError) throw assignError;

      await supabase.from("ticket_updates").insert({
        ticket_id: ticketId,
        user_id: userId,
        old_status: currentStatus,
        new_status: newStatus,
        note: note || "Ticket assigned",
      });

      toast.success("Ticket assigned");
      onClose();
      setNote("");
      setSelected("");
      router.refresh();
    } catch {
      toast.error("Could not assign the ticket. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Assign ticket">
      <div className="space-y-4">
        <Select
          label="Assign to"
          options={[
            { value: "", label: "Select..." },
            ...maintenance.map((m: {id:string; full_name?:string|null; email?:string|null}) => ({
              value: m.id,
              label: m.full_name || m.email || ''
            })),
          ]}
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        />
        <Textarea
          label="Note (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add assignment note..."
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={loading}>
            Assign
          </Button>
        </div>
      </div>
    </Modal>
  );
}

