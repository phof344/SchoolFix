import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createBrowserClient } from "@/lib/supabase/client";
import type { AdminTicket, TicketUpdateWithUser } from "@/lib/types/database";

export type Ticket = {
  id: string;
  reporter_id: string;
  assigned_to: string | null;
  category: string;
  location: string;
  description: string;
  photo_url: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

export async function getTicketsByUser(userId: string) {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("tickets")
    .select("*")
    .eq("reporter_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }
  return data as Ticket[];
}

const TICKET_DETAIL_SELECT =
  "*, reporter:profiles!tickets_reporter_id_fkey(full_name,email), assignee:profiles!tickets_assigned_to_fkey(full_name,email)";

export async function getTicketById(ticketId: string) {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("tickets")
    .select(TICKET_DETAIL_SELECT)
    .eq("id", ticketId)
    .maybeSingle();

  if (error) {
    throw error;
  }
  return data as AdminTicket | null;
}

export async function getTicketUpdates(ticketId: string) {
  const supabase = createServerClient();
  const { data, error } = await supabase
    .from("ticket_updates")
    .select("*, user:profiles(full_name, email)")
    .eq("ticket_id", ticketId)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }
  return (data ?? []) as TicketUpdateWithUser[];
}

export async function createTicket(data: {
  reporter_id: string;
  category: string;
  location: string;
  description: string;
  photo_url?: string | null;
}) {
  const supabase = createServerClient();
  const { data: ticket, error } = await supabase
    .from("tickets")
    .insert({
      reporter_id: data.reporter_id,
      category: data.category,
      location: data.location,
      description: data.description,
      photo_url: data.photo_url || null,
      status: "pending",
    })
    .select("*")
    .single();

  if (error || !ticket) {
    throw error || new Error("Failed to create ticket");
  }

  await supabase.from("ticket_updates").insert({
    ticket_id: ticket.id,
    user_id: data.reporter_id,
    old_status: null,
    new_status: "pending",
    note: "Ticket created",
  });

  return ticket as Ticket;
}

export async function cancelTicket(ticketId: string, userId: string) {
  const supabase = createServerClient();
  const { data: ticket, error: fetchError } = await supabase
    .from("tickets")
    .select("status")
    .eq("id", ticketId)
    .single();

  if (fetchError || !ticket) {
    throw fetchError || new Error("Ticket not found");
  }

  const { error: updateError } = await supabase
    .from("tickets")
    .update({ status: "cancelled" })
    .eq("id", ticketId);

  if (updateError) {
    throw updateError;
  }

  await supabase.from("ticket_updates").insert({
    ticket_id: ticketId,
    user_id: userId,
    old_status: ticket.status,
    new_status: "cancelled",
    note: "Ticket cancelled",
  });
}

export async function uploadPhoto(file: File, userId: string) {
  const supabase = createBrowserClient();
  const timestamp = Date.now();
  const extension = file.name.split(".").pop();
  const fileName = `${timestamp}.${extension}`;
  const filePath = `${userId}/${fileName}`;

  const { error } = await supabase.storage
    .from("ticket-photos")
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw error;
  }

  const { data: publicUrlData } = supabase.storage
    .from("ticket-photos")
    .getPublicUrl(filePath);

  if (!publicUrlData?.publicUrl) {
    throw new Error("Failed to get public URL");
  }

  return publicUrlData.publicUrl;
}
