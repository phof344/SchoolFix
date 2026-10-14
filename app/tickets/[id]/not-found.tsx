import { TicketNotFound } from "@/components/tickets/detail/TicketNotFound";

export default function NotFound() {
  return <TicketNotFound backHref="/tickets/my" backLabel="Back to my tickets" />;
}
