"use client";

import { useState, useMemo } from "react";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { SimpleChart } from "@/components/charts/SimpleChart";
import { Clock, CheckCircle, Tag, MapPin, Users, Timer } from "lucide-react";
import { format, subDays } from "date-fns";
import { getCategoryLabel } from "@/lib/utils/category";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { PROGRESS_STEPS, getStepMeta } from "@/lib/utils/progressStep";

interface Ticket {
  id: string;
  category: string;
  location: string;
  status: string;
  created_at: string;
  completed_at?: string | null;
  assigned_to?: string | null;
}

interface StepUpdate {
  ticket_id: string;
  step: string;
  created_at: string;
}

interface Worker {
  id: string;
  full_name?: string | null;
  email?: string | null;
}

interface AnalyticsPageProps {
  tickets: Ticket[];
  updates?: StepUpdate[];
  workers?: Worker[];
}

export function AnalyticsClient({ tickets, updates = [], workers = [] }: AnalyticsPageProps) {
  const [range, setRange] = useState("30");

  const filtered = useMemo(() => {
    if (range === "all") return tickets;
    const days = parseInt(range);
    const cutoff = subDays(new Date(), days);
    return tickets.filter((t) => new Date(t.created_at) >= cutoff);
  }, [tickets, range]);

  const avgResolution = useMemo(() => {
    const resolved = filtered.filter((t) => t.status === "completed" && t.completed_at);
    if (resolved.length === 0) return "0h 0m";
    const total = resolved.reduce((sum, t) => {
      const start = new Date(t.created_at).getTime();
      const end = new Date(t.completed_at!).getTime();
      return sum + (end - start);
    }, 0);
    const avg = total / resolved.length;
    const hours = Math.floor(avg / (1000 * 60 * 60));
    const mins = Math.floor((avg % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${mins}m`;
  }, [filtered]);

  const completed = filtered.filter((t) => t.status === "completed").length;

  const mostCommonCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach((t) => (counts[t.category] = (counts[t.category] || 0) + 1));
    let best = "N/A";
    let max = 0;
    for (const [k, v] of Object.entries(counts)) {
      if (v > max) {
        max = v;
        best = k;
      }
    }
    return best === "N/A" ? best : getCategoryLabel(best);
  }, [filtered]);

  const busiestLocation = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach((t) => (counts[t.location] = (counts[t.location] || 0) + 1));
    let best = "N/A";
    let max = 0;
    for (const [k, v] of Object.entries(counts)) {
      if (v > max) {
        max = v;
        best = k;
      }
    }
    return best;
  }, [filtered]);

  const timeSeries = useMemo(() => {
    const days = range === "all" ? 90 : parseInt(range);
    const result: Record<string, number> = {};
    for (let i = days - 1; i >= 0; i--) {
      const d = format(subDays(new Date(), i), "MMM dd");
      result[d] = 0;
    }
    filtered.forEach((t) => {
      const d = format(new Date(t.created_at), "MMM dd");
      if (result[d] !== undefined) result[d] += 1;
    });
    return Object.entries(result).map(([name, value]) => ({ name, value }));
  }, [filtered, range]);

  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach((t) => (counts[t.category] = (counts[t.category] || 0) + 1));
    return Object.entries(counts).map(([name, value]) => ({ name: getCategoryLabel(name), value }));
  }, [filtered]);

  const locationData = useMemo(() => {
    const counts: Record<string, number> = {};
    filtered.forEach((t) => (counts[t.location] = (counts[t.location] || 0) + 1));
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [filtered]);

  const workload = useMemo(() => {
    const names = new Map(workers.map((worker) => [worker.id, worker.full_name || worker.email || "Worker"]));
    const rows = new Map<
      string,
      { id: string; name: string; active: number; completed: number; total: number }
    >();

    for (const ticket of filtered) {
      if (!ticket.assigned_to) continue;
      const row = rows.get(ticket.assigned_to) ?? {
        id: ticket.assigned_to,
        name: names.get(ticket.assigned_to) ?? "Unknown worker",
        active: 0,
        completed: 0,
        total: 0,
      };
      row.total++;
      if (ticket.status === "assigned" || ticket.status === "in_progress") row.active++;
      if (ticket.status === "completed") row.completed++;
      rows.set(ticket.assigned_to, row);
    }

    return Array.from(rows.values()).sort((a, b) => b.active - a.active || b.total - a.total);
  }, [filtered, workers]);

  const timePerStep = useMemo(() => {
    const ticketById = new Map(filtered.map((ticket) => [ticket.id, ticket]));
    const byTicket = new Map<string, StepUpdate[]>();
    for (const update of updates) {
      if (!ticketById.has(update.ticket_id)) continue;
      const list = byTicket.get(update.ticket_id) ?? [];
      list.push(update);
      byTicket.set(update.ticket_id, list);
    }

    const totals: Record<string, { ms: number; count: number }> = {};
    for (const [ticketId, steps] of Array.from(byTicket.entries())) {
      const ticket = ticketById.get(ticketId)!;
      const ordered = [...steps].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      for (let i = 0; i < ordered.length; i++) {
        const start = new Date(ordered[i].created_at).getTime();
        let end: number | null = null;
        if (i + 1 < ordered.length) end = new Date(ordered[i + 1].created_at).getTime();
        else if (ticket.status === "completed" && ticket.completed_at) {
          end = new Date(ticket.completed_at).getTime();
        }
        if (end === null || end <= start) continue;
        const bucket = totals[ordered[i].step] ?? { ms: 0, count: 0 };
        bucket.ms += end - start;
        bucket.count++;
        totals[ordered[i].step] = bucket;
      }
    }

    return PROGRESS_STEPS.map((step) => {
      const bucket = totals[step];
      const hours = bucket ? bucket.ms / bucket.count / (1000 * 60 * 60) : 0;
      return { name: getStepMeta(step).label, value: Math.round(hours * 10) / 10 };
    });
  }, [filtered, updates]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="How many tickets come in, where, and how fast they get fixed."
        actions={
            <Select
              aria-label="Date range"
              options={[
                { value: "7", label: "Last 7 days" },
                { value: "30", label: "Last 30 days" },
                { value: "90", label: "Last 90 days" },
                { value: "all", label: "All time" },
              ]}
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="w-40"
            />
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Avg resolution" value={avgResolution} icon={Clock} tone="info" />
        <StatCard label="Completed" value={completed} icon={CheckCircle} tone="success" />
        <StatCard label="Top category" value={mostCommonCategory} icon={Tag} />
        <StatCard label="Busiest location" value={busiestLocation} icon={MapPin} tone="warning" />
      </div>

      <div className="space-y-6">
          <Card>
            <h2 className="heading-sm mb-4">Tickets over time</h2>
            <SimpleChart type="line" data={timeSeries} dataKey="value" nameKey="name" />
          </Card>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="heading-sm mb-4">Tickets by category</h2>
              <SimpleChart type="bar" data={categoryData} dataKey="value" nameKey="name" />
            </Card>
            <Card>
              <h2 className="heading-sm mb-4">Tickets by location</h2>
              <SimpleChart type="bar" data={locationData} dataKey="value" nameKey="name" />
            </Card>
          </div>

          <Card>
            <div className="mb-4 flex items-center gap-2">
              <Users className="h-5 w-5 text-primary-600 dark:text-primary-400" aria-hidden="true" />
              <h2 className="heading-sm">Team workload</h2>
            </div>
            {workload.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No tickets were assigned to a maintenance worker in this range.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-left text-gray-600 dark:border-gray-700 dark:text-gray-400">
                      <th scope="col" className="py-2 pr-4 font-medium">Worker</th>
                      <th scope="col" className="py-2 pr-4 font-medium">Active</th>
                      <th scope="col" className="py-2 pr-4 font-medium">Completed</th>
                      <th scope="col" className="py-2 font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workload.map((row) => (
                      <tr key={row.id} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
                        <td className="py-2 pr-4 font-medium text-gray-900 dark:text-gray-100">{row.name}</td>
                        <td className="py-2 pr-4 tabular-nums text-gray-700 dark:text-gray-300">{row.active}</td>
                        <td className="py-2 pr-4 tabular-nums text-gray-700 dark:text-gray-300">{row.completed}</td>
                        <td className="py-2 tabular-nums text-gray-700 dark:text-gray-300">{row.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card>
            <div className="mb-4 flex items-center gap-2">
              <Timer className="h-5 w-5 text-primary-600 dark:text-primary-400" aria-hidden="true" />
              <div>
                <h2 className="heading-sm">Average time per step</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Hours spent at each progress step before the next update or completion.
                </p>
              </div>
            </div>
            <SimpleChart type="bar" data={timePerStep} dataKey="value" nameKey="name" />
          </Card>
      </div>
    </div>
  );
}
