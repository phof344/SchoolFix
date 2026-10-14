import { TicketNotFound } from "@/components/tickets/detail/TicketNotFound";

export default function NotFound() {
  return <TicketNotFound backHref="/admin/tickets" backLabel="Back to all tickets" />;
}
