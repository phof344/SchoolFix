import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

interface TicketNotFoundProps {
  backHref: string;
  backLabel: string;
}

export function TicketNotFound({ backHref, backLabel }: TicketNotFoundProps) {
  return (
    <div className="flex flex-col items-center">
      <EmptyState
        icon={SearchX}
        title="Ticket not found"
        description="It may have been deleted, or the link is wrong."
      />
      <Link
        href={backHref}
        className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-primary-700 focus-ring"
      >
        {backLabel}
      </Link>
    </div>
  );
}
