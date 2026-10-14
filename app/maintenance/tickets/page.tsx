import { getUser } from "@/lib/utils/auth";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { MaintenanceTicketsList } from "@/components/lists/MaintenanceTicketsList";
import { PageHeader } from "@/components/ui/PageHeader";

export default async function MaintenanceTicketsPage() {
  const user = await getUser();
  if (!user) {
    redirect("/login");
  }

  const supabase = createClient();
  const { data: tickets } = await supabase
    .from("tickets")
    .select("id, category, location, description, status, created_at, photo_url, reporter_id, assigned_to, progress_step, progress_step_at")
    // Unassigned pending tickets are a shared queue that any maintenance worker can claim.
    .or(`assigned_to.eq.${user.id},and(assigned_to.is.null,status.eq.pending)`)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance tickets"
        description="Open tickets anyone can pick up, plus the tickets you're working on."
      />
      <MaintenanceTicketsList tickets={tickets || []} />
    </div>
  );
}
