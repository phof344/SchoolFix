import { Badge } from "@/components/ui/Badge";
import { getStatusBadgeVariant, getStatusLabel } from "@/lib/utils/status";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <Badge variant={getStatusBadgeVariant(status)} className={className}>
      {getStatusLabel(status)}
    </Badge>
  );
}
