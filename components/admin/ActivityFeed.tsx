import { getStatusLabel } from "@/lib/utils/status";
import { formatDistanceToNow } from "date-fns";

interface Update {
  id: string;
  created_at: string;
  old_status?: string | null;
  new_status: string;
  note?: string | null;
  ticket?: { id: string } | null;
  user?: { full_name?: string | null; email?: string | null } | null;
}

interface ActivityFeedProps {
  updates: Update[];
}

export function ActivityFeed({ updates }: ActivityFeedProps) {
  if (updates.length === 0) {
    return <p className="text-sm text-gray-500 dark:text-gray-400">No recent activity</p>;
  }

  return (
    <div className="space-y-4">
      {updates.map((update) => (
        <div key={update.id} className="flex items-start gap-3 border-b border-gray-200 pb-3 last:border-0 dark:border-gray-800">
          <div className="mt-1 h-2 w-2 rounded-full bg-primary-600" />
          <div className="flex-1">
            <p className="text-sm">
              <span className="font-medium">
                {update.user?.full_name || update.user?.email || "User"}
              </span>{" "}
              changed ticket #{update.ticket?.id.slice(0, 8)} from{" "}
              <span>{update.old_status ? getStatusLabel(update.old_status) : "None"}</span>{" "}
              to <span>{getStatusLabel(update.new_status)}</span>
            </p>
            {update.note && <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{update.note}</p>}
            <p className="mt-1 text-xs text-gray-400">
              {formatDistanceToNow(new Date(update.created_at), { addSuffix: true })}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
