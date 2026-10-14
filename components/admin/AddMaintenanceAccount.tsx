"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, UserPlus } from "lucide-react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { createMaintenanceAccount } from "@/app/admin/users/actions";

type Created = { email: string; fullName: string; temporaryPassword: string };

export function AddMaintenanceAccount() {
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const close = () => {
    setOpen(false);
    setFullName("");
    setEmail("");
    setError(null);
    setCreated(null);
    setCopied(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createMaintenanceAccount({ fullName, email });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCreated(result);
      router.refresh();
    });
  };

  const copyDetails = async () => {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(
        `SchoolFix maintenance account\nEmail: ${created.email}\nTemporary password: ${created.temporaryPassword}\nYou'll be asked to choose your own password when you first sign in.`
      );
      setCopied(true);
      toast.success("Sign-in details copied");
    } catch {
      toast.error("Could not copy. Select the details and copy them by hand.");
    }
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <UserPlus className="mr-2 h-4 w-4" aria-hidden="true" />
        Add maintenance account
      </Button>
      <Modal isOpen={open} onClose={close} title={created ? "Account created" : "Add maintenance account"}>
        {created ? (
          <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Give these details to <span className="font-medium text-gray-900 dark:text-gray-100">{created.fullName}</span>.
              They&apos;ll be asked to choose their own password when they first sign in.
            </p>
            <dl className="space-y-2 rounded-lg bg-gray-100 p-4 text-sm dark:bg-gray-800">
              <div className="flex justify-between gap-4">
                <dt className="text-gray-600 dark:text-gray-400">Email</dt>
                <dd className="break-all font-medium">{created.email}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-600 dark:text-gray-400">Temporary password</dt>
                <dd className="select-all font-mono font-medium tracking-wide">{created.temporaryPassword}</dd>
              </div>
            </dl>
            <p className="text-xs text-warning-700 dark:text-warning-400">
              This password won&apos;t be shown again. Copy it now.
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={close}>
                Done
              </Button>
              <Button onClick={copyDetails}>
                {copied ? <Check className="mr-2 h-4 w-4" aria-hidden="true" /> : <Copy className="mr-2 h-4 w-4" aria-hidden="true" />}
                {copied ? "Copied" : "Copy sign-in details"}
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Creates a sign-in for a maintenance worker with a temporary password.
            </p>
            <Input
              id="new-worker-name"
              label="Full name"
              autoComplete="off"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              maxLength={80}
              required
            />
            <Input
              id="new-worker-email"
              label="Email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {error && (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={close} disabled={pending}>
                Cancel
              </Button>
              <Button type="submit" loading={pending}>
                Create account
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
