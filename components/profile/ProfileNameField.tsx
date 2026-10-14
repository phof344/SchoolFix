"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";

interface ProfileNameFieldProps {
  userId: string;
  fullName: string | null;
}

const NAME_MIN = 2;
const NAME_MAX = 80;

export function ProfileNameField({ userId, fullName }: ProfileNameFieldProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(fullName ?? "");
  const [error, setError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);

  // Return focus to the Edit button after saving or cancelling.
  useEffect(() => {
    if (wasEditing.current && !editing) editButtonRef.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  const validate = (name: string) => {
    const trimmed = name.trim();
    if (trimmed.length < NAME_MIN) return `Name must be at least ${NAME_MIN} characters`;
    if (trimmed.length > NAME_MAX) return `Name must be ${NAME_MAX} characters or fewer`;
    return undefined;
  };

  const cancel = () => {
    setValue(fullName ?? "");
    setError(undefined);
    setEditing(false);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const message = validate(value);
    setError(message);
    if (message) return;
    const trimmed = value.trim();
    if (trimmed === (fullName ?? "")) {
      setEditing(false);
      return;
    }
    setSaving(true);
    const { error: updateError } = await createClient()
      .from("profiles")
      .update({ full_name: trimmed })
      .eq("id", userId);
    setSaving(false);
    if (updateError) {
      toast.error("Could not save your name. Please try again.");
      return;
    }
    toast.success("Name updated");
    setEditing(false);
    router.refresh();
  };

  if (!editing) {
    return (
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate text-gray-900 dark:text-gray-100">
          {fullName || <span className="italic text-gray-500 dark:text-gray-400">Not set</span>}
        </span>
        <Button
          ref={editButtonRef}
          variant="ghost"
          size="sm"
          onClick={() => setEditing(true)}
          aria-label="Edit full name"
        >
          <Pencil className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Edit
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="space-y-3" noValidate>
      <Input
        id="profile-full-name"
        aria-label="Full name"
        value={value}
        maxLength={NAME_MAX}
        autoComplete="name"
        autoFocus
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") cancel();
        }}
        error={error}
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={cancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" size="sm" loading={saving}>
          Save
        </Button>
      </div>
    </form>
  );
}
