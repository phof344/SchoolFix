import Link from "next/link";
import Image from "next/image";
import { ChevronRight, MapPin } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { RelativeTime } from "@/components/tickets/detail/RelativeTime";
import { getCategoryMeta } from "@/lib/utils/category";
import { ProgressStepLabel } from "@/components/tickets/ProgressStepLabel";

interface TicketCardProps {
  ticket: {
    id: string;
    category: string;
    location: string;
    description: string;
    status: string;
    created_at: string;
    photo_url: string | null;
    progress_step?: string | null;
    progress_step_at?: string | null;
  };
  href?: string;
}

export function TicketCard({ ticket, href }: TicketCardProps) {
  const { label, icon: CategoryIcon } = getCategoryMeta(ticket.category);

  return (
    <Link
      href={href || `/tickets/${ticket.id}`}
      className="group flex gap-4 rounded-lg bg-surface-light p-4 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg focus-ring dark:bg-surface-dark dark:hover:bg-surface-dark-muted"
    >
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg sm:h-20 sm:w-20">
        {ticket.photo_url ? (
          <Image
            src={ticket.photo_url}
            alt={`Photo for ${label} ticket`}
            fill
            sizes="80px"
            className="object-cover"
          />
        ) : (
          <span
            className="flex h-full w-full items-center justify-center bg-primary-100 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
            aria-hidden="true"
          >
            <CategoryIcon className="h-7 w-7" />
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate font-semibold text-gray-900 dark:text-gray-100">{label}</h3>
          <StatusBadge status={ticket.status} className="shrink-0" />
        </div>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{ticket.location}</span>
        </p>
        <ProgressStepLabel
          status={ticket.status}
          step={ticket.progress_step}
          stepAt={ticket.progress_step_at}
          className="mt-1 max-w-full"
        />
        <p className="mt-1 line-clamp-1 text-sm text-gray-500 dark:text-gray-400">
          {ticket.description}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
          <RelativeTime iso={ticket.created_at} />
          <span className="inline-flex items-center gap-0.5 font-medium text-primary-600 dark:text-primary-400">
            View
            <ChevronRight
              className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
