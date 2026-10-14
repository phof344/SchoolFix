import { redirect } from "next/navigation";

export default function TicketsIndexPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const search = new URLSearchParams();
  if (searchParams.sort) search.set("sort", String(searchParams.sort));
  if (searchParams.status) search.set("status", String(searchParams.status));
  redirect(`/tickets/my${search.toString() ? `?${search.toString()}` : ""}`);
}