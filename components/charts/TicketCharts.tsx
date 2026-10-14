"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useReducedMotion } from "framer-motion";
import { getCategoryLabel } from "@/lib/utils/category";
import { getStatusLabel } from "@/lib/utils/status";

interface Ticket {
  category: string;
  status: string;
}

interface TicketChartsProps {
  tickets: Ticket[];
  type: "category" | "status";
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export function TicketCharts({ tickets, type }: TicketChartsProps) {
  const reduce = useReducedMotion();

  if (type === "category") {
    const counts = tickets.reduce((acc, t) => {
      const key = t.category || "other";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const data = Object.entries(counts).map(([name, value]) => ({
      name: getCategoryLabel(name),
      value,
    }));

    return (
      <div className="w-full text-gray-500 dark:text-gray-400">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.2} />
            <XAxis dataKey="name" tick={{ fill: "currentColor" }} stroke="currentColor" />
            <YAxis allowDecimals={false} tick={{ fill: "currentColor" }} stroke="currentColor" />
            <Tooltip />
            <Bar dataKey="value" fill="#3b82f6" isAnimationActive={!reduce} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (type === "status") {
    const counts = tickets.reduce((acc, t) => {
      const key = t.status || "other";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const data = Object.entries(counts).map(([name, value]) => ({
      name: getStatusLabel(name),
      value,
    }));

    return (
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(0)}%`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
            isAnimationActive={!reduce}
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  return null;
}
