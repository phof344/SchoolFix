import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getUser, getUserProfile, signOut } from "@/lib/utils/auth";
import { ROLE_HOME_ROUTES } from "@/lib/constants";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { ChangePasswordForm } from "@/components/profile/ChangePasswordForm";

export const metadata: Metadata = { title: "Change password" };

export default async function ChangePasswordPage() {
  const user = await getUser();
  if (!user) {
    redirect("/login?redirectTo=/account/password");
  }
  const profile = await getUserProfile();
  const home = ROLE_HOME_ROUTES[profile?.role ?? "student"];
  // Set when an admin created the account with a temporary password (middleware.ts enforces it).
  const firstSignIn = user.user_metadata?.must_change_password === true;

  return (
    <AuthLayout
      title={firstSignIn ? "Choose your password" : "Change password"}
      description={
        firstSignIn
          ? "Your account was created with a temporary password. Pick your own to continue."
          : "Pick a new password for your account."
      }
      footer={
        firstSignIn ? (
          <form action={signOut}>
            <button type="submit" className="font-medium text-primary-600 hover:text-primary-700 focus-ring dark:text-primary-400">
              Sign out instead
            </button>
          </form>
        ) : (
          <Link href="/profile" className="font-medium text-primary-600 hover:text-primary-700 focus-ring dark:text-primary-400">
            Back to profile
          </Link>
        )
      }
    >
      <ChangePasswordForm redirectTo={firstSignIn ? home : "/profile"} />
    </AuthLayout>
  );
}
