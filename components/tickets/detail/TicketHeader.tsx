import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import type { Ticket } from "@/lib/types/database";
import { TicketStatus } from "@/components/tickets/TicketStatus";
import { getCategoryMeta } from "@/lib/utils/category";
import { RelativeTime } from "./RelativeTime";
import { CopyIdButton } from "./CopyIdButton";

type TicketHeaderProps =
  | { ticket: Ticket; compact?: false; backHref: string; backLabel: string }
  | { ticket: Ticket; compact: true; backHref?: never; backLabel?: never };

export function TicketHeader({ ticket, compact, backHref, backLabel }: TicketHeaderProps) {
  const { label, icon: CategoryIcon } = getCategoryMeta(ticket.category);
  const Heading = compact ? "h2" : "h1";

  return (
    <header className="space-y-4">
      {!compact && (
        <Link
          href={backHref}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 focus-ring dark:text-gray-400 dark:hover:text-gray-100"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {backLabel}
        </Link>
      )}
      <div className="flex items-start gap-4">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
          aria-hidden="true"
        >
          <CategoryIcon className="h-6 w-6" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <Heading
              className={`font-bold text-gray-900 dark:text-gray-100 ${compact ? "text-xl" : "text-2xl"}`}
            >
              {label}
            </Heading>
            <TicketStatus status={ticket.status} step={ticket.progress_step} stepAt={ticket.progress_step_at} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-gray-600 dark:text-gray-400">
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="break-words">{ticket.location}</span>
            </span>
            <span className="inline-flex items-center font-mono">
              #{ticket.id.slice(0, 8)}
              <CopyIdButton id={ticket.id} />
            </span>
            <span>
              Opened <RelativeTime iso={ticket.created_at} />
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
