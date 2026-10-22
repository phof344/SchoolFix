"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { PhotoUpload, type SelectedPhoto } from "@/components/forms/PhotoUpload";
import { createClient } from "@/lib/supabase/client";
import { toast } from "react-hot-toast";
import { CATEGORY_OPTIONS, getCategoryMeta } from "@/lib/utils/category";

interface TicketFormProps {
  userId: string;
}

const DESCRIPTION_MIN = 10;
const DESCRIPTION_MAX = 1000;
const EMPTY_FORM = { category: "", location: "", description: "" };

function Section({ step, title, hint, children }: { step: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-surface-light p-5 shadow-md dark:bg-surface-dark sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
          aria-hidden="true"
        >
          {step}
        </span>
        <div>
          <h2 className="heading-sm">{title}</h2>
          {hint && <p className="text-sm text-gray-600 dark:text-gray-400">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function SubmittedState({ ticketId, onReset }: { ticketId: string; onReset: () => void }) {
  return (
    <div className="rounded-lg bg-surface-light p-8 text-center shadow-md dark:bg-surface-dark" role="status">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-100 dark:bg-success-500/15">
        <svg
          viewBox="0 0 24 24"
          className="h-8 w-8 text-success-600 dark:text-success-400"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 12.5l4.5 4.5L20 6.5" className="animate-check-draw" />
        </svg>
      </span>
      <h2 className="heading-md mt-4">Ticket submitted</h2>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        Ticket <span className="font-mono">#{ticketId.slice(0, 8)}</span> is now in the maintenance queue.
        You can follow its progress any time from My Tickets.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <ButtonLink href={`/tickets/${ticketId}`}>View ticket</ButtonLink>
        <Button variant="secondary" onClick={onReset}>
          <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
          Submit another
        </Button>
      </div>
    </div>
  );
}

export function TicketForm({ userId }: TicketFormProps) {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [photo, setPhoto] = useState<SelectedPhoto | null>(null);
  const [photoProcessing, setPhotoProcessing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  // Bumped on "Submit another" so PhotoUpload remounts with an empty preview.
  const [formKey, setFormKey] = useState(0);
  const router = useRouter();

  const fieldError = (field: string, value: string): string | undefined => {
    const v = value.trim();
    if (field === "category" && !v) return "Pick what kind of problem this is";
    if (field === "location" && v.length < 3) return "Location must be at least 3 characters";
    if (field === "description" && v.length < DESCRIPTION_MIN)
      return `Description must be at least ${DESCRIPTION_MIN} characters`;
    return undefined;
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    for (const field of ["category", "location", "description"] as const) {
      const message = fieldError(field, formData[field]);
      if (message) newErrors[field] = message;
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateField = (field: string, value: string) => {
    setErrors((prev) => {
      const next = { ...prev };
      const message = fieldError(field, value);
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (photoProcessing) return;
    if (!validate()) return;

    setLoading(true);
    let uploadedPath: string | null = null;
    try {
      const supabase = createClient();
      let photoUrl: string | null = null;

      // Upload only now, so an abandoned form never leaves an orphaned file.
      if (photo) {
        uploadedPath = `${userId}/${Date.now()}.${photo.extension}`;
        const { error: uploadError } = await supabase.storage
          .from("ticket-photos")
          .upload(uploadedPath, photo.blob, {
            cacheControl: "3600",
            upsert: false,
            contentType: photo.blob.type || undefined,
          });
        if (uploadError) {
          throw new Error(
            "Could not upload the photo. Please try again, or remove it and submit without one."
          );
        }
        const { data } = supabase.storage.from("ticket-photos").getPublicUrl(uploadedPath);
        photoUrl = data.publicUrl;
      }

      const { data: ticket, error } = await supabase
        .from("tickets")
        .insert({
          reporter_id: userId,
          category: formData.category,
          location: formData.location.trim(),
          description: formData.description.trim(),
          photo_url: photoUrl,
          status: "pending",
        })
        .select("id")
        .single();

      if (error || !ticket) {
        throw new Error(error?.message || "Failed to create ticket");
      }

      setSubmittedId(ticket.id);
      router.refresh();
    } catch (error) {
      // Do not leave a photo behind if the ticket itself was rejected.
      if (uploadedPath) {
        try {
          await createClient().storage.from("ticket-photos").remove([uploadedPath]);
        } catch {
          // Best effort; the ticket was not created either way.
        }
      }
      const message = error instanceof Error ? error.message : "Failed to submit ticket";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFormData(EMPTY_FORM);
    setPhoto(null);
    setPhotoProcessing(false);
    setErrors({});
    setSubmittedId(null);
    setFormKey((k) => k + 1);
  };

  if (submittedId) {
    return <SubmittedState ticketId={submittedId} onReset={reset} />;
  }

  const descriptionLength = formData.description.trim().length;

  return (
    <form key={formKey} onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Section step={1} title="Problem Category" hint="Select the category that best describes the issue. You can add more detail below.">
        <fieldset aria-describedby={errors.category ? "category-error" : undefined}>
          <legend className="sr-only">Category</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {CATEGORY_OPTIONS.map(({ value, label }) => {
              const { icon: Icon } = getCategoryMeta(value);
              const checked = formData.category === value;
              return (
                <label
                  key={value}
                  className={`relative flex min-h-[88px] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 p-3 text-center text-sm font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-500 has-[:focus-visible]:ring-offset-2 dark:has-[:focus-visible]:ring-offset-gray-900 ${
                    checked
                      ? "border-primary-600 bg-primary-50 text-primary-700 dark:border-primary-400 dark:bg-primary-500/10 dark:text-primary-300"
                      : "border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:border-gray-600 dark:hover:bg-gray-800"
                  }`}
                >
                  <input
                    type="radio"
                    name="category"
                    value={value}
                    checked={checked}
                    onChange={() => {
                      setFormData((f) => ({ ...f, category: value }));
                      validateField("category", value);
                    }}
                    className="sr-only"
                  />
                  <Icon className="h-6 w-6" aria-hidden="true" />
                  {label}
                </label>
              );
            })}
          </div>
        </fieldset>
        {errors.category && (
          <p id="category-error" className="mt-2 text-sm text-red-600 dark:text-red-400">
            {errors.category}
          </p>
        )}
      </Section>

      <Section step={2} title="Location Details">
        <Input
          id="ticket-location"
          label="Location"
          required
          placeholder="e.g. Building B, Room 204"
          hint="Building and room, or a landmark staff will recognise."
          value={formData.location}
          onChange={(e) => setFormData((f) => ({ ...f, location: e.target.value }))}
          onBlur={(e) => validateField("location", e.target.value)}
          error={errors.location}
        />
      </Section>

      <Section step={3} title="Description & Photo" hint="Describe what happened and when it started. A photo helps staff bring the right tools.">
        <div className="space-y-4">
          <div>
            <Textarea
              label="Description"
              required
              placeholder="e.g. The tap by the door has been leaking since Monday and water pools on the floor."
              rows={5}
              maxLength={DESCRIPTION_MAX}
              aria-describedby="description-count"
              value={formData.description}
              onChange={(e) => setFormData((f) => ({ ...f, description: e.target.value }))}
              onBlur={(e) => validateField("description", e.target.value)}
              error={errors.description}
            />
            <p id="description-count" className="mt-1 text-right text-xs text-gray-500 dark:text-gray-400">
              {descriptionLength < DESCRIPTION_MIN
                ? `${DESCRIPTION_MIN - descriptionLength} more characters needed`
                : `${formData.description.length}/${DESCRIPTION_MAX}`}
            </p>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">Photo (optional)</p>
            <PhotoUpload
              key={formKey}
              onPhotoReady={setPhoto}
              onProcessingChange={setPhotoProcessing}
              onRemove={() => setPhoto(null)}
            />
          </div>
        </div>
      </Section>

      <Button type="submit" size="lg" loading={loading} disabled={photoProcessing} className="w-full">
        {photoProcessing ? "Preparing photo..." : loading ? "Submitting..." : "Submit ticket"}
      </Button>
    </form>
  );
}
