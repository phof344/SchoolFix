import { getUser } from "@/lib/utils/auth";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { UserManagementList } from "@/components/lists/UserManagementList";
import { AddMaintenanceAccount } from "@/components/admin/AddMaintenanceAccount";
import { PageHeader } from "@/components/ui/PageHeader";

export default async function AdminUsersPage() {
  const user = await getUser();
  if (!user) {
    redirect("/login");
  }

  const supabase = createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const { data: users } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at")
    .order("created_at", { ascending: false });

  const { data: tickets } = await supabase.from("tickets").select("reporter_id");

  const userTicketCounts =
    users?.map((u) => ({
      ...u,
      ticketsSubmitted: tickets?.filter((t) => t.reporter_id === u.id).length || 0,
    })) || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Everyone with a SchoolFix account, and their roles. Maintenance accounts can only be created here."
        actions={<AddMaintenanceAccount />}
      />
      <UserManagementList users={userTicketCounts} currentUserId={user.id} />
    </div>
  );
}
