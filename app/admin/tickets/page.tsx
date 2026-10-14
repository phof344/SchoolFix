import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AdminTicketsList } from '@/components/lists/AdminTicketsList'
import { getAllTickets } from '@/lib/utils/admin'
import { PageHeader } from '@/components/ui/PageHeader'

export default async function AdminTicketsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/login?redirectTo=/admin/tickets')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    redirect('/dashboard')
  }

  const tickets = await getAllTickets()
  return (
    <div className="space-y-6">
      <PageHeader
        title="All tickets"
        description="Every ticket in the school. Click a row to see details and take action."
      />
      <AdminTicketsList tickets={tickets} />
    </div>
  )
}
