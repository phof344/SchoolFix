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

  const { data: tickets } = await supabase
    .from("tickets")
    .select("id, category, location, status, created_at, completed_at")
    .order("created_at", { ascending: false });

  return <AnalyticsClient tickets={tickets || []} />;
}
