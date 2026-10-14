# Roadmap: Maintenance Section (Tickets [id])

## Objective
Create maintenance ticket details page. List page already exists at /maintenance/tickets.

**Target file:**
- pp/maintenance/tickets/[id]/page.tsx

## Prerequisites
- Components: MaintenanceActions, StatusUpdateModal, TicketDetailsClient, TicketTimeline
- Utils: getTicketById, getTicketUpdates

## PHASE 1: Create Maintenance Ticket Details Page [id]
**Goal:** Allow maintenance to view assigned ticket and take actions (start/complete).
**File:** pp/maintenance/tickets/[id]/page.tsx
**Estimated:** 20-30 min

### Steps
1.1 Server component with params
1.2 Auth check
1.3 Get profile - must be maintenance or admin
1.4 Fetch ticket + updates
1.5 If not found → notFound()
1.6 Authorization: maintenance can only access if ticket.assigned_to === user.id OR admin; admin can access all
1.7 Render details + maintenance actions + timeline

### Code
`	sx
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { TicketDetailsClient } from '@/components/tickets/TicketDetailsClient'
import { TicketTimeline } from '@/components/tickets/TicketTimeline'
import { MaintenanceActions } from '@/components/maintenance/MaintenanceActions'
import { getTicketById, getTicketUpdates } from '@/lib/utils/tickets'

export default async function MaintenanceTicketDetailsPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(/login?redirectTo=/maintenance/tickets/)
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  if (!profile || (profile.role !== 'maintenance' && profile.role !== 'admin')) {
    redirect('/dashboard')
  }
  
  const ticket = await getTicketById(params.id)
  if (!ticket) notFound()
  
  const isAssigned = ticket.assigned_to === user.id
  const isAdmin = profile.role === 'admin'
  if (profile.role === 'maintenance' && !isAssigned && !isAdmin) {
    redirect('/maintenance/tickets')
  }
  
  const updates = await getTicketUpdates(params.id)
  
  return (
    <div className="space-y-6">
      <TicketDetailsClient ticket={ticket} user={user} profile={profile} />
      <MaintenanceActions ticket={ticket} />
      <TicketTimeline updates={updates} />
    </div>
  )
}
`

### Acceptance
- [ ] Maintenance can view assigned tickets
- [ ] Admin can view any
- [ ] Non-assigned maintenance redirected
- [ ] MaintenanceActions render
- [ ] Timeline shows updates

## PHASE 2: Verify Integration
- [ ] Cards in MaintenanceTicketsList link to /maintenance/tickets/[id]
- [ ] StatusUpdateModal works via MaintenanceActions

## PHASE 3: Testing & Verification
- [ ] Start work → status becomes in_progress
- [ ] Complete → status becomes completed
- [ ] Notes saved in timeline
- [ ] Quality gates pass (tsc, lint, check:sql, build)
