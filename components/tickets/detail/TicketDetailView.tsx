import type { AdminTicket, TicketUpdateWithUser, UserRole } from "@/lib/types/database";
import { Card } from "@/components/ui/Card";
import { TicketTimeline } from "@/components/tickets/TicketTimeline";
import { TicketHeader } from "./TicketHeader";
import { TicketStatusStepper } from "./TicketStatusStepper";
import { TicketPhoto } from "./TicketPhoto";
import { TicketDescription } from "./TicketDescription";
import { TicketFactsCard } from "./TicketFactsCard";
import { TicketActionBar } from "./TicketActionBar";
import { CommentComposer } from "./CommentComposer";

interface TicketDetailViewProps {
  ticket: AdminTicket;
  updates: TicketUpdateWithUser[];
  viewer: { id: string; role: UserRole };
  backHref: string;
  backLabel: string;
}

export function TicketDetailView({
  ticket,
  updates,
  viewer,
  backHref,
  backLabel,
}: TicketDetailViewProps) {
  const canComment =
    ticket.reporter_id === viewer.id ||
    ticket.assigned_to === viewer.id ||
    viewer.role === "admin" ||
    viewer.role === "maintenance";

  return (
    <div className="space-y-6">
      <TicketHeader ticket={ticket} backHref={backHref} backLabel={backLabel} />
      <Card className="!p-4 sm:!p-6">
        <TicketStatusStepper
          status={ticket.status}
          progressStep={ticket.progress_step}
          progressStepAt={ticket.progress_step_at}
        />
      </Card>
      {/* Under lg the column wrappers become `contents`, so `order-*` interleaves the facts card
          between the description and the activity. */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-3 lg:items-start">
        <div className="contents lg:col-span-2 lg:block lg:space-y-6">
          {ticket.photo_url && (
            <div className="order-1 lg:order-none">
              <TicketPhoto photoUrl={ticket.photo_url} />
            </div>
          )}
          <div className="order-2 lg:order-none">
            <TicketDescription ticket={ticket} />
          </div>
          <Card className="order-4 lg:order-none">
            <h2 className="mb-4 text-base font-semibold text-gray-900 dark:text-gray-100">
              Activity
            </h2>
            <div className="space-y-6">
              <TicketTimeline updates={updates} createdAt={ticket.created_at} />
              {canComment && (
                <CommentComposer ticketId={ticket.id} userId={viewer.id} status={ticket.status} />
              )}
            </div>
          </Card>
        </div>
        <div className="contents lg:block lg:space-y-6">
          <TicketActionBar
            ticket={ticket}
            viewer={viewer}
            variant="card"
            className="hidden lg:block"
          />
          <div className="order-3 lg:order-none">
            <TicketFactsCard ticket={ticket} viewerId={viewer.id} />
          </div>
        </div>
      </div>
      <TicketActionBar ticket={ticket} viewer={viewer} variant="sticky" className="lg:hidden" />
    </div>
  );
}
