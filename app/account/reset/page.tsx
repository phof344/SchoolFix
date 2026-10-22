"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";

const MIN_LENGTH = 8;

type Status = "checking" | "ready" | "missing";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    import("@/lib/supabase/client")
      .then(({ createClient }) => {
        const supabase = createClient();
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((event, session) => {
          if (!active) return;
          if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
            setStatus("ready");
          }
        });
        unsubscribe = () => subscription.unsubscribe();

        return supabase.auth.getSession().then(({ data }) => {
          if (active && data.session) setStatus("ready");
          // The recovery token is parsed asynchronously from the URL hash. Give it
          // a moment before declaring the link expired.
          setTimeout(() => {
            if (active) setStatus((current) => (current === "checking" ? "missing" : current));
          }, 1500);
        });
      })
      .catch(() => {
        if (active) setStatus("missing");
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const next: typeof errors = {};
    if (password.length < MIN_LENGTH) next.password = `Use at least ${MIN_LENGTH} characters`;
    if (confirm !== password) next.confirm = "Passwords don't match";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password,
        data: { must_change_password: false },
      });

      if (error) {
        toast.error(
          /different from the old/i.test(error.message)
            ? "Choose a password different from your current one."
            : "Could not set the new password. Request a new reset link and try again."
        );
        return;
      }

      toast.success("Password updated. Sign in with your new password.");
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  if (status === "checking") {
    return (
      <AuthLayout
        title="Reset password"
        description="Checking your reset link..."
        footer={
          <Link
            href="/login"
            className="font-medium text-primary-600 hover:text-primary-700 focus-ring dark:text-primary-400 dark:hover:text-primary-300"
          >
            Back to sign in
          </Link>
        }
      >
        <div className="flex justify-center py-6">
          <LoadingSpinner />
        </div>
      </AuthLayout>
    );
  }

  if (status === "missing") {
    return (
      <AuthLayout
        title="Link expired"
        description="This password reset link is invalid or has already been used."
        footer={
          <Link
            href="/login"
            className="font-medium text-primary-600 hover:text-primary-700 focus-ring dark:text-primary-400 dark:hover:text-primary-300"
          >
            Back to sign in
          </Link>
        }
      >
        <Link
          href="/forgot-password"
          className="block w-full rounded-lg bg-primary-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-primary-700 focus-ring"
        >
          Request a new link
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      description="Pick a new password for your account."
      footer={
        <Link
          href="/login"
          className="font-medium text-primary-600 hover:text-primary-700 focus-ring dark:text-primary-400 dark:hover:text-primary-300"
        >
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <PasswordInput
          id="new-password"
          label="New password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          hint={`At least ${MIN_LENGTH} characters.`}
          error={errors.password}
        />
        <PasswordInput
          id="confirm-new-password"
          label="Confirm new password"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          error={errors.confirm}
        />
        <Button type="submit" size="lg" loading={saving} className="w-full">
          Save new password
        </Button>
      </form>
    </AuthLayout>
  );
}
