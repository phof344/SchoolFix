import { Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-64" />
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-11 w-20 rounded-full" />
        <Skeleton className="h-11 w-24 rounded-full" />
        <Skeleton className="h-11 w-28 rounded-full" />
        <Skeleton className="h-11 w-32 rounded-full" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-[12.25rem] w-full rounded-lg" />
        <Skeleton className="h-[12.25rem] w-full rounded-lg" />
        <Skeleton className="h-[12.25rem] w-full rounded-lg" />
      </div>
    </div>
  );
}