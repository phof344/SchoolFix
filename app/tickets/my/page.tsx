import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/utils/auth";
import { getTicketsByUser } from "@/lib/utils/tickets";
import { MyTicketsList } from "@/components/lists/MyTicketsList";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageHeader } from "@/components/ui/PageHeader";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Plus } from "lucide-react";

function MyTicketsListSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="min-h-[12.25rem] rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-6 w-20" />
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <div className="flex gap-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function MyTicketsPage() {
  const user = await getUser();
  if (!user) {
    redirect("/login?redirectTo=/tickets/my");
  }

  const tickets = await getTicketsByUser(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My tickets"
        description="Track the tickets you've submitted."
        actions={
          <ButtonLink href="/tickets/submit">
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Submit a ticket
          </ButtonLink>
        }
      />
      <Suspense fallback={<MyTicketsListSkeleton />}>
        <MyTicketsList tickets={tickets} />
      </Suspense>
    </div>
  );
}