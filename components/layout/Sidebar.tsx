"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@/lib/types/database";
import { BrandMark } from "@/components/ui/BrandMark";
import { getNavSections, isNavItemActive } from "./navItems";

interface SidebarProps {
  userRole: UserRole;
  currentPath: string;
}

export function Sidebar({ userRole, currentPath }: SidebarProps) {
  const pathname = usePathname();
  const activePath = pathname ?? currentPath;
  const sections = getNavSections(userRole);

  return (
    <aside className="hidden w-64 flex-col border-r border-gray-200 bg-white/80 backdrop-blur dark:border-gray-800 dark:bg-gray-900/80 md:flex">
      <div className="flex h-16 items-center border-b border-gray-200 px-4 dark:border-gray-800">
        <Link href="/" className="rounded-md focus-ring">
          <BrandMark />
        </Link>
      </div>
      <nav aria-label="Main" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              {section.label}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const isActive = isNavItemActive(item.href, activePath);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={`relative flex min-h-[44px] items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition focus-ring active:scale-[0.98] ${
                        isActive
                          ? "bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-400"
                          : "text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-800"
                      }`}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-primary-600 dark:bg-primary-400" />
                      )}
                      <item.icon className="h-5 w-5" aria-hidden="true" />
                      <span>{item.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
