import type { ReactNode } from "react";
import Link from "next/link";
import { getUser, getUserProfile } from "@/lib/utils/auth";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProfileNameField } from "@/components/profile/ProfileNameField";
import { AppearanceSetting } from "@/components/profile/AppearanceSetting";

function getInitials(name: string | null | undefined, email: string | null | undefined) {
  const source = (name || email || "").trim();
  if (!source) return "?";
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function Row({ label, children, note }: { label: string; children: ReactNode; note?: string }) {
  return (
    <div className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr] sm:items-center sm:gap-4">
      <dt className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</dt>
      <dd className="min-w-0">
        {children}
        {note && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{note}</p>}
      </dd>
    </div>
  );
}

export default async function ProfilePage() {
  const user = await getUser();
  const profile = await getUserProfile();

  const displayName = profile?.full_name?.trim() || null;
  const displayEmail = profile?.email || user?.email || "N/A";
  const initials = getInitials(displayName, displayEmail);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <PageHeader title="Profile" description="Your account and preferences." />

      <Card>
        <div className="flex items-center gap-4 border-b border-gray-100 pb-6 dark:border-gray-800">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xl font-semibold text-primary-700 dark:bg-primary-700/30 dark:text-primary-300">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-gray-900 dark:text-gray-100">
              {displayName || displayEmail}
            </p>
            <p className="text-sm capitalize text-gray-500 dark:text-gray-400">{profile?.role || "student"}</p>
          </div>
        </div>

        <dl className="divide-y divide-gray-100 dark:divide-gray-800">
          <Row label="Full name">
            {user ? (
              <ProfileNameField userId={user.id} fullName={displayName} />
            ) : (
              <span className="text-gray-900 dark:text-gray-100">{displayName ?? "N/A"}</span>
            )}
          </Row>
          <Row label="Email">
            <span className="break-all text-gray-900 dark:text-gray-100">{displayEmail}</span>
          </Row>
          <Row label="Password">
            <Link
              href="/account/password"
              className="inline-flex min-h-[40px] items-center rounded-md px-3 text-sm font-medium text-primary-600 hover:bg-primary-50 focus-ring dark:text-primary-400 dark:hover:bg-primary-500/10 sm:-ml-3"
            >
              Change password
            </Link>
          </Row>
          <Row label="Role" note="Only an administrator can change your role.">
            <span className="capitalize text-gray-900 dark:text-gray-100">{profile?.role || "student"}</span>
          </Row>
        </dl>
      </Card>

      <Card>
        <h2 className="heading-sm mb-1">Appearance</h2>
        <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">Choose how SchoolFix looks to you.</p>
        <AppearanceSetting />
      </Card>
    </div>
  );
}
