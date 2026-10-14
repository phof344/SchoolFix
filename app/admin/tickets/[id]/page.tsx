import { notFound, redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getTicketById, getTicketUpdates } from "@/lib/utils/tickets"
import { TicketDetailView } from "@/components/tickets/detail/TicketDetailView"

export default async function AdminTicketDetailsPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect("/login?redirectTo=/admin/tickets/" + params.id)
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()
  if (profile?.role !== "admin") {
    redirect("/dashboard")
  }
  const ticket = await getTicketById(params.id)
  if (!ticket) {
    notFound()
  }
  const updates = await getTicketUpdates(params.id)
  return (
    <TicketDetailView
      ticket={ticket}
      updates={updates}
      viewer={{ id: user.id, role: "admin" }}
      backHref="/admin/tickets"
      backLabel="All tickets"
    />
  )
}
