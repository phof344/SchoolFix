"use client";

import { useState, useMemo } from "react";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { SimpleChart } from "@/components/charts/SimpleChart";
import { Clock, CheckCircle, Tag, MapPin } from "lucide-react";
import { format, subDays } from "date-fns";
import { getCategoryLabel } from "@/lib/utils/category";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";

interface Ticket {
  id: string;
  category: string;
  location: string;
  status: string;
  created_at: string;
  completed_at?: string | null;
}

interface AnalyticsPageProps {
  tickets: Ticket[];
}

export function AnalyticsClient({ tickets }: AnalyticsPageProps) {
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
      </div>
    </div>
  );
}
