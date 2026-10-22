"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import { USER_ROLES } from "@/lib/constants";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Select } from "@/components/ui/Select";

const SELF_SERVICE_ROLES = ["student", "teacher", "staff"] as const;
type SelfServiceRole = (typeof SELF_SERVICE_ROLES)[number];

type RoleOption = (typeof USER_ROLES)[number];

// The signup trigger silently clamps any other role to 'student', so the
// dropdown must offer exactly the three self-service roles. USER_ROLES also
// contains 'maintenance' and 'admin', which are granted separately via seed.sql.
function isSelfServiceRole(
  role: RoleOption
): role is RoleOption & { value: SelfServiceRole } {
  return (SELF_SERVICE_ROLES as readonly string[]).includes(role.value);
}

const ROLE_OPTIONS = USER_ROLES.filter(isSelfServiceRole);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

interface FormState {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: SelfServiceRole;
}

type FieldErrors = Partial<Record<keyof FormState, string>>;

const INITIAL_FORM: FormState = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
  role: "student",
};

function domainError(email: string, allowedDomains: string[]): string | undefined {
  if (allowedDomains.length === 0) return undefined;
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  if (allowedDomains.includes(domain)) return undefined;
  return `Use your school email (${allowedDomains.map((d) => `@${d}`).join(", ")})`;
}

function validateField(
  field: keyof FormState,
  value: string,
  allowedDomains: string[]
): string | undefined {
  if (field === "fullName" && value.trim() === "") {
    return "Enter your full name";
  }
  if (field === "email") {
    if (!EMAIL_PATTERN.test(value.trim())) return "Enter a valid email address";
    return domainError(value, allowedDomains);
  }
  if (field === "password" && value.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (field === "confirmPassword" && value !== "") {
    // Only validate confirm password if password field has been touched
    return undefined;
  }
  return undefined;
}

function validate(form: FormState, allowedDomains: string[]): FieldErrors {
  const errors: FieldErrors = {};

  if (form.fullName.trim() === "") {
    errors.fullName = "Enter your full name";
  }

  if (!EMAIL_PATTERN.test(form.email.trim())) {
    errors.email = "Enter a valid email address";
  } else {
    const emailError = domainError(form.email, allowedDomains);
    if (emailError) errors.email = emailError;
  }

  if (form.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }

  if (form.password !== form.confirmPassword) {
    errors.confirmPassword = "Passwords do not match";
  }

  return errors;
}

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [allowedDomains, setAllowedDomains] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    import("@/lib/supabase/client")
      .then(({ createClient }) =>
        createClient()
          .from("allowed_email_domains")
          .select("domain")
          .then(({ data }) => {
            if (!active || !data) return;
            setAllowedDomains(
              data
                .map((row) => String(row.domain).trim().toLowerCase())
                .filter(Boolean)
            );
          })
      )
      .catch(() => {
        // Missing table/migration: the database trigger still enforces the list.
      });
    return () => {
      active = false;
    };
  }, []);

  function update<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handleBlur(field: keyof FormState) {
    const error = validateField(field, form[field], allowedDomains);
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

    const nextErrors = validate(form, allowedDomains);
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

      const { error } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: { full_name: form.fullName.trim(), role: form.role },
        },
      });

      if (error) {
        toast.error(
          /database error/i.test(error.message) && allowedDomains.length > 0
            ? `Use your school email (${allowedDomains.map((d) => `@${d}`).join(", ")}).`
            : error.message
        );
        return;
      }

      toast.success("Account created. You can sign in now.");
      router.push("/login");
      router.refresh();
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : "Could not create your account. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create account"
      description="Report a maintenance issue at your school."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-primary-600 hover:text-primary-700 focus-ring dark:text-primary-400 dark:hover:text-primary-300"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <Input
          id="fullName"
          label="Full name"
          name="fullName"
          type="text"
          autoComplete="name"
          value={form.fullName}
          onChange={(event) => update("fullName", event.target.value)}
          onBlur={() => handleBlur("fullName")}
          error={errors.fullName}
        />

        <Input
          id="email"
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(event) => update("email", event.target.value)}
          onBlur={() => handleBlur("email")}
          hint={
            allowedDomains.length > 0
              ? `Use your school email (${allowedDomains.map((d) => `@${d}`).join(", ")}).`
              : undefined
          }
          error={errors.email}
        />

        <PasswordInput
          id="password"
          label="Password"
          name="password"
          autoComplete="new-password"
          value={form.password}
          onChange={(event) => update("password", event.target.value)}
          onBlur={() => handleBlur("password")}
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          error={errors.password}
        />

        <PasswordInput
          id="confirmPassword"
          label="Confirm password"
          name="confirmPassword"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={(event) => update("confirmPassword", event.target.value)}
          onBlur={() => handleBlur("confirmPassword")}
          error={errors.confirmPassword}
        />

        <Select
          id="role"
          label="Role"
          name="role"
          value={form.role}
          onChange={(event) =>
            update("role", event.target.value as SelfServiceRole)
          }
          options={ROLE_OPTIONS.map((option) => ({
            value: option.value,
            label: option.label,
          }))}
        />

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}

