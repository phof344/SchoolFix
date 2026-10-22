export type UserRole = "student" | "teacher" | "staff" | "maintenance" | "admin";

export type TicketStatus =
  | "pending"
  | "assigned"
  | "in_progress"
  | "completed"
  | "cancelled";

/** Progress steps a maintenance worker posts while a ticket is in_progress. */
export type ProgressStep = "inspected" | "parts_ordered" | "on_hold" | "scheduled";

export type TicketCategory =
  | "electrical"
  | "plumbing"
  | "furniture"
  | "ac"
  | "it_equipment"
  | "other";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Ticket {
  id: string;
  reporter_id: string;
  category: TicketCategory;
  location: string;
  description: string;
  photo_url: string | null;
  status: TicketStatus;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  /** Current step while in_progress; null otherwise. */
  progress_step: ProgressStep | null;
  /** Expected parts arrival or scheduled repair time for the current step. */
  progress_step_at: string | null;
  notes: string | null;
  /** Admins can hide a ticket from the shared status board. */
  board_hidden: boolean;
}

export interface AdminTicket extends Ticket {
  reporter?: { full_name?: string | null; email?: string | null } | null;
  assignee?: { full_name?: string | null; email?: string | null } | null;
}

export interface TicketUpdate {
  id: string;
  ticket_id: string;
  user_id: string;
  old_status: TicketStatus;
  new_status: TicketStatus;
  note: string | null;
  /** Set on progress-step rows; null for status changes and comments. */
  step: ProgressStep | null;
  step_at: string | null;
  created_at: string;
}

export interface TicketUpdateWithUser extends TicketUpdate {
  user?: { full_name?: string | null; email?: string | null } | null;
}

export type NotificationKind = "new_ticket" | "assigned" | "status" | "step" | "comment";

export interface AppNotification {
  id: string;
  user_id: string;
  ticket_id: string | null;
  kind: NotificationKind;
  message: string;
  read_at: string | null;
  created_at: string;
}

export interface BoardTicket {
  ticket_id: string;
  category: TicketCategory;
  location: string;
  status: TicketStatus;
  progress_step: ProgressStep | null;
  created_at: string;
  me_too_count: number;
  me_too: boolean;
}
