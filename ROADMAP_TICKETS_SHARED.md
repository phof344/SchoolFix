# Roadmap: Tickets Section (Reporter + Shared)

## Objective
Create and wire the Tickets section pages with proper layout, auth, data fetching, and UI. The components already exist; we need to create the pages and connect them properly.

**Target files:** 
- pp/tickets/layout.tsx
- pp/tickets/my/page.tsx 
- pp/tickets/submit/page.tsx
- pp/tickets/[id]/page.tsx

## Prerequisites
- Existing components: MyTicketsList, TicketForm, TicketDetailsClient, TicketTimeline, PhotoUpload
- Utils: lib/utils/tickets.ts (getTicketsByUser, getTicketById, getTicketUpdates, createTicket, uploadPhoto, etc.)
- Auth: lib/utils/auth.ts, middleware.ts

## PHASE 1: Create Tickets Layout
**Goal:** Provide MainLayout wrapper so ticket pages have sidebar/navbar (other sections have layouts; tickets doesn't).
**Files:** pp/tickets/layout.tsx
**Estimated:** 5 min

### Steps
1. Create pp/tickets/layout.tsx
2. Import MainLayout from components/layout/MainLayout
3. Follow pattern of pp/dashboard/layout.tsx, pp/admin/layout.tsx, pp/maintenance/layout.tsx - fetch user/profile and pass to layout
4. Protect route - redirect to /login if unauthenticated
5. Export as default

### Code pattern
`	sx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MainLayout } from '@/components/layout/MainLayout'

export default async function TicketsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirectTo=/tickets')
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, role, email')
    .eq('id', user.id)
    .single()
  
  return <MainLayout user={user} profile={profile}>{children}</MainLayout>
}
`

### Acceptance
- [ ] pp/tickets/layout.tsx exists with correct imports
- [ ] Unauthenticated users redirected to login with redirectTo
- [ ] Layout wraps children with MainLayout
- [ ] Typecheck passes

## PHASE 2: Create My Tickets Page
**Goal:** List current user's tickets with filters/search/sort.
**Files:** pp/tickets/my/page.tsx
**Dependencies:** MyTicketsList, getTicketsByUser
**Estimated:** 10-15 min

### Steps
2.1 Create page as server component
2.2 Get authenticated user (redirect if not)
2.3 Fetch tickets for user: getTicketsByUser(user.id)
2.4 Pass tickets to MyTicketsList
2.5 Handle case properly

### Code
`	sx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MyTicketsList } from '@/components/lists/MyTicketsList'
import { getTicketsByUser } from '@/lib/utils/tickets'

export default async function MyTicketsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirectTo=/tickets/my')
  const tickets = await getTicketsByUser(user.id)
  return <MyTicketsList tickets={tickets} />
}
`

### Acceptance
- [ ] Page renders at /tickets/my
- [ ] Shows user's tickets
- [ ] Filters/search/sort work (handled by client component)
- [ ] Empty state shown if no tickets

## PHASE 3: Create Submit Ticket Page
**Goal:** Enable reporters to submit new tickets.
**Files:** pp/tickets/submit/page.tsx
**Dependencies:** TicketForm
**Estimated:** 10 min

### Steps
3.1 Create server page
3.2 Get authenticated user
3.3 Pass userId to TicketForm (or let form get user; check TicketForm props)
3.4 Ensure proper auth

### Code
`	sx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { TicketForm } from '@/components/forms/TicketForm'

export default async function SubmitTicketPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirectTo=/tickets/submit')
  return <TicketForm userId={user.id} />
}
`

### Notes
- Verify TicketForm expects userId prop and handles submission (creates ticket, uploads photo, redirects to /tickets/my)

### Acceptance
- [ ] Form renders correctly
- [ ] Submission works with/without photo
- [ ] Redirects to /tickets/my on success
- [ ] Validation works

## PHASE 4: Create Ticket Details Page [id]
**Goal:** View individual ticket with timeline and actions.
**Files:** pp/tickets/[id]/page.tsx
**Dependencies:** TicketDetailsClient, TicketTimeline, getTicketById, getTicketUpdates
**Estimated:** 30-45 min (auth/permissions critical)

### Steps
4.1 Define PageProps with params
4.2 Get user
4.3 Fetch ticket by id
4.4 If not found → notFound()
4.5 Fetch updates
4.6 Enforce authorization:
- Reporter: ticket.reporter_id === user.id
- Maintenance: ticket.assigned_to === user.id OR user is admin
- Admin: can view all
4.7 Get user profile for role checks
4.8 Render components

### Code
`	sx
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { TicketDetailsClient } from '@/components/tickets/TicketDetailsClient'
import { TicketTimeline } from '@/components/tickets/TicketTimeline'
import { getTicketById, getTicketUpdates } from '@/lib/utils/tickets'

export default async function TicketDetailsPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(/login?redirectTo=/tickets/)
  
  const ticket = await getTicketById(params.id)
  if (!ticket) notFound()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, role, email')
    .eq('id', user.id)
    .single()
  
  const updates = await getTicketUpdates(params.id)
  
  const isOwner = ticket.reporter_id === user.id
  const isAssigned = ticket.assigned_to === user.id
  const isAdmin = profile?.role === 'admin'
  const isMaintenance = profile?.role === 'maintenance'
  if (!isOwner && !isAssigned && !isAdmin) {
    redirect('/dashboard')
  }
  
  return (
    <div className="space-y-6">
      <TicketDetailsClient ticket={ticket} user={user} profile={profile} />
      <TicketTimeline updates={updates} />
    </div>
  )
}
`

### Acceptance
- [ ] Loads ticket details correctly
- [ ] Timeline renders updates
- [ ] Non-owner cannot access others' tickets (redirected)
- [ ] Admin can view any ticket
- [ ] Assigned maintenance can view
- [ ] Returns 404 if ticket not found

## PHASE 5: Integration & Nav Fixes
**Goal:** Ensure navigation links work correctly.

### Steps
5.1 Fix Sidebar link: "Assigned Tickets" currently points to /tickets/assigned (missing). Should point to /maintenance/tickets (exists). Do in Phase 1 of nav unification or directly in Sidebar.tsx. But covered in nav; for this tickets section, note this.
5.2 MobileNav "Tickets" links to /tickets/my - correct once page exists
5.3 MobileNav "Submit" links to /tickets/submit - correct
5.4 Ensure active states work after fixing path detection (separate from pages)

### Acceptance
- [ ] All ticket nav links resolve (no 404)
- [ ] Navigation highlights correctly when on ticket pages

## PHASE 6: Testing & Verification
**Goal:** Validate all flows.

### Manual Tests
- [ ] Reporter: submit ticket (with/without photo) → redirects to /tickets/my → appears in list → click opens details → timeline shows creation
- [ ] Reporter: cancel pending ticket (if status pending) from details
- [ ] Permissions: reporter cannot access another user's ticket
- [ ] Admin: can access any ticket
- [ ] Maintenance: can access assigned ticket
- [ ] Empty states render correctly
- [ ] Mobile responsive

### Quality Gates
- [ ] 
px tsc --noEmit passes (0 errors)
- [ ] 
pm run lint passes
- [ ] 
pm run check:sql passes
- [ ] 
pm run build succeeds

## Notes
- Follow existing auth patterns from layouts
- Use server components for data fetching where possible
- Respect existing component APIs (check props before passing)
- Do not modify shortcuts.md (untracked)
