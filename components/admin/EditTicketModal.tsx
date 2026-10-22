"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { createClient } from "@/lib/supabase/client";
import { CATEGORY_OPTIONS } from "@/lib/utils/category";
import type { Ticket } from "@/lib/types/database";

interface EditTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: Ticket;
  userId: string;
}

export function EditTicketModal({ isOpen, onClose, ticket, userId }: EditTicketModalProps) {
  const router = useRouter();
  const [category, setCategory] = useState(ticket.category);
  const [location, setLocation] = useState(ticket.location);
  const [description, setDescription] = useState(ticket.description);
  const [errors, setErrors] = useState<{ location?: string; description?: string }>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCategory(ticket.category);
      setLocation(ticket.location);
      setDescription(ticket.description);
      setErrors({});
    }
  }, [isOpen, ticket.category, ticket.location, ticket.description]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const next: typeof errors = {};
    if (location.trim().length < 3) next.location = "Location must be at least 3 characters";
    if (description.trim().length < 10) next.description = "Description must be at least 10 characters";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("tickets")
        .update({
          category,
          location: location.trim(),
          description: description.trim(),
        })
        .eq("id", ticket.id);

      if (error) {
        toast.error("Could not save the changes. Please try again.");
        return;
      }

      await supabase.from("ticket_updates").insert({
        ticket_id: ticket.id,
        user_id: userId,
        old_status: ticket.status,
        new_status: ticket.status,
        note: "Ticket details edited",
      });

      toast.success("Ticket updated");
      onClose();
      router.refresh();
    } catch {
      toast.error("Could not save the changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit ticket">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Select
          label="Category"
          options={CATEGORY_OPTIONS}
          value={category}
          onChange={(event) => setCategory(event.target.value as Ticket["category"])}
        />
        <Input
          label="Location"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          error={errors.location}
        />
        <Textarea
          label="Description"
          rows={5}
          maxLength={1000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          error={errors.description}
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" type="button" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
