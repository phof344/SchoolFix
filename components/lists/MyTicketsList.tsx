"use client";

import { useState, useMemo, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { TicketCard } from "@/components/tickets/TicketCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { StaggerList, StaggerItem } from "@/components/motion/Stagger";
import { FileText, SearchX } from "lucide-react";
import { FilterChips, countByStatus } from "@/components/ui/FilterChips";

interface Ticket {
  id: string;
  category: string;
  location: string;
  description: string;
  status: string;
  created_at: string;
  photo_url: string | null;
  progress_step?: string | null;
  progress_step_at?: string | null;
}

interface MyTicketsListProps {
  tickets: Ticket[];
}

export function MyTicketsList({ tickets }: MyTicketsListProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState(() => searchParams.get("sort") || "newest");
  const [statusFilter, setStatusFilter] = useState(
    () => searchParams.get("status") || "all"
  );

  useEffect(() => {
    // Start from the current query so parameters this list does not own survive.
    const params = new URLSearchParams(window.location.search);
    if (sort !== "newest") params.set("sort", sort);
    else params.delete("sort");
    if (statusFilter !== "all") params.set("status", statusFilter);
    else params.delete("status");
    const query = params.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
  }, [sort, statusFilter, router, pathname]);

  const filteredAndSortedTickets = useMemo(() => {
    let result = [...tickets];

    if (statusFilter !== "all") {
      result = result.filter((t) => t.status === statusFilter);
    }

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (t) =>
          t.location.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      if (sort === "newest") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      } else {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
    });

    return result;
  }, [tickets, search, sort, statusFilter]);

  const statusOptions = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "assigned", label: "Assigned" },
    { value: "in_progress", label: "In Progress" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
  ];

  const counts = useMemo(() => countByStatus(tickets), [tickets]);
  const clearFilters = () => {
    setStatusFilter("all");
    setSearch("");
  };

  const sortOptions = [
    { value: "newest", label: "Newest" },
    { value: "oldest", label: "Oldest" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <FilterChips
            label="Filter by status"
            options={statusOptions}
            counts={counts}
            value={statusFilter}
            onChange={setStatusFilter}
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            placeholder="Search tickets..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64"
          />
          <Select
            aria-label="Sort tickets"
            options={sortOptions}
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full sm:w-40"
          />
        </div>
      </div>

      <StaggerList className="space-y-4">
        {filteredAndSortedTickets.length === 0 ? (
          tickets.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No tickets yet"
              description="Report a broken light, a leak or anything else that needs fixing."
              action={{ label: "Submit a ticket", href: "/tickets/submit" }}
            />
          ) : (
            <EmptyState
              icon={SearchX}
              title="No tickets match your filters"
              description="Try a different status or search."
              action={{ label: "Clear filters", onClick: clearFilters }}
            />
          )
        ) : (
          filteredAndSortedTickets.map((ticket) => (
            <StaggerItem key={ticket.id}>
              <TicketCard ticket={ticket} />
            </StaggerItem>
          ))
        )}
      </StaggerList>
    </div>
  );
}
