# Roadmap: Admin Section (Tickets)

## Objective
Create admin ticket management pages to wire existing admin components.

**Target files:**
- pp/admin/tickets/page.tsx
- pp/admin/tickets/[id]/page.tsx

## Prerequisites
- Components: AdminTicketsList, AdminTicketActions, AssignTicketModal, ConfirmDeleteModal
- Utils: lib/utils/admin.ts (getAllTickets, etc.), lib/utils/tickets.ts
- Middleware already protects /admin/* for admin role

## PHASE 1: Fix AdminTicketActions Component
**Goal:** AdminTicketActions.tsx is empty per evaluation - implement it.
**File:** components/admin/AdminTicketActions.tsx
**Estimated:** 15-20 min

### Steps
1.1 Inspect existing similar components: MaintenanceActions.tsx for pattern
1.2 Implement actions: assign, update status, delete
1.3 Use existing modals: AssignTicketModal, ConfirmDeleteModal
1.4 Follow existing code style

### Suggested implementation
`	sx
'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { AssignTicketModal } from './AssignTicketModal'
import { ConfirmDeleteModal } from './ConfirmDeleteModal'

export function AdminTicketActions({ ticket, onUpdate }: { ticket: any, onUpdate?: () => void }) {
  const [showAssign, setShowAssign] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  // implement handlers
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={() => setShowAssign(true)}>Assign</Button>
      {/* add status update actions as needed */}
      <Button size="sm" variant="danger" onClick={() => setShowDelete(true)}>Delete</Button>
      <AssignTicketModal open={showAssign} onClose={() => setShowAssign(false)} ticketId={ticket.id} onSuccess={onUpdate} />
      <ConfirmDeleteModal open={showDelete} onClose={() => setShowDelete(false)} ticketId={ticket.id} onSuccess={onUpdate} />
    </div>
  )
}
`

### Acceptance
- [ ] Component implemented (not empty)
- [ ] Exports correctly
- [ ] Uses existing modals
- [ ] Typecheck passes

## PHASE 2: Create Admin All Tickets Page
**Goal:** List all tickets for admin management.
**File:** pp/admin/tickets/page.tsx
**Dependencies:** AdminTicketsList, lib/utils/admin.ts
**Estimated:** 10-15 min

### Steps
2.1 Server component
2.2 Auth: middleware protects; but be explicit - fetch profile to confirm admin (defensive)
2.3 Fetch all tickets via getAllTickets() or direct query
2.4 Pass to AdminTicketsList

### Code
`	sx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AdminTicketsList } from '@/components/lists/AdminTicketsList'
import { getAllTickets } from '@/lib/utils/admin'

export default async function AdminTicketsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirectTo=/admin/tickets')
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  if (profile?.role !== 'admin') redirect('/dashboard')
  
  const tickets = await getAllTickets()
  return <AdminTicketsList tickets={tickets} />
}
`

### Acceptance
- [ ] Page renders at /admin/tickets
- [ ] Admin-only access enforced
- [ ] All tickets displayed
- [ ] Filters/search/sort work
- [ ] Export CSV works if wired

## PHASE 3: Create Admin Ticket Details Page [id]
**Goal:** Detailed view with admin actions.
**File:** pp/admin/tickets/[id]/page.tsx
**Dependencies:** TicketDetailsClient, TicketTimeline, AdminTicketActions, utils
**Estimated:** 20-30 min

### Steps
3.1 Server component with params
3.2 Auth + admin check
3.3 Fetch ticket, updates
3.4 If not found → notFound()
3.5 Render details + timeline + admin actions

### Code
`	sx
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { TicketDetailsClient } from '@/components/tickets/TicketDetailsClient'
import { TicketTimeline } from '@/components/tickets/TicketTimeline'
import { AdminTicketActions } from '@/components/admin/AdminTicketActions'
import { getTicketById, getTicketUpdates } from '@/lib/utils/tickets'

export default async function AdminTicketDetailsPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(/login?redirectTo=/admin/tickets/)
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()
  if (profile?.role !== 'admin') redirect('/dashboard')
  
  const ticket = await getTicketById(params.id)
  if (!ticket) notFound()
  const updates = await getTicketUpdates(params.id)
  
  return (
    <div className="space-y-6">
      <TicketDetailsClient ticket={ticket} user={user} profile={profile} />
      <AdminTicketActions ticket={ticket} />
      <TicketTimeline updates={updates} />
    </div>
  )
}
`

### Acceptance
- [ ] Admin can view any ticket
- [ ] Admin actions render (assign/delete/update)
- [ ] Non-admin redirected
- [ ] 404 if not found

## PHASE 4: Verify AdminTicketsList Integration
**Goal:** Ensure list works with created pages and nav.

### Steps
4.1 Check AdminTicketsList links to ticket details - likely links to /admin/tickets/[id] or /tickets/[id]. Verify and adjust if needed to match created route.
4.2 Ensure CSV export uses lib/utils/csv.ts correctly

### Acceptance
- [ ] Clicking ticket in admin list navigates to correct details page
- [ ] All actions work end-to-end

## PHASE 5: Testing & Verification

### Manual Tests
- [ ] Admin: access /admin/tickets - sees all tickets
- [ ] Assign ticket to maintenance user
- [ ] Update status (if action available)
- [ ] Delete ticket with confirmation
- [ ] Non-admin: cannot access /admin/tickets - redirected
- [ ] Ticket details load with actions

### Quality Gates
- [ ] 
px tsc --noEmit passes
- [ ] 
pm run lint passes
- [ ] 
pm run check:sql passes
- [ ] 
pm run build succeeds

## Notes
- Middleware already enforces admin role for /admin/* routes - double-check is fine but may be redundant
- AdminTicketActions currently empty - must implement in Phase 1
- Follow existing modal patterns (AssignTicketModal, ConfirmDeleteModal)
