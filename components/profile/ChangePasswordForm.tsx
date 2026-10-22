"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { createClient } from "@/lib/supabase/client";

const MIN_LENGTH = 8;

interface ChangePasswordFormProps {
  /** Where to go after a successful change. */
  redirectTo: string;
}

export function ChangePasswordForm({ redirectTo }: ChangePasswordFormProps) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const next: typeof errors = {};
    if (password.length < MIN_LENGTH) next.password = `Use at least ${MIN_LENGTH} characters`;
    if (confirm !== password) next.confirm = "Passwords don't match";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      const { error } = await createClient().auth.updateUser({
        password,
        // Clears the first-sign-in flag set when an admin created the account.
        data: { must_change_password: false },
      });
      if (error) {
        toast.error(
          /different from the old/i.test(error.message)
            ? "Choose a password different from your current one."
            : "Could not change your password. Please try again."
        );
        return;
      }
      toast.success("Password updated");
      router.push(redirectTo);
      router.refresh();
    } catch {
      toast.error("Could not change your password. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <PasswordInput
        id="new-password"
        label="New password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        hint={`At least ${MIN_LENGTH} characters.`}
        error={errors.password}
      />
      <PasswordInput
        id="confirm-new-password"
        label="Confirm new password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        error={errors.confirm}
      />
      <Button type="submit" size="lg" loading={saving} className="w-full">
        Save new password
      </Button>
    </form>
  );
}
