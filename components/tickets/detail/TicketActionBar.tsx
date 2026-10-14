"use client";

import type { ReactNode } from "react";
import { Link2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import type { AdminTicket, UserRole } from "@/lib/types/database";
import { Button } from "@/components/ui/Button";
import { AdminTicketActions } from "@/components/admin/AdminTicketActions";
import { MaintenanceActions } from "@/components/maintenance/MaintenanceActions";
import { CancelTicketButton } from "@/components/tickets/CancelTicketButton";

interface TicketActionBarProps {
  ticket: AdminTicket;
  viewer: { id: string; role: UserRole };
  variant: "card" | "sticky";
  className?: string;
}

function CopyLinkButton() {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy link");
    }
  };

  return (
    <Button variant="secondary" size="sm" onClick={handleCopy} className="min-h-[44px]">
      <Link2 className="mr-2 h-4 w-4" aria-hidden="true" />
      Copy link
    </Button>
  );
}

export function TicketActionBar({ ticket, viewer, variant, className = "" }: TicketActionBarProps) {
  const router = useRouter();

  let primary: ReactNode = null;
  if (viewer.role === "admin") {
    primary = <AdminTicketActions ticket={ticket} onUpdate={router.refresh} />;
  } else if (
    viewer.role === "maintenance" &&
    ticket.assigned_to === viewer.id &&
    (ticket.status === "assigned" || ticket.status === "in_progress")
  ) {
    primary = (
      <MaintenanceActions ticketId={ticket.id} userId={viewer.id} status={ticket.status} />
    );
  } else if (
    viewer.role === "maintenance" &&
    ticket.assigned_to === null &&
    ticket.status === "pending"
  ) {
    primary = (
      <MaintenanceActions
        ticketId={ticket.id}
        userId={viewer.id}
        status={ticket.status}
        claimable
      />
    );
  } else if (ticket.reporter_id === viewer.id && ticket.status === "pending") {
    primary = (
      <CancelTicketButton
        ticketId={ticket.id}
        userId={viewer.id}
        className="min-h-[44px] w-full sm:w-auto"
      />
    );
  }

  if (variant === "sticky") {
    if (!primary) return null;
    return (
      <div
        className={`sticky bottom-[max(0px,calc(env(safe-area-inset-bottom)-1rem))] -mx-4 mt-6 border-t border-gray-200 bg-white/95 px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.04)] dark:border-gray-800 dark:bg-gray-900/95 sm:-mx-6 sm:px-6 md:bottom-0 ${className}`}
      >
        {primary}
      </div>
    );
  }

  return (
    <section
      aria-labelledby="ticket-actions-heading"
      className={`rounded-lg bg-surface-light p-6 shadow-md dark:bg-surface-dark ${className}`}
    >
      <h2
        id="ticket-actions-heading"
        className="mb-3 text-base font-semibold text-gray-900 dark:text-gray-100"
      >
        Actions
      </h2>
      <div className="space-y-3">
        {primary}
        <CopyLinkButton />
      </div>
    </section>
  );
}
