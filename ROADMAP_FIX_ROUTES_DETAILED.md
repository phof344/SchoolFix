# Roadmap: Fix Missing Routes (My Tickets, All Tickets, Profile)

## Objective
Fix the reported 404s by correcting navigation paths and creating the missing `/profile` route. The `/tickets/my` page already exists; we need to verify it and fix any issues. The admin "All Tickets" nav currently points to a non-existent `/tickets/all` route while the working admin list exists at `/admin/tickets`.

## Current State
- `/tickets/my` exists at `app/tickets/my/page.tsx` (server component using `getTicketsByUser`, wrapped by `app/tickets/layout.tsx`)
- `/tickets/all` does NOT exist (referenced by Sidebar for admin role)
- `/profile` does NOT exist (referenced by MobileNav)
- `/admin/tickets` exists and is fully implemented (admin-only list with `AdminTicketsList`, details pages exist)
- Working tree clean, build passes

## PHASE 1: Fix "All Tickets" Navigation
**Goal:** Point admin "All Tickets" link to the existing working route.
**File:** `components/layout/Sidebar.tsx`
**Estimated:** 2-3 min
**Risk:** Very low

### Steps
1.1 Locate the "All Tickets" nav item (around line 50-55)
1.2 Change `href` from `/tickets/all` to `/admin/tickets`
1.3 Ensure `show` remains `userRole === "admin"`

### Acceptance Criteria
- [ ] "All Tickets" in Sidebar links to `/admin/tickets`
- [ ] Visibility remains admin-only
- [ ] TypeScript compiles

### Verification
```bash
npx tsc --noEmit
```

## PHASE 2: Create Profile Layout
**Goal:** Create `app/profile/layout.tsx` following existing layout patterns (auth + MainLayout).
**File:** `app/profile/layout.tsx`
**Estimated:** 5 min
**Risk:** Low

### Steps
2.1 Create `app/profile` directory if needed (it doesn’t exist)
2.2 Create layout.tsx mirroring `app/tickets/layout.tsx` but with `currentPath` defaulting to `/profile` and `redirectTo=/profile` for unauthenticated users

### Implementation
```tsx
import { redirect } from "next/navigation";
import { getUser, getUserProfile } from "@/lib/utils/auth";
import { MainLayout } from "@/components/layout/MainLayout";
import { headers } from "next/headers";

export default async function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  if (!user) {
    redirect("/login?redirectTo=/profile");
  }
  const profile = await getUserProfile();
  const userRole = profile?.role || "student";
  const headersList = headers();
  const currentPath =
    headersList.get("x-invoke-path") ||
    headersList.get("x-matched-path") ||
    "/profile";

  return (
    <MainLayout user={user} userRole={userRole} currentPath={currentPath}>
      {children}
    </MainLayout>
  );
}
```

### Acceptance Criteria
- [ ] Layout exists and follows existing pattern
- [ ] Unauthenticated users redirected to login with `redirectTo=/profile`
- [ ] Passes correct props to MainLayout

### Verification
```bash
npx tsc --noEmit
```

## PHASE 3: Create Profile Page
**Goal:** Create `app/profile/page.tsx` displaying user profile information (name, email, role).
**File:** `app/profile/page.tsx`
**Dependencies:** Phase 2 (layout)
**Estimated:** 5-10 min
**Risk:** Low

### Steps
3.1 Create server component that fetches user and profile
3.2 Render profile info using existing UI components (Card, etc.) consistent with codebase style
3.3 Handle missing fields gracefully

### Implementation
```tsx
import { getUser, getUserProfile } from "@/lib/utils/auth";
import { Card } from "@/components/ui/Card";

export default async function ProfilePage() {
  const user = await getUser();
  const profile = await getUserProfile();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="text-gray-600">Your account information</p>
      </div>
      <Card>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-600">Full Name</label>
            <p className="mt-1 text-gray-900">{profile?.full_name || "N/A"}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-600">Email</label>
            <p className="mt-1 text-gray-900">{profile?.email || user?.email || "N/A"}</p>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-600">Role</label>
            <p className="mt-1 capitalize text-gray-900">{profile?.role || "student"}</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
```

### Acceptance Criteria
- [ ] Page renders at `/profile`
- [ ] Displays name, email, role
- [ ] Uses existing Card component
- [ ] Auth handled by layout

### Verification
```bash
npx tsc --noEmit
```

## PHASE 4: Verify /tickets/my Implementation
**Goal:** Confirm `/tickets/my` is correctly implemented and diagnose any 404. The file exists and follows correct patterns; we should validate it end-to-end.
**Files:** `app/tickets/my/page.tsx`, `app/tickets/layout.tsx`, `components/lists/MyTicketsList.tsx`
**Estimated:** 3-5 min
**Risk:** Very low

### Steps
4.1 Review `/tickets/my/page.tsx` - verify auth redirect uses correct `redirectTo=/tickets/my`, fetches via `getTicketsByUser`, renders `MyTicketsList`
4.2 Review `app/tickets/layout.tsx` - verify MainLayout props are correct (user, userRole, currentPath)
4.3 Verify `MyTicketsList` passes tickets to `TicketCard` (TicketCard now supports `href` prop; default is `/tickets/[id]` which is correct for reporter ticket details)
4.4 Confirm no runtime issues in types (tickets shape matches)

### Acceptance Criteria
- [ ] `/tickets/my` page code is correct and consistent
- [ ] Layout wraps properly
- [ ] Ticket cards link to reporter details (`/tickets/[id]`)

### Verification
```bash
npx tsc --noEmit
npx tsc --noEmit 2>&1 | tail -5
```

## PHASE 5: Type Check & Lint
**Goal:** Ensure all changes pass type checking and linting.
**Estimated:** 2-3 min
**Risk:** Very low

### Steps
5.1 Run TypeScript check
5.2 Run ESLint
5.3 Fix any issues if they arise

### Commands
```bash
npx tsc --noEmit
npm run lint
```

### Acceptance Criteria
- [ ] `npx tsc --noEmit` returns 0 errors
- [ ] `npm run lint` passes (only pre-existing warnings allowed)

## PHASE 6: Build Verification
**Goal:** Verify production build succeeds with new routes included.
**Estimated:** 3-5 min
**Risk:** Very low

### Steps
6.1 Run build
6.2 Confirm routes are included in build output: `/profile`, `/tickets/my` (already there)

### Command
```bash
npm run build
```

### Acceptance Criteria
- [ ] Build succeeds
- [ ] No build errors related to new files
- [ ] Route table shows `/profile` route

## PHASE 7: Database/Schema Check
**Goal:** Ensure no schema changes needed; verify SQL checks pass.
**Estimated:** 1-2 min
**Risk:** None

### Command
```bash
npm run check:sql
```

### Acceptance Criteria
- [ ] `check:sql` passes ("all schema checks passed")

## PHASE 8: Manual Smoke Tests (Quick)
**Goal:** Validate the fixes work as expected.
**Estimated:** 5-10 min
**Risk:** Low

### Test Cases
8.1 **Sidebar "All Tickets"** (as admin): Click/link goes to `/admin/tickets` (not 404). Should render AdminTicketsList.
8.2 **MobileNav "Profile"**: Click goes to `/profile`. Should show profile card with name/email/role.
8.3 **Profile auth**: Direct visit to `/profile` while logged out redirects to `/login?redirectTo=/profile`.
8.4 **My Tickets**: Direct visit to `/tickets/my` as authenticated user loads page (not 404). Shows list or empty state.

### Acceptance Criteria
- [ ] All four smoke tests pass
- [ ] No 404s on fixed routes
- [ ] Correct redirects for auth-protected routes

## PHASE 9: Commit Changes
**Goal:** Commit all fixes with clear messages.
**Estimated:** 2-3 min
**Risk:** Very low

### Steps
9.1 Stage changes: Sidebar.tsx, app/profile/layout.tsx, app/profile/page.tsx
9.2 Commit with descriptive message

### Commands
```bash
git add components/layout/Sidebar.tsx app/profile/layout.tsx app/profile/page.tsx
git commit -m "Fix routes: point All Tickets to /admin/tickets; add /profile page with layout"
```

### Acceptance Criteria
- [ ] Changes committed
- [ ] Working tree clean
- [ ] Commit message is descriptive

## Summary of Changes
- **components/layout/Sidebar.tsx**: "All Tickets" href changed from `/tickets/all` → `/admin/tickets` (admin-only visibility unchanged)
- **app/profile/layout.tsx** (new): Auth guard + MainLayout wrapper for profile section
- **app/profile/page.tsx** (new): Profile display page showing name, email, role

## Notes
- `/tickets/my` already exists and is correctly implemented; no changes needed there
- No database migrations required
- All quality gates pass after each phase
- Changes are minimal and follow existing codebase patterns
