import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle,
  ChevronRight,
  Clock,
  FileText,
  PartyPopper,
  Users,
  Wrench,
  XCircle,
  PauseCircle,
} from "lucide-react";
import { getUser, getUserProfile } from "@/lib/utils/auth";
import { getAllTickets } from "@/lib/utils/admin";
import { createClient } from "@/lib/supabase/server";
import { getCategoryLabel } from "@/lib/utils/category";
import { countOnHold, needsAttention } from "@/lib/utils/attention";
import type { AdminTicket } from "@/lib/types/database";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { TicketStatus } from "@/components/tickets/TicketStatus";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmptyState } from "@/components/ui/EmptyState";
import { TicketThumbnail } from "@/components/tickets/TicketThumbnail";
import { RelativeTime } from "@/components/tickets/detail/RelativeTime";

function TicketRow({ ticket, children }: { ticket: AdminTicket; children: React.ReactNode }) {
  return (
    <Link
      href={`/admin/tickets/${ticket.id}`}
      className="group flex items-center gap-3 rounded-lg border border-gray-200 p-3 transition hover:border-primary-300 hover:bg-primary-50/50 focus-ring dark:border-gray-700 dark:hover:border-primary-500/40 dark:hover:bg-gray-800/60"
    >
      <TicketThumbnail photoUrl={ticket.photo_url} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
          {getCategoryLabel(ticket.category)} · {ticket.location}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-gray-500 dark:text-gray-400">
          {children}
        </div>
      </div>
      <ChevronRight
        className="h-4 w-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}

export default async function AdminDashboardPage() {
  const user = await getUser();
  if (!user) {
    redirect("/login?redirectTo=/admin/dashboard");
  }
  const profile = await getUserProfile();
  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const supabase = createClient();
  const [tickets, { count: totalUsers }] = await Promise.all([
    getAllTickets() as Promise<AdminTicket[]>,
    supabase.from("profiles").select("id", { count: "exact", head: true }),
  ]);

  const count = (status: string) => tickets.filter((t) => t.status === status).length;
  const attention = needsAttention(tickets, Date.now());
  const recent = tickets.slice(0, 6);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin dashboard"
        description={
          attention.length > 0
            ? `${attention.length} ${attention.length === 1 ? "ticket needs" : "tickets need"} attention.`
            : "Everything is moving. No stuck tickets."
        }
        actions={<ButtonLink href="/admin/tickets">All tickets</ButtonLink>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total tickets" value={tickets.length} icon={FileText} href="/admin/tickets" />
        <StatCard label="Pending" value={count("pending")} icon={Clock} tone="warning" href="/admin/tickets?status=pending" />
        <StatCard label="In Progress" value={count("in_progress")} icon={Wrench} tone="info" href="/admin/tickets?status=in_progress" />
        <StatCard label="Completed" value={count("completed")} icon={CheckCircle} tone="success" href="/admin/tickets?status=completed" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning-600 dark:text-warning-400" aria-hidden="true" />
            <h2 className="heading-sm">Needs attention</h2>
          </div>
          {attention.length === 0 ? (
            <EmptyState
              icon={PartyPopper}
              title="Nothing is stuck"
              description="Unclaimed or stalled tickets, overdue parts and missed repair times show up here. Tickets on hold are counted separately."
            />
          ) : (
            <div className="space-y-2">
              {attention.slice(0, 6).map(({ ticket, reason, since }) => (
                <TicketRow key={ticket.id} ticket={ticket}>
                  <span className="font-medium text-warning-700 dark:text-warning-400">{reason}</span>
                  <span aria-hidden="true">·</span>
                  <RelativeTime iso={since} />
                </TicketRow>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <StatCard
            label="On hold"
            value={countOnHold(tickets)}
            icon={PauseCircle}
            tone="warning"
            href="/admin/tickets?status=in_progress&step=on_hold"
          />
          <StatCard label="Users" value={totalUsers ?? 0} icon={Users} href="/admin/users" />
          <StatCard label="Cancelled" value={count("cancelled")} icon={XCircle} tone="danger" href="/admin/tickets?status=cancelled" />
        </div>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="heading-sm">Recent tickets</h2>
          <ButtonLink href="/admin/tickets" variant="ghost" size="sm">
            View all
          </ButtonLink>
        </div>
        {recent.length === 0 ? (
          <EmptyState icon={FileText} title="No tickets yet" />
        ) : (
          <div className="grid gap-2 md:grid-cols-2">
            {recent.map((ticket) => (
              <TicketRow key={ticket.id} ticket={ticket}>
                <TicketStatus status={ticket.status} step={ticket.progress_step} stepAt={ticket.progress_step_at} />
                <span className="truncate">
                  {ticket.reporter?.full_name || ticket.reporter?.email || "Unknown reporter"}
                </span>
                <span aria-hidden="true">·</span>
                <RelativeTime iso={ticket.created_at} />
              </TicketRow>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
