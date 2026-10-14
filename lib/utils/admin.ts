/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient as createServerClient } from "@/lib/supabase/server";
import { convertTicketsToCSV, downloadCSV } from "./csv";

export async function getAllTickets(filters?: Record<string, any>) {
  const supabase = createServerClient();
  let query = supabase
    .from("tickets")
    .select(
      "*, reporter:profiles!tickets_reporter_id_fkey(full_name,email), assignee:profiles!tickets_assigned_to_fkey(full_name,email)"
    )
    .order("created_at", { ascending: false });

  if (filters?.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters?.category && filters.category !== "all") {
    query = query.eq("category", filters.category);
  }
  if (filters?.limit) {
    query = query.limit(filters.limit);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function getAllUsers() {
  const supabase = createServerClient();
  const { data: users, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;

  const { data: tickets } = await supabase.from("tickets").select("reporter_id");
  return (users || []).map((u: any) => ({
    ...u,
    ticketsSubmitted: tickets?.filter((t: any) => t.reporter_id === u.id).length || 0,
  }));
}

export async function updateUserRole(userId: string, newRole: string) {
  const supabase = createServerClient();
  const { error } = await supabase.from("profiles").update({ role: newRole }).eq("id", userId);
  if (error) throw error;
}

export async function assignTicket(ticketId: string, userId: string, note?: string) {
  const supabase = createServerClient();
  const { data: ticket } = await supabase.from("tickets").select("status").eq("id", ticketId).single();
  const newStatus = ticket?.status === "pending" ? "assigned" : ticket?.status;
  await supabase.from("tickets").update({ assigned_to: userId, status: newStatus }).eq("id", ticketId);
  await supabase.from("ticket_updates").insert({
    ticket_id: ticketId,
    user_id: userId,
    old_status: ticket?.status,
    new_status: newStatus || "assigned",
    note: note || "Ticket assigned",
  });
}

export async function deleteTicket(ticketId: string) {
  const supabase = createServerClient();
  const { error } = await supabase.from("tickets").delete().eq("id", ticketId);
  if (error) throw error;
}

export async function getAdminStats() {
  const supabase = createServerClient();
  const { data: tickets } = await supabase.from("tickets").select("*");
  const { data: users } = await supabase.from("profiles").select("id");
  const all = tickets || [];
  return {
    totalTickets: all.length,
    pending: all.filter((t: any) => t.status === "pending").length,
    inProgress: all.filter((t: any) => t.status === "in_progress").length,
    completed: all.filter((t: any) => t.status === "completed").length,
    cancelled: all.filter((t: any) => t.status === "cancelled").length,
    totalUsers: users?.length || 0,
  };
}

export async function getAnalyticsData(dateRange: string = "30") {
  const supabase = createServerClient();
  const { data: tickets } = await supabase
    .from("tickets")
    .select("id, category, location, status, created_at, completed_at");
  return { tickets: tickets || [], dateRange };
}

export function exportTicketsToCSV(tickets: any[], filename: string = "tickets.csv") {
  const csv = convertTicketsToCSV(tickets);
  downloadCSV(csv, filename);
}







