import type { ReactNode } from "react";
import { formatDistanceStrict } from "date-fns";
import type { AdminTicket } from "@/lib/types/database";
import { Card } from "@/components/ui/Card";
import { PersonChip } from "./PersonChip";
import { RelativeTime } from "./RelativeTime";

interface TicketFactsCardProps {
  ticket: AdminTicket;
  viewerId?: string;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {label}
      </dt>
      <dd className="text-sm text-gray-900 dark:text-gray-100">{children}</dd>
    </div>
  );
}

export function TicketFactsCard({ ticket, viewerId }: TicketFactsCardProps) {
  return (
    <Card>
      <h2 className="mb-4 text-base font-semibold text-gray-900 dark:text-gray-100">Details</h2>
      <dl className="space-y-4">
        <Fact label="Reporter">
          <PersonChip
            name={ticket.reporter?.full_name}
            email={ticket.reporter?.email}
            fallback="Reporter"
            isYou={!!viewerId && ticket.reporter_id === viewerId}
          />
        </Fact>
        <Fact label="Assigned to">
          {ticket.assigned_to ? (
            <PersonChip
              name={ticket.assignee?.full_name}
              email={ticket.assignee?.email}
              fallback="Maintenance staff"
              isYou={!!viewerId && ticket.assigned_to === viewerId}
            />
          ) : (
            <span className="text-gray-500 dark:text-gray-400">
              {ticket.status === "pending"
                ? "Open to all maintenance staff"
                : "Not assigned"}
            </span>
          )}
        </Fact>
        <Fact label="Opened">
          <RelativeTime iso={ticket.created_at} />
        </Fact>
        <Fact label="Last updated">
          <RelativeTime iso={ticket.updated_at} />
        </Fact>
        {ticket.completed_at && (
          <>
            <Fact label="Completed">
              <RelativeTime iso={ticket.completed_at} />
            </Fact>
            <Fact label="Time to resolve">
              {formatDistanceStrict(
                new Date(ticket.created_at),
                new Date(ticket.completed_at)
              )}
            </Fact>
          </>
        )}
      </dl>
    </Card>
  );
}
