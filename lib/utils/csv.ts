/* eslint-disable @typescript-eslint/no-explicit-any */

interface CsvTicket {
  id: string;
  category: string;
  location: string;
  description: string;
  status: string;
  reporter_id: string;
  assigned_to?: string | null;
  created_at: string;
  updated_at: string;
  completed_at?: string | null;
  reporter?: { full_name?: string | null; email?: string | null } | null;
  assignee?: { full_name?: string | null; email?: string | null } | null;
}

const sanitize = (value: string | null | undefined): string =>
  (value ?? "").replace(/\r?\n/g, " ").replace(/"/g, '""').replace(/,/g, " ");

export function convertTicketsToCSV(tickets: CsvTicket[]): string {
  if (tickets.length === 0) return "";

  const headers = [
    "ID",
    "Category",
    "Location",
    "Description",
    "Status",
    "Reporter",
    "Assignee",
    "Created_At",
    "Updated_At",
    "Completed_At",
  ];

  const rows = tickets.map((t) => [
    t.id,
    sanitize(t.category),
    sanitize(t.location),
    sanitize(t.description),
    t.status,
    sanitize(t.reporter?.full_name || t.reporter?.email || t.reporter_id),
    sanitize(t.assignee?.full_name || t.assignee?.email || t.assigned_to),
    sanitize(t.created_at),
    sanitize(t.updated_at),
    sanitize(t.completed_at),
  ]);

  return [headers.join(","), ...rows.map((r) => r.map((v) => `"${v}"`).join(","))].join("\n");
}

export function downloadCSV(csvString: string, filename: string): void {
  const blob = new Blob(["\uFEFF" + csvString], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}