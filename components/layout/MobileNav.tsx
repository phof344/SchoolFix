"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { User } from "lucide-react";
import type { UserRole } from "@/lib/types/database";
import { getNavSections, isNavItemActive, type NavItem } from "./navItems";

interface MobileNavProps {
  userRole: UserRole;
  currentPath: string;
}

const profileItem: NavItem = { name: "Profile", href: "/profile", icon: User };

export function MobileNav({ userRole, currentPath }: MobileNavProps) {
  const pathname = usePathname();
  const activePath = pathname ?? currentPath;
  const items = [
    ...getNavSections(userRole)
      .flatMap((section) => section.items)
      .filter((item) => item.mobile),
    profileItem,
  ];

  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-gray-200 bg-white/80 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-gray-800 dark:bg-gray-900/80 md:hidden"
    >
      <ul className="flex h-16 items-center justify-around">
        {items.map((item) => {
          const isActive = isNavItemActive(item.href, activePath);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-[44px] min-w-[64px] flex-col items-center gap-1 rounded-lg px-3 py-1 text-xs transition focus-ring active:scale-[0.98] ${
                  isActive
                    ? "bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400"
                    : "text-gray-500 dark:text-gray-400"
                }`}
              >
                <item.icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.mobileName ?? item.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
