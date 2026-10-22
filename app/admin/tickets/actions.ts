"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { storagePathFromPublicUrl } from "@/lib/utils/storage";

export type DeleteTicketResult = { ok: true } | { ok: false; error: string };

/**
 * Deletes a ticket and its photo. The photo lives in the reporter's storage
 * folder, which the admin's own session cannot delete, so the secret-key client
 * is used for that one operation after the caller is verified as an admin.
 * The ticket row is removed before the photo so a failed delete never leaves a
 * ticket pointing at a photo that has already been erased. Photo cleanup is
 * best effort; an orphaned file is preferable to a broken ticket record.
 */
export async function deleteTicketWithPhoto(ticketId: string): Promise<DeleteTicketResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "You are not signed in." };

  const { data: me } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (me?.role !== "admin") {
    return { ok: false, error: "Only an administrator can delete tickets." };
  }

  const { data: ticket, error: fetchError } = await supabase
    .from("tickets")
    .select("photo_url")
    .eq("id", ticketId)
    .maybeSingle();
  if (fetchError) {
    return { ok: false, error: "Could not load the ticket. Please try again." };
  }

  const path = storagePathFromPublicUrl(ticket?.photo_url);

  const { error } = await supabase.from("tickets").delete().eq("id", ticketId);
  if (error) {
    return { ok: false, error: "Could not delete the ticket. Please try again." };
  }

  if (path) {
    let removed = false;
    try {
      const { error: adminRemoveError } = await createAdminClient()
        .storage.from("ticket-photos")
        .remove([path]);
      removed = !adminRemoveError;
    } catch {
      // Secret key missing; fall back to the admin's own session.
    }

    if (!removed) {
      try {
        await supabase.storage.from("ticket-photos").remove([path]);
      } catch {
        // Best effort only; the ticket is already deleted.
      }
    }
  }

  revalidatePath("/admin/tickets");
  revalidatePath("/admin/dashboard");
  revalidatePath("/board");
  return { ok: true };
}
