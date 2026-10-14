import { getUser, getUserProfile } from "@/lib/utils/auth";
import { getTicketById, getTicketUpdates } from "@/lib/utils/tickets";
import { notFound, redirect } from "next/navigation";
import { TicketDetailView } from "@/components/tickets/detail/TicketDetailView";

export default async function MaintenanceTicketDetailsPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getUser();
  if (!user) {
    redirect(`/login?redirectTo=/maintenance/tickets/${params.id}`);
  }

  const profile = await getUserProfile();
  if (
    !profile ||
    (profile.role !== "maintenance" && profile.role !== "admin")
  ) {
    redirect("/dashboard");
  }

  const ticket = await getTicketById(params.id);
  if (!ticket) {
    notFound();
  }

  const isAssigned = ticket.assigned_to === user.id;
  const isOpen = ticket.assigned_to === null && ticket.status === "pending";
  const isAdmin = profile.role === "admin";
  if (profile.role === "maintenance" && !isAssigned && !isOpen && !isAdmin) {
    redirect("/maintenance/tickets");
  }

  const updates = await getTicketUpdates(params.id);

  return (
    <TicketDetailView
      ticket={ticket}
      updates={updates}
      viewer={{ id: user.id, role: profile.role }}
      backHref="/maintenance/tickets"
      backLabel="Maintenance tickets"
    />
  );
}
