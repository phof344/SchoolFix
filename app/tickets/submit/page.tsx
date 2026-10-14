import { redirect } from "next/navigation";
import { getUser } from "@/lib/utils/auth";
import { TicketForm } from "@/components/forms/TicketForm";
import { PageHeader } from "@/components/ui/PageHeader";

export default async function SubmitTicketPage() {
  const user = await getUser();
  if (!user) {
    redirect("/login?redirectTo=/tickets/submit");
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <PageHeader
        title="Submit a ticket"
        description="Report a maintenance issue and track it until it's fixed."
      />
      <TicketForm userId={user.id} />
    </div>
  );
}
