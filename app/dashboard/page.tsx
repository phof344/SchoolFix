import { redirect } from "next/navigation";
import { Plus, Clock, Wrench, CheckCircle, FileText } from "lucide-react";
import { getUser, getUserProfile } from "@/lib/utils/auth";
import { getTicketsByUser } from "@/lib/utils/tickets";
import { getFirstName } from "@/lib/utils/names";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { TicketCard } from "@/components/tickets/TicketCard";

export default async function DashboardPage() {
  const user = await getUser();
  if (!user) {
    redirect("/login?redirectTo=/dashboard");
  }

  const [tickets, profile] = await Promise.all([getTicketsByUser(user.id), getUserProfile()]);

  const total = tickets.length;
  const pending = tickets.filter((t) => t.status === "pending").length;
  const inProgress = tickets.filter((t) => t.status === "in_progress").length;
  const completed = tickets.filter((t) => t.status === "completed").length;
  const recent = tickets.slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hi, ${getFirstName(profile?.full_name, user.email)}`}
        description="Here's what's happening with your tickets."
        actions={
          <ButtonLink href="/tickets/submit">
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Submit a ticket
          </ButtonLink>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total tickets" value={total} icon={FileText} href="/tickets/my" />
        <StatCard label="Pending" value={pending} icon={Clock} tone="warning" href="/tickets/my?status=pending" />
        <StatCard label="In Progress" value={inProgress} icon={Wrench} tone="info" href="/tickets/my?status=in_progress" />
        <StatCard label="Completed" value={completed} icon={CheckCircle} tone="success" href="/tickets/my?status=completed" />
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="heading-sm">Recent tickets</h2>
          {total > 0 && (
            <ButtonLink href="/tickets/my" variant="ghost" size="sm">
              View all
            </ButtonLink>
          )}
        </div>
        {recent.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No tickets yet"
            description="Report a broken light, a leak or anything else that needs fixing."
            action={{ label: "Submit your first ticket", href: "/tickets/submit" }}
          />
        ) : (
          <div className="space-y-3">
            {recent.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
