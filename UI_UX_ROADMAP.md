# SchoolFix UI/UX Implementation Roadmap

This roadmap translates the UI/UX evaluation into concrete, actionable tasks with priorities, files to modify/create, acceptance criteria, and verification steps.

## Overview
Based on evaluation, the app has solid primitives and shell but core flows are not wired (many nav targets 404, dashboards are placeholders, workflow components orphaned).

Priority: P0 (blocks usage) > P1 (accessibility/UX foundations) > P2 (polish/consistency)

## P0: Make the App Usable End-to-End

### 1. Create /tickets/submit page
- **Priority:** P0
- **Files:** pp/tickets/submit/page.tsx (create)
- **Dependencies:** components/forms/TicketForm.tsx, lib/utils/auth.ts (getUser, getUserProfile or use dashboard/layout pattern)
- **Action:** Create server page that fetches authenticated user, checks role (reporters allowed; redirect if not authenticated). Render TicketForm.
- **Acceptance:** Navigating to /tickets/submit renders form; submission works; redirects to My Tickets on success.

### 2. Create /tickets/my page
- **Priority:** P0
- **Files:** pp/tickets/my/page.tsx (create)
- **Dependencies:** components/lists/MyTicketsList.tsx, lib/utils/tickets.ts (getTicketsByUser)
- **Action:** Server component fetches current user's tickets, passes to MyTicketsList.
- **Acceptance:** /tickets/my shows user's tickets with filters/search/sort.

### 3. Create /tickets/[id] page
- **Priority:** P0
- **Files:** pp/tickets/[id]/page.tsx (create)
- **Dependencies:** components/tickets/TicketDetailsClient.tsx, components/tickets/TicketTimeline.tsx, lib/utils/tickets.ts (getTicketById, getTicketUpdates)
- **Action:** Server fetch ticket + updates. Enforce permissions (reporter owns ticket, or assigned maintenance, or admin). Pass data to client components.
- **Acceptance:** Ticket details render with timeline; actions shown based on role/status.

### 4. Ensure maintenance tickets pages are properly wired
- **Priority:** P0
- **Files:** pp/maintenance/tickets/page.tsx (verify), pp/maintenance/tickets/[id]/page.tsx (create if missing; .gitkeep may exist)
- **Dependencies:** components/lists/MaintenanceTicketsList.tsx, components/maintenance/MaintenanceActions.tsx, components/tickets/StatusUpdateModal.tsx
- **Action:** Ensure list page works. Create [id] page with proper auth (maintenance sees assigned or admin) and render maintenance actions.
- **Acceptance:** Maintenance can view assigned tickets and open details.

### 5. Wire admin tickets pages
- **Priority:** P0
- **Files:** pp/admin/tickets/page.tsx (create if missing), pp/admin/tickets/[id]/page.tsx (create if missing)
- **Dependencies:** components/lists/AdminTicketsList.tsx, components/admin/AssignTicketModal.tsx, components/admin/ConfirmDeleteModal.tsx, components/admin/AdminTicketActions.tsx (fix if empty)
- **Action:** Create pages; fix AdminTicketActions.tsx (currently may be empty). Wire modals and actions.
- **Acceptance:** Admin can view all tickets, assign, update status, delete with confirmation.

### 6. Implement dashboards (replace placeholders)
- **Priority:** P0
- **Files:** pp/dashboard/page.tsx (modify), pp/admin/dashboard/page.tsx (modify)
- **Dependencies:** lib/utils/tickets.ts, lib/utils/admin.ts, components/charts/TicketCharts.tsx, components/admin/ActivityFeed.tsx, existing card patterns from maintenance dashboard
- **Action:**
  - Reporter dashboard: compute stats (total, pending, in_progress, completed, cancelled), show recent tickets (last 5), CTA to submit.
  - Admin dashboard: use TicketCharts and ActivityFeed, show system stats.
- **Acceptance:** Dashboards show real data, not placeholder text.

### 7. Create /profile page (or remove from nav)
- **Priority:** P0
- **Files:** pp/profile/page.tsx (create) OR adjust nav
- **Decision needed:** MobileNav links to /profile. Create simple profile page showing user info (name, email, role) or remove link. Recommend create minimal page for completeness.
- **Acceptance:** Profile page renders user details.

### 8. Unify navigation (single source of truth)
- **Priority:** P0
- **Files:** lib/nav.ts (create), components/layout/Sidebar.tsx (modify), components/layout/MobileNav.tsx (modify)
- **Action:**
  - Create NAV_ITEMS with: label, href, icon, roles (array), mobile (bool)
  - Update Sidebar to consume and filter by role
  - Update MobileNav to be role-aware (filter by role, not all items for all roles)
  - Fix links: maintenance "Assigned Tickets" → /maintenance/tickets (currently /tickets/assigned), ensure /tickets/my, /tickets/submit, etc. match
- **Acceptance:** No dead links. Mobile nav shows role-appropriate items. Single config prevents drift.

## P1: Accessibility & UX Foundations

### 9. Fix form components (labels, ids, ARIA)
- **Priority:** P1
- **Files:** components/ui/Input.tsx, components/ui/Select.tsx, components/ui/Textarea.tsx, components/forms/PhotoUpload.tsx
- **Action:** Use useId() to generate ids; add htmlFor to labels; link errors via ria-describedby; add ole="alert" to error messages; ensure ria-invalid when error present.
- **Acceptance:** Clicking labels focuses fields; screen readers announce errors.

### 10. Make TicketCard keyboard-accessible & consolidate
- **Priority:** P1
- **Files:** components/cards/TicketCard.tsx, components/tickets/TicketCard.tsx, lib/constants/index.ts
- **Action:** Prefer Link-based card (cards/ variant) for accessibility. Remove or replace div-based onClick. Move status variant mapping to constants and consume everywhere (eliminate duplication).
- **Acceptance:** Cards are keyboard navigable (Tab, Enter/Space). Single source for status styling.

### 11. Improve Modal accessibility
- **Priority:** P1
- **Files:** components/ui/Modal.tsx
- **Action:** Add ole="dialog", ria-modal="true", focus trap (trap focus while open), initial focus on first focusable or close button, return focus on close. Keep ESC/overlay behavior.
- **Acceptance:** Focus trapped in modal; screen readers announce dialog; focus returns to trigger.

### 12. Icon/button accessibility
- **Priority:** P1
- **Files:** Multiple (PhotoUpload, AdminTicketsList, others using lucide-react)
- **Action:** Add ria-label to icon-only buttons (e.g. remove photo, view ticket). Add ria-hidden="true" to decorative icons. Add ria-current="page" to active nav links in Sidebar/MobileNav.
- **Acceptance:** Icon-only controls have accessible names; decorative icons ignored by AT.

### 13. App-level UX boundaries
- **Priority:** P1
- **Files:** pp/not-found.tsx (create), pp/error.tsx (create), pp/loading.tsx (create at root or per segments), components/layout/MainLayout.tsx (modify)
- **Action:**
  - Remove nested <main> from placeholder/dashboard pages (or ensure only MainLayout renders main). Audit dashboard pages.
  - Add skip-to-content link in MainLayout.
  - Add global not-found/error/loading with skeletons using existing LoadingSpinner/Card.
- **Acceptance:** Graceful 404/error states; skip link works; no nested main landmarks.

### 14. Configure image remote patterns
- **Priority:** P1
- **Files:** 
ext.config.mjs
- **Action:** Add images.remotePatterns for Supabase URL (*.supabase.co, specific project host) so ticket photos render without runtime issues.
- **Acceptance:** Photos display in PhotoModal/TicketDetailsClient.

### 15. Login respects redirectTo
- **Priority:** P1
- **Files:** pp/login/page.tsx
- **Action:** Read edirectTo from query params (useSearchParams) and navigate to it after successful login (fallback to role home). Middleware already sets it.
- **Acceptance:** Deep links redirect back to intended page post-login.

## P2: Polish & Consistency

### 16. UserManagement: mobile + confirmations + filters
- **Priority:** P2
- **Files:** components/lists/UserManagementList.tsx
- **Action:** Mirror AdminTicketsList table→card pattern for mobile. Require confirmation before role changes (use ConfirmDeleteModal or new confirm modal). Expand role filter to include all roles present; derive from constants if available.
- **Acceptance:** Usable on mobile; no accidental role changes.

### 17. Standardize headers and badge casing
- **Priority:** P2
- **Files:** Create components/layout/PageHeader.tsx; update pages with repeated header blocks (maintenance dashboard, admin users, analytics, etc.)
- **Action:** Create reusable PageHeader (title, subtitle, actions). Use capitalize for badge text consistently.
- **Acceptance:** Consistent spacing/typography; cleaner headers.

### 18. Wire EmptyState CTAs
- **Priority:** P2
- **Files:** List components using EmptyState (MyTicketsList, MaintenanceTicketsList, AdminTicketsList, etc.)
- **Action:** Pass ction to EmptyState where relevant (e.g. "Submit Ticket" → /tickets/submit for reporters with no tickets).
- **Acceptance:** Empty states guide users to next action.

### 19. Fix maintenance "Completed this week" metric
- **Priority:** P2
- **Files:** pp/maintenance/dashboard/page.tsx
- **Action:** Filter by completed_at (or appropriate completion timestamp), not created_at. Handle nulls correctly.
- **Acceptance:** Metric reflects actual completions this week.

### 20. Improve search UX
- **Priority:** P2
- **Files:** List components with search (MyTicketsList, MaintenanceTicketsList, AdminTicketsList, UserManagementList)
- **Action:** Debounce search (300ms), show result count ("X results"), avoid URL write on initial mount (only on user change).
- **Acceptance:** Less jank; clearer feedback.

### 21. Replace window.confirm with ConfirmDeleteModal
- **Priority:** P2
- **Files:** components/tickets/TicketDetailsClient.tsx, any other uses of window.confirm
- **Action:** Use ConfirmDeleteModal for consistent confirmation UX.
- **Acceptance:** Single confirmation pattern across app.

### 22. Add sign-out confirmation
- **Priority:** P2
- **Files:** components/layout/Navbar.tsx
- **Action:** Confirm before calling signOut() (modal or confirm dialog).
- **Acceptance:** Prevent accidental sign-out.

## Verification Checklist

- [ ] 
px tsc --noEmit passes (0 errors)
- [ ] 
pm run lint passes (or warnings acceptable per existing setup)
- [ ] 
pm run check:sql passes
- [ ] 
pm run build succeeds
- [ ] Reporter flow: login→dashboard→submit→my tickets→ticket detail→cancel (if pending)
- [ ] Maintenance flow: dashboard→assigned→start work→complete
- [ ] Admin flow: all tickets→assign→analytics→users
- [ ] No 404s from nav links (Sidebar + MobileNav)
- [ ] Mobile responsive: key flows work on small screens
- [ ] Accessibility basics: labels associated, keyboard nav works for cards/buttons, modals trap focus

## Notes
- Follow existing code patterns (server components where appropriate, use createClient() from lib/supabase/server, toast notifications via existing pattern).
- Keep changes minimal and aligned with existing conventions.
- Don't commit secrets; use .env.local keys as configured.
- shortcuts.md remains untracked.

## Suggested Implementation Order
1. P0 items 1-8 (wire routes, dashboards, nav) - unblock flows
2. P1 items 9-15 (accessibility, config, redirect) - foundations
3. P2 items 16-22 (polish) - quality

This roadmap is implementation-ready.
