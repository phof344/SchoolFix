# SchoolFix UI/UX Implementation - Detailed Phased Roadmap

This roadmap breaks all UI/UX recommendations into numbered phases with comprehensive, step-by-step implementation instructions, file paths, code patterns to follow, acceptance criteria, and verification for each phase.

## Implementation Notes
- Follow existing codebase conventions (server components by default where data fetching needed, client components for interactivity)
- Use createClient() from lib/supabase/server in server components, lib/supabase/client where needed
- Match existing patterns: auth checks via getUser()/getUserProfile() as in layouts, toast notifications via eact-hot-toast, Tailwind classes consistent with existing components
- Do NOT modify shortcuts.md (untracked)
- After each phase: run typecheck, lint, check:sql, build and verify acceptance criteria

## PHASE 1: Navigation Unification (P0 - Foundation)
**Goal:** Create single source of truth for navigation, fix dead links, make mobile nav role-aware. Prevents drift before wiring routes.
**Estimated time:** 30-60 minutes
**Priority:** P0

### Step 1.1: Create lib/nav.ts
Create new file with NAV_ITEMS typed. Include icons from lucide-react matching existing usage (Home, FileText, PlusCircle, ClipboardList, Users, BarChart3, User, etc.)

Example structure:
- Export type for nav item
- Export NAV_ITEMS array with href, label, icon, roles[], mobile (bool)

Map items:
- Reporter: Dashboard (/dashboard), Submit Ticket (/tickets/submit), My Tickets (/tickets/my), Profile (/profile)
- Maintenance: Dashboard (/maintenance/dashboard), Assigned Tickets (/maintenance/tickets), Profile (/profile)
- Admin: Dashboard (/admin/dashboard), All Tickets (/admin/tickets), Users (/admin/users), Analytics (/admin/analytics), Profile (/profile)

Also note maintenance Assigned Tickets currently points to wrong path in Sidebar - fix to /maintenance/tickets.

### Step 1.2: Update components/layout/Sidebar.tsx
- Import NAV_ITEMS and icons as needed
- Replace hardcoded nav array with filtered items by userProfile?.role
- Use same active state logic (pathname)
- Fix "Assigned Tickets" href to /maintenance/tickets
- Add ria-current when active

### Step 1.3: Update components/layout/MobileNav.tsx
- Import NAV_ITEMS, filter by role AND mobile=true (or include mobile items)
- Make role-aware (currently shows same for all). Filter items where item.roles.includes(userProfile?.role) and (optionally item.mobile !== false)
- Add ria-current="page" to active link
- Ensure links match fixed paths

### Acceptance Criteria
- [ ] lib/nav.ts exists with typed NAV_ITEMS
- [ ] Sidebar uses unified nav, no dead links for existing routes
- [ ] MobileNav is role-aware
- [ ] Maintenance Assigned Tickets points to /maintenance/tickets
- [ ] ria-current="page" present on active links
- [ ] No TypeScript errors in modified files

### Verification
- 
px tsc --noEmit (check Sidebar/MobileNav/nav.ts)
- Manual: login as each role, verify mobile nav shows appropriate items

## PHASE 2: Create Missing Ticket Pages (P0)
**Goal:** Wire the core reporter workflow - submit, view my tickets, view ticket details.
**Estimated:** 1-2 hours

### Step 2.1: Create /tickets/submit page
**File:** pp/tickets/submit/page.tsx
- Server component
- Get user via createClient() server + getUser() pattern (follow pp/dashboard/layout.tsx)
- Redirect to /login if not authenticated
- Optionally enforce role (reporters allowed; admins/maintenance can also submit? Follow existing behavior)
- Render TicketForm with user id if needed
- Add metadata if desired

Pattern: similar to other pages. Check TicketForm props - see component signature.

### Step 2.2: Create /tickets/my page
**File:** pp/tickets/my/page.tsx
- Server component
- Fetch current user tickets using getTicketsByUser(userId) from lib/utils/tickets.ts
- Render MyTicketsList with fetched data
- Handle empty state (MyTicketsList already does)

### Step 2.3: Create /tickets/[id] page
**File:** pp/tickets/[id]/page.tsx
- Server component
- Extract params.id
- Fetch ticket via getTicketById(id)
- Fetch updates via getTicketUpdates(id)
- Authorization: check user role and ownership
  - If reporter: must own ticket (ticket.reporter_id === user.id)
  - If maintenance: can view if assigned (ticket.assigned_to === user.id) or admin
  - If admin: can view all
- If unauthorized/not found, redirect or show not found (use not-found.tsx later; for now redirect or throw)
- Render TicketDetailsClient with ticket, updates, user profile
- Render TicketTimeline with updates

### Step 2.4: Create /profile page
**File:** pp/profile/page.tsx
- Server component
- Fetch user + profile
- Show name, email, role, created_at
- Simple card layout consistent with app

### Acceptance Criteria
- [ ] /tickets/submit loads, form works, redirects to /tickets/my on success
- [ ] /tickets/my lists current user's tickets
- [ ] /tickets/[id] loads with details and timeline; auth checks enforced
- [ ] /profile renders user info
- [ ] Typecheck/build pass

### Verification
- Manual smoke: reporter login → submit ticket → see in My Tickets → click to details → cancel if pending

## PHASE 3: Wire Maintenance & Admin Ticket Pages (P0)
**Goal:** Enable maintenance to act on work; enable admin to manage tickets.
**Estimated:** 45-90 minutes

### Step 3.1: Verify/create maintenance tickets pages
**Files:** pp/maintenance/tickets/page.tsx (exists), pp/maintenance/tickets/[id]/page.tsx (create if .gitkeep or missing)
- List page: uses MaintenanceTicketsList - verify it works with unified nav
- [id] page: server component, fetch ticket+updates, auth (maintenance owns assigned or admin), render ticket details + MaintenanceActions + StatusUpdateModal as needed

Check existing files - may need to create [id] page properly.

### Step 3.2: Create/fix admin tickets pages
**Files:** pp/admin/tickets/page.tsx (create if missing), pp/admin/tickets/[id]/page.tsx (create if missing), components/admin/AdminTicketActions.tsx (fix - currently empty per evaluation)
- pp/admin/tickets/page.tsx: server fetch all tickets (or use client with utils), render AdminTicketsList
- pp/admin/tickets/[id]/page.tsx: admin-only, fetch ticket+updates, render details with admin actions
- AdminTicketActions.tsx: implement actions (assign, update status, delete) - follow existing patterns from other action components

### Acceptance Criteria
- [ ] Maintenance can access /maintenance/tickets (linked from unified nav), view assigned tickets, open details, start/complete work
- [ ] Admin can access /admin/tickets, assign tickets, update status, delete with confirmation
- [ ] AdminTicketActions.tsx implemented (no longer empty)
- [ ] No dead links from nav

### Verification
- Maintenance flow: login as maintenance → assigned tickets → open ticket → start work → complete (with notes)
- Admin flow: login as admin → all tickets → assign to maintenance → change status → delete (test with confirmation)

## PHASE 4: Implement Dashboards (P0)
**Goal:** Replace placeholder dashboards with real data-driven views.
**Estimated:** 45-75 minutes

### Step 4.1: Implement reporter dashboard
**File:** pp/dashboard/page.tsx
- Server component (or client - check existing pattern; maintenance dashboard is client component with useEffect fetching). Follow existing style.
- Compute stats:
  - total tickets for user
  - pending (status pending)
  - in_progress
  - completed
  - cancelled
- Get recent tickets (last 5 by created_at desc)
- Render stats cards (match maintenance dashboard grid: grid gap-4 sm:grid-cols-2 lg:grid-cols-4)
- Show "Recent Tickets" section with links to details
- Add "Submit New Ticket" CTA
- Empty states where appropriate

### Step 4.2: Implement admin dashboard
**File:** pp/admin/dashboard/page.tsx
- Server or client - see current structure. Also has TicketCharts and ActivityFeed components.
- Compute system-wide stats (total tickets, pending, in_progress, completed, cancelled, total users)
- Render charts (TicketCharts expects data - check props)
- Render ActivityFeed (recent activity)
- Match maintenance dashboard layout style

### Acceptance Criteria
- [ ] Reporter dashboard shows real stats and recent tickets
- [ ] Admin dashboard shows system stats, charts, activity feed
- [ ] No placeholder text remains
- [ ] Consistent card styling with existing design
- [ ] Typecheck/build pass

### Verification
- Login as reporter: see accurate counts
- Login as admin: see system overview

## PHASE 5: Form Accessibility & Labels (P1)
**Goal:** Bring form components to same accessibility standard as auth forms.
**Estimated:** 30-45 minutes

### Step 5.1: Update Input component
**File:** components/ui/Input.tsx
- Import useId from react
- Generate id with useId()
- Associate label with htmlFor={id}
- Link error with ria-describedby={error ? errorId : undefined}
- Add ria-invalid={!!error} to input
- Add ole="alert" to error paragraph with id

### Step 5.2: Update Select component
**File:** components/ui/Select.tsx
- Same: useId, htmlFor, aria-describedby, aria-invalid, role="alert" on error

### Step 5.3: Update Textarea component
**File:** components/ui/Textarea.tsx
- Same accessibility improvements

### Step 5.4: Update PhotoUpload component
**File:** components/forms/PhotoUpload.tsx
- Add accessibility for label, error, remove button
- Remove button: add ria-label="Remove photo" (or similar)
- Ensure error announced with role="alert"
- Decorative icons: add ria-hidden="true"

### Acceptance Criteria
- [ ] All form UI components have associated labels
- [ ] Errors are announced via ARIA
- [ ] Icon-only controls have accessible names
- [ ] No TypeScript errors

### Verification
- Keyboard: Tab through fields, labels focus inputs
- Screen reader basics work (labels announced)

## PHASE 6: Card Consolidation & Keyboard Accessibility (P1)
**Goal:** Single accessible TicketCard, eliminate duplication.
**Estimated:** 20-30 minutes

### Step 6.1: Consolidate TicketCard
**Files:** components/cards/TicketCard.tsx, components/tickets/TicketCard.tsx, lib/constants/index.ts
- Review both: cards/ is Link-based (better for a11y), tickets/ is div with onClick
- Prefer Link-based approach (cards/TicketCard.tsx). Enhance if needed (matches features)
- Move status variant mapping to lib/constants/index.ts (next to TICKET_STATUSES) - create shared helper like getTicketStatusVariant(status)
- Update all usages to use single component. Check MaintenanceTicketsList.tsx - uses components/tickets/TicketCard currently; change to unified.
- Remove or refactor duplicate.

### Step 6.2: Ensure keyboard accessibility
- If keeping any interactive div, must have role="button", tabIndex=0, onKeyDown for Enter/Space - but better to use Link
- Add ria-current considerations if needed

### Acceptance Criteria
- [ ] Single TicketCard implementation used throughout
- [ ] Status variant logic centralized in constants
- [ ] Cards are keyboard-accessible (Link-based)
- [ ] No duplicate component causing confusion
- [ ] Build/typecheck pass

### Verification
- Tab to card links, Enter activates them

## PHASE 7: Modal Accessibility & Global UX Boundaries (P1)
**Goal:** Proper dialog semantics, graceful error/404/loading, skip link.
**Estimated:** 30-45 minutes

### Step 7.1: Enhance Modal component
**File:** components/ui/Modal.tsx
- Add ole="dialog", ria-modal="true", ria-labelledby (title) or ria-label
- Implement focus trap: trap focus inside modal while open (focus first focusable element on open, cycle Tab/Shift+Tab)
- Restore focus to trigger element on close
- Body scroll lock is there; keep it
- ESC/overlay close already present

### Step 7.2: Add skip-to-content link
**File:** components/layout/MainLayout.tsx
- Add skip link at top: visually hidden until focused, links to #main-content or focus main
- Add id to main element

### Step 7.3: Remove nested main landmarks
**Files:** pp/dashboard/page.tsx, pp/admin/dashboard/page.tsx (and any others with inner <main>)
- Remove inner <main> tags; use divs/sections. MainLayout provides main landmark.

### Step 7.4: Add app-level boundaries
**Files:** pp/not-found.tsx (create), pp/error.tsx (create), pp/loading.tsx (create)
- not-found: simple message with link back to home (role-based)
- error: generic error with retry/home
- loading: use skeletons or LoadingSpinner centered
Follow Next.js app router conventions.

### Step 7.5: Configure image remote patterns
**File:** 
ext.config.mjs
- Add images.remotePatterns for Supabase: include protocol https, hostname *.supabase.co (and project host if needed). Allow ticket-photos paths as needed.

### Step 7.6: Login respects redirectTo
**File:** pp/login/page.tsx
- Read edirectTo from search params (useSearchParams)
- After successful login, if redirectTo present and safe (internal), navigate there; else role home

### Acceptance Criteria
- [ ] Modal traps focus, has proper ARIA, restores focus
- [ ] Skip-to-content link works
- [ ] No nested <main> landmarks
- [ ] not-found/error/loading pages exist
- [ ] next.config.mjs has Supabase image patterns
- [ ] Login redirects to redirectTo when provided

### Verification
- Tab into modal, focus stays inside; Esc closes; focus returns
- Skip link appears on Tab
- 404 on unknown route shows custom not-found

## PHASE 8: Polish - User Management, Headers, Empty States (P2)
**Goal:** Improve UX details for admin and general UX consistency.
**Estimated:** 30-45 minutes

### Step 8.1: Improve UserManagementList
**File:** components/lists/UserManagementList.tsx
- Add mobile card view (mirror AdminTicketsList: table hidden on mobile, cards shown)
- Add confirmation before role changes (use ConfirmDeleteModal or create small confirm modal). Changing role immediately is risky.
- Expand role filter to include all roles present in data (admin, maintenance, student, etc.)
- Add result count, debounce search (see 8.4)
- Add aria-labels to icon buttons

### Step 8.2: Create PageHeader component
**File:** components/layout/PageHeader.tsx (create)
- Props: title, subtitle?, actions?
- Reusable, consistent spacing
- Update pages using repeated header blocks: maintenance/dashboard, admin/users, admin/analytics, tickets pages to use PageHeader

### Step 8.3: Standardize badge casing
**Files:** Badge component usage; ensure status labels capitalize nicely (e.g. "In Progress", "Completed"). Can do in Badge component or format when displaying.

### Step 8.4: Search UX improvements
**Files:** MyTicketsList, MaintenanceTicketsList, AdminTicketsList, UserManagementList
- Add debounced search (use useEffect + setTimeout or custom hook). 300ms.
- Show result count: "X results found" or similar
- Avoid URL write on initial mount (only update URL when search/filter changes due to user action). Guard with isFirstRender ref.

### Step 8.5: Wire EmptyState CTAs
**Files:** List components with EmptyState
- For reporters with no tickets: link to /tickets/submit
- For maintenance with no assigned: maybe link to dashboard or just informative
- For admin empty filtered results: keep as is or clear filters

### Acceptance Criteria
- [ ] UserManagement works well on mobile
- [ ] Role changes require confirmation
- [ ] PageHeader used in key pages
- [ ] Badge casing consistent
- [ ] Search debounced with result counts; no initial URL churn
- [ ] Empty states have helpful CTAs

### Verification
- Mobile viewport: user list shows cards
- Try changing role - confirmation appears

## PHASE 9: Final Polish - Metrics, Confirmations, Logout (P2)
**Goal:** Fix minor correctness and UX issues.
**Estimated:** 15-30 minutes

### Step 9.1: Fix maintenance "Completed this week" metric
**File:** pp/maintenance/dashboard/page.tsx
- Currently filters by created_at for "completed this week". Should filter by completion timestamp - likely completed_at or derive from latest completed update.
- Check schema: tickets table may have completed_at? Look up types in lib/types/database.ts. Also ticket_updates track status changes.
- Use correct timestamp (completed_at if exists, else fall back appropriately)

### Step 9.2: Replace window.confirm with ConfirmDeleteModal
**File:** components/tickets/TicketDetailsClient.tsx
- Replace window.confirm (line around delete) with ConfirmDeleteModal state
- Follow pattern used in admin components

### Step 9.3: Add sign-out confirmation
**File:** components/layout/Navbar.tsx
- Add confirmation before calling signOut() (modal or confirm). Can use ConfirmDeleteModal style or simple confirm modal.
- Prevent accidental sign-out

### Step 9.4: Icon a11y sweep
- Add ria-hidden="true" to decorative lucide icons across modified components
- Ensure icon-only buttons have labels

### Acceptance Criteria
- [ ] Completed-this-week uses correct timestamp
- [ ] Consistent delete confirmation UX
- [ ] Sign-out requires confirmation
- [ ] Icon a11y improved

### Verification
- Quick smoke of all flows still work

## PHASE 10: Testing, Typecheck, Lint, Build & Final Verification (All Priorities)
**Goal:** Ensure quality gates pass and all acceptance criteria met.
**Estimated:** 15-30 minutes

### Step 10.1: Type checking
`ash
npx tsc --noEmit
`
Must pass with 0 errors.

### Step 10.2: Linting
`ash
npm run lint
`
Address any new errors introduced. Warnings acceptable if pre-existing.

### Step 10.3: SQL validation
`ash
npm run check:sql
`
Must pass.

### Step 10.4: Production build
`ash
npm run build
`
Must succeed with 0 errors.

### Step 10.5: End-to-end manual verification
Test each role comprehensively:

**Reporter:**
- [ ] Login → redirected to dashboard
- [ ] Dashboard shows real stats and recent tickets
- [ ] Submit ticket via /tickets/submit (all fields + optional photo)
- [ ] My Tickets (/tickets/my) lists ticket with filters/search/sort
- [ ] Click ticket → details page with timeline
- [ ] Cancel pending ticket works
- [ ] Mobile: bottom nav shows appropriate items, navigation works

**Maintenance:**
- [ ] Dashboard shows assigned counts
- [ ] Assigned Tickets (/maintenance/tickets) accessible from nav
- [ ] Open ticket → can Start Work with notes
- [ ] Can Mark as Completed with notes
- [ ] Timeline updates correctly
- [ ] Mobile navigation works

**Admin:**
- [ ] Dashboard shows system stats, charts, activity
- [ ] All Tickets (/admin/tickets) - assign, update status, delete
- [ ] Users - role change with confirmation works
- [ ] Analytics - date ranges, charts render
- [ ] No 404s from any nav link

### Step 10.6: Accessibility spot checks
- [ ] Tab order logical
- [ ] Focus visible on interactive elements
- [ ] Modals trap focus
- [ ] Skip-to-content works
- [ ] Labels announced for form fields

### Acceptance Criteria
- [ ] All quality checks pass
- [ ] All flows work without 404s
- [ ] No regressions introduced
- [ ] Documentation updated if needed (not required)

### Final Notes
- If any issues found, fix and re-run checks before considering complete.
- Keep commits atomic per phase if desired (optional).
