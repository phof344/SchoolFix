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
  LineChart,
  Line,
} from "recharts";
import { useReducedMotion } from "framer-motion";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#84cc16", "#f97316"];

export function SimpleChart({ type, data, title, dataKey = "value", nameKey = "name" }: {
  type: "bar" | "pie" | "line";
  data: Array<Record<string, unknown>>;
  title?: string;
  dataKey?: string;
  nameKey?: string;
}) {
  const reduce = useReducedMotion();

  if (!data || data.length === 0) {
    return <div className="flex h-64 items-center justify-center text-sm text-gray-500 dark:text-gray-400">No data available</div>;
  }

  if (type === "bar") {
    return (
      <div className="w-full text-gray-500 dark:text-gray-400">
        {title && <h3 className="mb-3 text-sm font-medium text-gray-900 dark:text-gray-100">{title}</h3>}
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.2} />
            <XAxis dataKey={nameKey} tick={{ fill: "currentColor" }} stroke="currentColor" />
            <YAxis allowDecimals={false} tick={{ fill: "currentColor" }} stroke="currentColor" />
            <Tooltip />
            <Bar dataKey={dataKey} fill="#3b82f6" isAnimationActive={!reduce} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (type === "pie") {
    return (
      <div className="w-full text-gray-500 dark:text-gray-400">
        {title && <h3 className="mb-3 text-sm font-medium text-gray-900 dark:text-gray-100">{title}</h3>}
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              outerRadius={80}
              fill="#8884d8"
              dataKey={dataKey}
              isAnimationActive={!reduce}
            >
              {data.map((_: unknown, index: number) => (
                <Cell key={index} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (type === "line") {
    return (
      <div className="w-full text-gray-500 dark:text-gray-400">
        {title && <h3 className="mb-3 text-sm font-medium text-gray-900 dark:text-gray-100">{title}</h3>}
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.2} />
            <XAxis dataKey={nameKey} tick={{ fill: "currentColor" }} stroke="currentColor" />
            <YAxis allowDecimals={false} tick={{ fill: "currentColor" }} stroke="currentColor" />
            <Tooltip />
            <Line type="monotone" dataKey={dataKey} stroke="#3b82f6" strokeWidth={2} isAnimationActive={!reduce} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return null;
}