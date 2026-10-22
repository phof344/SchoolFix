"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "react-hot-toast";
import type { ProgressStep } from "@/lib/types/database";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { createClient } from "@/lib/supabase/client";
import { PROGRESS_STEPS, getStepMeta } from "@/lib/utils/progressStep";

interface PostProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketId: string;
  /** Called after a step is saved (e.g. to refresh the drawer's activity list). */
  onPosted?: () => void;
}

const NOTE_MAX = 500;

const HINTS: Record<ProgressStep, string> = {
  inspected: "You've looked at the problem on site.",
  parts_ordered: "Parts or materials are on the way.",
  on_hold: "Blocked by something outside your control.",
  scheduled: "The repair is booked for a specific time.",
};

export function PostProgressModal({ isOpen, onClose, ticketId, onPosted }: PostProgressModalProps) {
  const [step, setStep] = useState<ProgressStep | null>(null);
  const [partsDate, setPartsDate] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (isOpen) {
      setStep(null);
      setPartsDate("");
      setScheduledAt("");
      setNote("");
      setErrors({});
    }
  }, [isOpen]);

  const validate = (): Record<string, string> => {
    const next: Record<string, string> = {};
    if (!step) next.step = "Pick what has happened";
    if (step === "on_hold" && !note.trim()) next.note = "Say what the ticket is waiting for";
    if (step === "scheduled" && !scheduledAt) next.scheduledAt = "Choose when the repair will happen";
    if (note.length > NOTE_MAX) next.note = `Notes must be ${NOTE_MAX} characters or fewer`;
    return next;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0 || !step) return;

    // Dates without a time are stored at local noon so they don't shift a day across time zones.
    const stepAt =
      step === "scheduled" && scheduledAt
        ? new Date(scheduledAt).toISOString()
        : step === "parts_ordered" && partsDate
          ? new Date(`${partsDate}T12:00`).toISOString()
          : null;

    setSaving(true);
    try {
      const { error } = await createClient().rpc("post_progress_step", {
        p_ticket_id: ticketId,
        p_step: step,
        p_note: note.trim() || null,
        p_step_at: stepAt,
      });

      if (error) {
        // PGRST202: the function doesn't exist yet (migration not run).
        toast.error(
          error.code === "PGRST202"
            ? "Progress updates aren't set up yet. Ask an admin to run the progress-steps migration."
            : error.message || "Could not post the update. Please try again."
        );
        return;
      }
      toast.success(`Posted: ${getStepMeta(step).label}`);
      onClose();
      onPosted?.();
      router.refresh();
    } catch {
      toast.error("Could not post the update. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const today = format(new Date(), "yyyy-MM-dd");
  const nowLocal = format(new Date(), "yyyy-MM-dd'T'HH:mm");

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Post an update">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <fieldset aria-describedby={errors.step ? "progress-step-error" : undefined}>
          <legend className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">What&apos;s happened?</legend>
          <div className="grid grid-cols-2 gap-2">
            {PROGRESS_STEPS.map((value) => {
              const { label, icon: Icon } = getStepMeta(value);
              const checked = step === value;
              return (
                <label
                  key={value}
                  className={`flex min-h-[72px] cursor-pointer flex-col items-start gap-1 rounded-lg border-2 p-3 text-left transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-500 ${
                    checked
                      ? "border-primary-600 bg-primary-50 dark:border-primary-400 dark:bg-primary-500/10"
                      : "border-gray-200 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:hover:border-gray-600 dark:hover:bg-gray-800"
                  }`}
                >
                  <input
                    type="radio"
                    name="progress-step"
                    value={value}
                    checked={checked}
                    onChange={() => {
                      setStep(value);
                      setErrors({});
                    }}
                    className="sr-only"
                  />
                  <span
                    className={`flex items-center gap-2 text-sm font-medium ${
                      checked ? "text-primary-700 dark:text-primary-300" : "text-gray-900 dark:text-gray-100"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {label}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{HINTS[value]}</span>
                </label>
              );
            })}
          </div>
          {errors.step && (
            <p id="progress-step-error" className="mt-2 text-sm text-red-600 dark:text-red-400">
              {errors.step}
            </p>
          )}
        </fieldset>

        {step === "parts_ordered" && (
          <Input
            id="progress-parts-date"
            type="date"
            label="Expected arrival (optional)"
            min={today}
            value={partsDate}
            onChange={(e) => setPartsDate(e.target.value)}
          />
        )}

        {step === "scheduled" && (
          <Input
            id="progress-scheduled-at"
            type="datetime-local"
            label="Repair scheduled for"
            required
            min={nowLocal}
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            error={errors.scheduledAt}
          />
        )}

        {step && (
          <Textarea
            label={step === "on_hold" ? "What is it waiting for?" : "Note (optional)"}
            required={step === "on_hold"}
            rows={3}
            maxLength={NOTE_MAX}
            placeholder={
              step === "on_hold"
                ? "e.g. Need the room unlocked by the caretaker"
                : "Anything the reporter should know"
            }
            value={note}
            onChange={(e) => setNote(e.target.value)}
            error={errors.note}
          />
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Post update
          </Button>
        </div>
      </form>
    </Modal>
  );
}
