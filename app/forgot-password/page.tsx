"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { MailCheck } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AuthLayout } from "@/components/layout/AuthLayout";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const value = email.trim();
    if (!EMAIL_PATTERN.test(value)) {
      setError("Enter a valid email address");
      return;
    }
    setError(undefined);
    setSubmitting(true);

    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(value, {
        redirectTo: `${window.location.origin}/account/reset`,
      });

      if (resetError) {
        toast.error("Could not send the reset email. Please try again later.");
        return;
      }

      setSent(true);
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : "Could not send the reset email. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <AuthLayout
        title="Check your email"
        description="We sent a password reset link if that address has an account."
        footer={
          <Link
            href="/login"
            className="font-medium text-primary-600 hover:text-primary-700 focus-ring dark:text-primary-400 dark:hover:text-primary-300"
          >
            Back to sign in
          </Link>
        }
      >
        <div className="flex flex-col items-center gap-3 text-center" role="status">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success-100 dark:bg-success-500/15">
            <MailCheck className="h-7 w-7 text-success-600 dark:text-success-400" aria-hidden="true" />
          </span>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Open the link in the email and choose a new password. If it does not arrive within a
            few minutes, check your spam folder or ask an administrator to reset it.
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot password"
      description="Enter your school email and we will send you a reset link."
      footer={
        <Link
          href="/login"
          className="font-medium text-primary-600 hover:text-primary-700 focus-ring dark:text-primary-400 dark:hover:text-primary-300"
        >
          Back to sign in
        </Link>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <Input
          id="email"
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (error) setError(undefined);
          }}
          error={error}
        />
        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Send reset link
        </Button>
      </form>
    </AuthLayout>
  );
}
