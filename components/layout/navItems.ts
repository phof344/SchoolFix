import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  LayoutGrid,
  List,
  PlusCircle,
  Ticket,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { UserRole } from "@/lib/types/database";

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  /** Shown in the bottom bar on phones (Profile is always added last). */
  mobile?: boolean;
  /** Shorter label for the bottom bar. */
  mobileName?: string;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

const myTickets: NavItem = { name: "My tickets", href: "/tickets/my", icon: Ticket };
const submit: NavItem = { name: "Submit ticket", href: "/tickets/submit", icon: PlusCircle };
const board: NavItem = { name: "Status board", href: "/board", icon: LayoutGrid };

export function getNavSections(role: UserRole): NavSection[] {
  switch (role) {
    case "maintenance":
      return [
        {
          label: "Work",
          items: [
            { name: "Dashboard", href: "/maintenance/dashboard", icon: LayoutDashboard, mobile: true },
            {
              name: "Maintenance tickets",
              href: "/maintenance/tickets",
              icon: ClipboardList,
              mobile: true,
              mobileName: "Queue",
            },
            board,
          ],
        },
        {
          label: "Personal",
          items: [myTickets, { ...submit, mobile: true, mobileName: "Submit" }],
        },
      ];
    case "admin":
      return [
        {
          label: "Overview",
          items: [
            { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard, mobile: true },
            { name: "Analytics", href: "/admin/analytics", icon: BarChart3 },
            board,
          ],
        },
        {
          label: "Manage",
          items: [
            { name: "All tickets", href: "/admin/tickets", icon: List, mobile: true, mobileName: "Tickets" },
            { name: "Users", href: "/admin/users", icon: Users, mobile: true },
          ],
        },
        { label: "Personal", items: [myTickets, submit] },
      ];
    default:
      return [
        {
          label: "Main",
          items: [
            { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, mobile: true },
            { ...myTickets, mobile: true, mobileName: "Tickets" },
            { ...submit, mobile: true, mobileName: "Submit" },
            board,
          ],
        },
      ];
  }
}

export function isNavItemActive(href: string, path: string): boolean {
  return path === href || path.startsWith(`${href}/`);
}
