import type { Ticket } from "@/lib/types/database";
import { Card } from "@/components/ui/Card";

interface TicketDescriptionProps {
  ticket: Pick<Ticket, "description" | "notes">;
}

export function TicketDescription({ ticket }: TicketDescriptionProps) {
  return (
    <Card className="space-y-6">
      <section>
        <h2 className="mb-2 text-base font-semibold text-gray-900 dark:text-gray-100">
          Issue description
        </h2>
        {ticket.description ? (
          <p className="whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-300">
            {ticket.description}
          </p>
        ) : (
          <p className="text-sm italic text-gray-500 dark:text-gray-400">
            No description provided.
          </p>
        )}
      </section>
      {ticket.notes && (
        <section className="border-l-4 border-primary-500 pl-4">
          <h3 className="mb-1 text-sm font-semibold text-gray-900 dark:text-gray-100">
            Staff notes
          </h3>
          <p className="whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-300">
            {ticket.notes}
          </p>
        </section>
      )}
    </Card>
  );
}
