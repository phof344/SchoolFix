import Link from "next/link";
import { signOut, getUserProfile } from "@/lib/utils/auth";
import type { User } from "@supabase/supabase-js";
import { BrandMark } from "@/components/ui/BrandMark";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import type { UserRole } from "@/lib/types/database";
import { UserMenu } from "./UserMenu";

interface NavbarProps {
  user: User;
}

export async function Navbar({ user }: NavbarProps) {
  const profile = await getUserProfile();

  const displayName = profile?.full_name?.trim() || user.email || "User";
  const role: UserRole = profile?.role || "student";
  const initials = displayName.includes("@")
    ? displayName.split("@")[0].slice(0, 2).toUpperCase()
    : displayName
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

  return (
    <nav className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-gray-200 bg-white/80 px-4 backdrop-blur dark:border-gray-800 dark:bg-gray-900/80 sm:px-6">
      <div className="flex items-center">
        {/* The sidebar carries the brand from md up. */}
        <Link href="/" className="rounded-md focus-ring md:hidden">
          <BrandMark />
        </Link>
      </div>
      <div className="flex items-center gap-1">
        <NotificationBell role={role} />
        <UserMenu name={displayName} role={role} initials={initials} signOutAction={signOut} />
      </div>
    </nav>
  );
}
