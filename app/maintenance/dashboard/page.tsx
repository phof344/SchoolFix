import { redirect } from "next/navigation";
import { CheckCircle, ClipboardList, Clock, Inbox, Wrench } from "lucide-react";
import { getUser, getUserProfile } from "@/lib/utils/auth";
import { createClient } from "@/lib/supabase/server";
import { getFirstName } from "@/lib/utils/names";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { TicketCard } from "@/components/tickets/TicketCard";

export default async function MaintenanceDashboard() {
  const user = await getUser();
  if (!user) {
    redirect("/login");
  }

  const supabase = createClient();
  const [{ data: tickets }, profile] = await Promise.all([
    supabase
      .from("tickets")
      .select("id, category, location, description, status, created_at, completed_at, photo_url, reporter_id, assigned_to, progress_step, progress_step_at")
      // Unassigned pending tickets are a shared queue that any maintenance worker can claim.
      .or(`assigned_to.eq.${user.id},and(assigned_to.is.null,status.eq.pending)`)
      .order("created_at", { ascending: false }),
    getUserProfile(),
  ]);

  const all = tickets || [];
  // Oldest first: the ticket that has waited longest is the one to pick up next.
  const openTickets = all.filter((t) => t.assigned_to === null).reverse();
  const myTickets = all.filter((t) => t.assigned_to === user.id);
  const assignedToMe = myTickets.filter((t) => t.status === "assigned").length;
  const inProgress = myTickets.filter((t) => t.status === "in_progress").length;

  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const completedThisWeek = myTickets.filter(
    (t) => t.status === "completed" && t.completed_at && new Date(t.completed_at) >= weekStart
  ).length;

  const activeMine = myTickets.filter((t) => t.status === "assigned" || t.status === "in_progress");

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hi, ${getFirstName(profile?.full_name, user.email)}`}
        description={
          openTickets.length > 0
            ? `${openTickets.length} open ${openTickets.length === 1 ? "ticket is" : "tickets are"} waiting for someone to pick up.`
            : "The queue is clear. Nice work."
        }
        actions={
          <ButtonLink href="/maintenance/tickets?status=pending">
            <Inbox className="mr-2 h-4 w-4" aria-hidden="true" />
            Open queue
          </ButtonLink>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open queue" value={openTickets.length} icon={Clock} tone="warning" href="/maintenance/tickets?status=pending" />
        <StatCard label="Assigned to me" value={assignedToMe} icon={ClipboardList} href="/maintenance/tickets?status=assigned" />
        <StatCard label="In Progress" value={inProgress} icon={Wrench} tone="info" href="/maintenance/tickets?status=in_progress" />
        <StatCard label="Completed this week" value={completedThisWeek} icon={CheckCircle} tone="success" href="/maintenance/tickets?status=completed" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-1 flex items-center justify-between gap-2">
            <h2 className="heading-sm">Open tickets</h2>
            {openTickets.length > 5 && (
              <ButtonLink href="/maintenance/tickets?status=pending" variant="ghost" size="sm">
                View all {openTickets.length}
              </ButtonLink>
            )}
          </div>
          <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
            Oldest first. Open one and press Start work to take it.
          </p>
          {openTickets.length === 0 ? (
            <EmptyState icon={Inbox} title="Queue is empty" description="New tickets will show up here." />
          ) : (
            <div className="space-y-3">
              {openTickets.slice(0, 5).map((t) => (
                <TicketCard key={t.id} href={`/maintenance/tickets/${t.id}`} ticket={t} />
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="heading-sm mb-4">Your active work</h2>
          {activeMine.length === 0 ? (
            <EmptyState
              icon={Wrench}
              title="Nothing in progress"
              description="Pick up a ticket from the queue to get started."
            />
          ) : (
            <div className="space-y-3">
              {activeMine.slice(0, 5).map((t) => (
                <TicketCard key={t.id} href={`/maintenance/tickets/${t.id}`} ticket={t} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
