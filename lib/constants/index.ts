import type { TicketCategory, TicketStatus, UserRole } from "@/lib/types/database";

export const TICKET_CATEGORIES = [
  { value: "electrical", label: "Electrical" },
  { value: "plumbing", label: "Plumbing" },
  { value: "furniture", label: "Furniture" },
  { value: "ac", label: "Air Conditioning" },
  { value: "it_equipment", label: "IT Equipment" },
  { value: "other", label: "Other" },
] as const satisfies ReadonlyArray<{ value: TicketCategory; label: string }>;

export const TICKET_STATUSES = [
  {
    value: "pending",
    label: "Pending",
    variant: "warning",
    color: "bg-yellow-100 text-yellow-800",
  },
  {
    value: "assigned",
    label: "Assigned",
    variant: "default",
    color: "bg-gray-100 text-gray-800",
  },
  {
    value: "in_progress",
    label: "In Progress",
    variant: "info",
    color: "bg-blue-100 text-blue-800",
  },
  {
    value: "completed",
    label: "Completed",
    variant: "success",
    color: "bg-green-100 text-green-800",
  },
  {
    value: "cancelled",
    label: "Cancelled",
    variant: "danger",
    color: "bg-red-100 text-red-800",
  },
] as const satisfies ReadonlyArray<{
  value: TicketStatus;
  label: string;
  variant: "default" | "success" | "warning" | "danger" | "info";
  color: string;
}>;

export const USER_ROLES = [
  { value: "student", label: "Student" },
  { value: "teacher", label: "Teacher" },
  { value: "staff", label: "Staff" },
  { value: "maintenance", label: "Maintenance" },
  { value: "admin", label: "Admin" },
] as const satisfies ReadonlyArray<{ value: UserRole; label: string }>;

// Where each role belongs after signing in. Phase 7 redirects here, Phase 8's
// middleware needs the same table, and Phase 30 reassigns roles into it.
// `satisfies Record<UserRole, string>` keeps it exhaustive: adding a role to the
// UserRole union without giving it a home is a compile error.
export const ROLE_HOME_ROUTES = {
  student: "/dashboard",
  teacher: "/dashboard",
  staff: "/dashboard",
  maintenance: "/maintenance/dashboard",
  admin: "/admin/dashboard",
} as const satisfies Record<UserRole, string>;
