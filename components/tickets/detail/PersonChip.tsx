import { User } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

interface PersonChipProps {
  name?: string | null;
  email?: string | null;
  fallback: string;
  isYou?: boolean;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function PersonChip({ name, email, fallback, isYou }: PersonChipProps) {
  const trimmedName = name?.trim();
  const displayName = trimmedName || email || fallback;
  const showEmail = !!trimmedName && !!email;

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-semibold text-primary-700 dark:bg-primary-500/15 dark:text-primary-300"
        aria-hidden="true"
      >
        {trimmedName ? getInitials(trimmedName) : <User className="h-4 w-4" />}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
            {displayName}
          </span>
          {isYou && <Badge variant="info">You</Badge>}
        </div>
        {showEmail && (
          <p className="truncate text-xs text-gray-500 dark:text-gray-400">{email}</p>
        )}
      </div>
    </div>
  );
}
