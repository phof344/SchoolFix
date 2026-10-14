export type StatusBadgeVariant =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info";

export function getStatusBadgeVariant(status: string): StatusBadgeVariant {
  switch (status) {
    case "pending":
      return "warning";
    case "assigned":
      return "default";
    case "in_progress":
      return "info";
    case "completed":
      return "success";
    case "cancelled":
      return "danger";
    default:
      return "default";
  }
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  assigned: "Assigned",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function getStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export const formatStatus = getStatusLabel;
