import { notFound, redirect } from "next/navigation";
import { getUser, getUserProfile } from "@/lib/utils/auth";
import { getTicketById, getTicketUpdates } from "@/lib/utils/tickets";
import { TicketDetailView } from "@/components/tickets/detail/TicketDetailView";

export default async function TicketDetailsPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getUser();
  if (!user) {
    redirect(`/login?redirectTo=/tickets/${params.id}`);
  }

  const profile = await getUserProfile();
  if (!profile) {
    redirect("/login");
  }

  const ticket = await getTicketById(params.id);
  if (!ticket) {
    notFound();
  }

  const isOwner = ticket.reporter_id === user.id;
  const isAssigned = ticket.assigned_to === user.id;
  const isStaff = profile.role === "maintenance" || profile.role === "admin";
  if (!isOwner && !isAssigned && !isStaff) {
    redirect("/dashboard");
  }

  const updates = await getTicketUpdates(params.id);

  return (
    <TicketDetailView
      ticket={ticket}
      updates={updates}
      viewer={{ id: user.id, role: profile.role }}
      backHref="/tickets/my"
      backLabel="My tickets"
    />
  );
}
