"use client";

import { useState, useMemo, useRef, useEffect, type KeyboardEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TicketStatus } from "@/components/tickets/TicketStatus";
import { ProgressStepLabel } from "@/components/tickets/ProgressStepLabel";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterChips, countByStatus } from "@/components/ui/FilterChips";
import { motion, useReducedMotion } from "framer-motion";
import {
  staggerContainerVariants,
  staggerItemVariants,
} from "@/components/motion/transitions";
import { StaggerList, StaggerItem } from "@/components/motion/Stagger";
import { Download, FileText, SearchX } from "lucide-react";
import { convertTicketsToCSV, downloadCSV } from "@/lib/utils/csv";
import type { AdminTicket } from "@/lib/types/database";
import { TicketDrawer } from "@/components/admin/TicketDrawer";
import { TicketThumbnail } from "@/components/tickets/TicketThumbnail";
import { RelativeTime } from "@/components/tickets/detail/RelativeTime";
import { getCategoryLabel } from "@/lib/utils/category";
import { getStatusLabel } from "@/lib/utils/status";
import { PROGRESS_STEPS, getStepMeta } from "@/lib/utils/progressStep";

interface AdminTicketsListProps {
  tickets: AdminTicket[];
}

const STATUSES = ["pending", "assigned", "in_progress", "completed", "cancelled"];

function personName(p: AdminTicket["reporter"]): string | null {
  return p?.full_name?.trim() || p?.email || null;
}

function AssigneeCell({ ticket }: { ticket: AdminTicket }) {
  const name = personName(ticket.assignee);
  if (name) return <span className="text-gray-900 dark:text-gray-100">{name}</span>;
  if (ticket.status === "pending") {
    return <span className="font-medium text-warning-700 dark:text-warning-400">Open</span>;
  }
  return <span className="text-gray-400 dark:text-gray-500">—</span>;
}

export function AdminTicketsList({ tickets }: AdminTicketsListProps) {
  const [search, setSearch] = useState("");
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get("status") || "all");
  const [categoryFilter, setCategoryFilter] = useState(() => searchParams.get("category") || "all");
  const [stepFilter, setStepFilter] = useState(() => searchParams.get("step") || "all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const perPage = 20;
  const reduce = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useMemo(
    () => tickets.find((t) => t.id === selectedId) ?? null,
    [tickets, selectedId]
  );
  const returnFocusIdRef = useRef<string | null>(null);
  const openTicket = (id: string, triggerId: string) => {
    returnFocusIdRef.current = triggerId;
    setSelectedId(id);
  };
  const onRowKeyDown = (e: KeyboardEvent, id: string, triggerId: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openTicket(id, triggerId);
    }
  };

  useEffect(() => {
    // Start from the current query so parameters this list does not own survive.
    const params = new URLSearchParams(window.location.search);
    if (statusFilter !== "all") params.set("status", statusFilter);
    else params.delete("status");
    if (categoryFilter !== "all") params.set("category", categoryFilter);
    else params.delete("category");
    if (statusFilter === "in_progress" && stepFilter !== "all") params.set("step", stepFilter);
    else params.delete("step");
    const query = params.toString();
    router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false });
  }, [statusFilter, categoryFilter, stepFilter, router, pathname]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, categoryFilter, stepFilter, search, sort]);

  const filtered = useMemo(() => {
    let result = [...tickets];
    if (statusFilter !== "all") result = result.filter((t) => t.status === statusFilter);
    if (categoryFilter !== "all") result = result.filter((t) => t.category === categoryFilter);
    if (statusFilter === "in_progress" && stepFilter !== "all") result = result.filter((t) => t.progress_step === stepFilter);
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (t) =>
          t.location.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          getCategoryLabel(t.category).toLowerCase().includes(q) ||
          (t.reporter?.full_name || "").toLowerCase().includes(q) ||
          (t.reporter?.email || "").toLowerCase().includes(q)
      );
    }
    result.sort((a, b) => {
      if (sort === "newest") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sort === "oldest") {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      return a.status.localeCompare(b.status);
    });
    return result;
  }, [tickets, search, statusFilter, categoryFilter, stepFilter, sort]);

  const paged = filtered.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.ceil(filtered.length / perPage);
  const counts = useMemo(() => countByStatus(tickets), [tickets]);
  const stepCounts = useMemo(() => {
    const inProgress = tickets.filter((t) => t.status === "in_progress");
    const counts: Record<string, number> = { all: inProgress.length };
    for (const t of inProgress) if (t.progress_step) counts[t.progress_step] = (counts[t.progress_step] ?? 0) + 1;
    return counts;
  }, [tickets]);
  const categories = Array.from(new Set(tickets.map((t) => t.category)));

  const clearFilters = () => {
    setStatusFilter("all");
    setCategoryFilter("all");
    setStepFilter("all");
    setSearch("");
  };

  const exportCSV = () => {
    const csv = convertTicketsToCSV(filtered);
    downloadCSV(csv, `tickets_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  return (
    <div className="space-y-4">
      <FilterChips
        label="Filter by status"
        options={[{ value: "all", label: "All" }, ...STATUSES.map((s) => ({ value: s, label: getStatusLabel(s) }))]}
        counts={counts}
        value={statusFilter}
        onChange={setStatusFilter}
      />
      {statusFilter === "in_progress" && (
        <FilterChips
          label="Filter by progress step"
          options={[{ value: "all", label: "Any step" }, ...PROGRESS_STEPS.map((s) => ({ value: s, label: getStepMeta(s).label }))]}
          counts={stepCounts}
          value={stepFilter}
          onChange={setStepFilter}
        />
      )}
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <Input
          placeholder="Search location, description or reporter..."
          aria-label="Search tickets"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="md:w-80"
        />
        <div className="grid grid-cols-2 gap-2 md:flex md:w-auto">
          <Select
            aria-label="Filter by category"
            options={[{ value: "all", label: "All categories" }, ...categories.map((c) => ({ value: c, label: getCategoryLabel(c) }))]}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="md:w-48"
          />
          <Select
            aria-label="Sort tickets"
            options={[
              { value: "newest", label: "Newest" },
              { value: "oldest", label: "Oldest" },
              { value: "status", label: "Status" },
            ]}
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="md:w-36"
          />
        </div>
        <Button
          variant="secondary"
          onClick={exportCSV}
          aria-label="Export filtered tickets as CSV"
          className="shrink-0 whitespace-nowrap md:ml-auto"
        >
          <Download className="mr-2 h-4 w-4" aria-hidden="true" />
          Export CSV
        </Button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
          {tickets.length === 0 ? (
            <EmptyState icon={FileText} title="No tickets yet" description="Tickets will appear here as soon as someone submits one." />
          ) : (
            <EmptyState
              icon={SearchX}
              title="No tickets match your filters"
              description="Try a different status, category or search."
              action={{ label: "Clear filters", onClick: clearFilters }}
            />
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
          <table className="hidden w-full text-sm md:table">
            <thead>
              <tr>
                {["Photo", "Ticket", "Reporter", "Assigned", "Status", "Age"].map((h, i) => (
                  <th
                    key={h}
                    scope="col"
                    className={`sticky top-0 z-10 border-b border-gray-200 bg-gray-50/95 p-3 text-left font-medium text-gray-700 backdrop-blur dark:border-gray-700 dark:bg-gray-800/95 dark:text-gray-300 ${
                      i === 0 ? "rounded-tl-lg" : ""
                    } ${i === 5 ? "rounded-tr-lg" : ""}`}
                  >
                    {i === 0 ? <span className="sr-only">{h}</span> : h}
                  </th>
                ))}
              </tr>
            </thead>
            <motion.tbody
              variants={reduce ? undefined : staggerContainerVariants}
              initial={reduce ? undefined : "hidden"}
              animate={reduce ? undefined : "visible"}
            >
              {paged.map((t) => {
                const triggerId = `admin-ticket-row-${t.id}`;
                const label = getCategoryLabel(t.category);
                return (
                  <motion.tr
                    key={t.id}
                    id={triggerId}
                    variants={reduce ? undefined : staggerItemVariants}
                    tabIndex={0}
                    aria-label={`Open ${label} ticket at ${t.location}`}
                    onClick={() => openTicket(t.id, triggerId)}
                    onKeyDown={(e) => onRowKeyDown(e, t.id, triggerId)}
                    className="cursor-pointer border-t border-gray-200 transition first:border-t-0 hover:bg-primary-50/60 focus-visible:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 dark:border-gray-700 dark:hover:bg-gray-800/60 dark:focus-visible:bg-gray-800"
                  >
                    <td className="w-16 p-3">
                      <TicketThumbnail photoUrl={t.photo_url} size="sm" />
                    </td>
                    <td className="max-w-xs p-3">
                      <p className="font-medium text-gray-900 dark:text-gray-100">{label}</p>
                      <p className="truncate text-gray-600 dark:text-gray-400">{t.location}</p>
                    </td>
                    <td className="p-3 text-gray-900 dark:text-gray-100">{personName(t.reporter) ?? "Unknown"}</td>
                    <td className="p-3">
                      <AssigneeCell ticket={t} />
                    </td>
                    <td className="p-3">
                      <TicketStatus status={t.status} step={t.progress_step} stepAt={t.progress_step_at} layout="stacked" />
                    </td>
                    <td className="whitespace-nowrap p-3 text-gray-600 dark:text-gray-400">
                      <RelativeTime iso={t.created_at} />
                    </td>
                  </motion.tr>
                );
              })}
            </motion.tbody>
          </table>

          <StaggerList className="space-y-2 p-2 md:hidden">
            {paged.map((t) => {
              const triggerId = `admin-ticket-card-${t.id}`;
              return (
                <StaggerItem key={t.id}>
                  <button
                    type="button"
                    id={triggerId}
                    onClick={() => openTicket(t.id, triggerId)}
                    className="block w-full rounded-lg border border-gray-200 p-3 text-left transition hover:border-primary-500 hover:bg-primary-50 focus-ring dark:border-gray-700 dark:hover:bg-gray-800/60"
                  >
                    <div className="flex gap-3">
                      <TicketThumbnail photoUrl={t.photo_url} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate font-medium text-gray-900 dark:text-gray-100">
                            {getCategoryLabel(t.category)}
                          </p>
                          <StatusBadge status={t.status} className="shrink-0" />
                        </div>
                        <p className="truncate text-sm text-gray-600 dark:text-gray-400">{t.location}</p>
                        <ProgressStepLabel status={t.status} step={t.progress_step} stepAt={t.progress_step_at} className="mt-0.5 max-w-full" />
                        <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-gray-500 dark:text-gray-400">
                          <span className="truncate">{personName(t.reporter) ?? "Unknown"}</span>
                          <span aria-hidden="true">·</span>
                          <RelativeTime iso={t.created_at} />
                        </p>
                      </div>
                    </div>
                  </button>
                </StaggerItem>
              );
            })}
          </StaggerList>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Page {page} of {totalPages} ({filtered.length} total)
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" className="min-h-[44px]" disabled={page === 1} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              className="min-h-[44px]"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <TicketDrawer
        ticket={selected}
        onClose={() => setSelectedId(null)}
        returnFocusId={returnFocusIdRef.current ?? undefined}
      />
    </div>
  );
}
