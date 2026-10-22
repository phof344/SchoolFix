import { getUser } from "@/lib/utils/auth";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { AnalyticsClient } from "@/components/admin/AnalyticsClient";

export default async function AdminAnalyticsPage() {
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

  const [ticketsResult, updatesResult, workersResult] = await Promise.all([
    supabase
      .from("tickets")
      .select("id, category, location, status, created_at, completed_at, assigned_to")
      .order("created_at", { ascending: false }),
    supabase
      .from("ticket_updates")
      .select("ticket_id, step, created_at")
      .not("step", "is", null)
      .order("created_at", { ascending: true }),
    supabase.from("profiles").select("id, full_name, email").order("full_name"),
  ]);

  return (
    <AnalyticsClient
      tickets={ticketsResult.data || []}
      updates={updatesResult.data || []}
      workers={workersResult.data || []}
    />
  );
}
