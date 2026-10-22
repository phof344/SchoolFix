"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import { ROLE_HOME_ROUTES, USER_ROLES } from "@/lib/constants";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { AuthLayout } from "@/components/layout/AuthLayout";
import type { UserRole } from "@/lib/types/database";

// The role must come from `profiles`, never from user metadata: metadata is
// whatever the client sent at signup and goes stale as soon as an admin changes
// a role. RLS limits this read to the caller's own row.
function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" && USER_ROLES.some((role) => role.value === value)
  );
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormState {
  email: string;
  password: string;
}

type FieldErrors = Partial<Record<keyof FormState, string>>;

const INITIAL_FORM: FormState = {
  email: "",
  password: "",
};

function validateField(field: keyof FormState, value: string): string | undefined {
  if (field === "email" && !EMAIL_PATTERN.test(value.trim())) {
    return "Enter a valid email address";
  }
  if (field === "password" && value === "") {
    return "Enter your password";
  }
  return undefined;
}

function validate(form: FormState): FieldErrors {
  const errors: FieldErrors = {};

  if (!EMAIL_PATTERN.test(form.email.trim())) {
    errors.email = "Enter a valid email address";
  }

  if (form.password === "") {
    errors.password = "Enter your password";
  }

  return errors;
}

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  function update<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handleBlur(field: keyof FormState) {
    const error = validateField(field, form[field]);
    setErrors((current) => {
      const next = { ...current };
      if (error) {
        next[field] = error;
      } else {
        delete next[field];
      }
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    const nextErrors = validate(form);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    setSubmitting(true);

    try {
      // Imported and created on demand rather than at module scope: keeping
      // supabase-js out of the initial bundle improves LCP, and it throws when
      // the Supabase env vars are missing, which must surface as a toast on
      // submit instead of blanking the page during render.
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();

      const { data, error } = await supabase.auth.signInWithPassword({
        email: form.email.trim(),
        password: form.password,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      if (!data.user) {
        toast.error("Sign-in did not return a user. Please try again.");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

      if (profileError || !profile || !isUserRole(profile.role)) {
        // Authenticated but unroutable. Drop the session rather than leave the
        // user signed in on a page they cannot leave.
        await supabase.auth.signOut();
        toast.error(
          profileError
            ? "Signed in, but your profile could not be loaded. Please try again."
            : "Your account has an unrecognised role. Contact an administrator."
        );
        return;
      }

      toast.success("Signed in successfully.");
      router.push(ROLE_HOME_ROUTES[profile.role]);
      router.refresh();
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : "Could not sign in. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Sign in"
      description="Welcome back. Enter your details to continue."
      footer={
        <>
          No account yet?{" "}
          <Link
            href="/register"
            className="font-medium text-primary-600 hover:text-primary-700 focus-ring dark:text-primary-400 dark:hover:text-primary-300"
          >
            Create one
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <Input
          id="email"
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(event) => update("email", event.target.value)}
          onBlur={() => handleBlur("email")}
          error={errors.email}
        />

        <PasswordInput
          id="password"
          label="Password"
          name="password"
          autoComplete="current-password"
          value={form.password}
          onChange={(event) => update("password", event.target.value)}
          onBlur={() => handleBlur("password")}
          error={errors.password}
        />

        <div className="flex justify-end">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-primary-600 hover:text-primary-700 focus-ring dark:text-primary-400 dark:hover:text-primary-300"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}