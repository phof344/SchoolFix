import { TicketNotFound } from "@/components/tickets/detail/TicketNotFound";

export default function NotFound() {
  return <TicketNotFound backHref="/maintenance/tickets" backLabel="Back to maintenance tickets" />;
}
