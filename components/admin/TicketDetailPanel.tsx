"use client";

import type { AdminTicket } from "@/lib/types/database";
import { TicketHeader } from "@/components/tickets/detail/TicketHeader";
import { TicketStatusStepper } from "@/components/tickets/detail/TicketStatusStepper";
import { TicketPhoto } from "@/components/tickets/detail/TicketPhoto";
import { TicketDescription } from "@/components/tickets/detail/TicketDescription";
import { TicketFactsCard } from "@/components/tickets/detail/TicketFactsCard";

interface TicketDetailPanelProps {
  ticket: AdminTicket;
}

export function TicketDetailPanel({ ticket }: TicketDetailPanelProps) {
  return (
    <div className="space-y-6">
      <TicketHeader ticket={ticket} compact />
      <TicketStatusStepper
        status={ticket.status}
        compact
        progressStep={ticket.progress_step}
        progressStepAt={ticket.progress_step_at}
      />
      <TicketPhoto photoUrl={ticket.photo_url} sizes="(max-width: 640px) 100vw, 512px" />
      <TicketDescription ticket={ticket} />
      <TicketFactsCard ticket={ticket} />
    </div>
  );
}
