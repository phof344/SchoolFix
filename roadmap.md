# 🚀 SCHOOLFIX: DEVELOPMENT ROADMAP

**Project:** SchoolFix: School Maintenance Request and Tracking System  
**Team:** Gabriel Baldovino, Ralph Basilio, Paul Hofileña, Keanne Quicoy  
**Course:** IS 005 - Introduction to Project Management (Ms. Janice Capule)  
**Section:** BSCS/CS41S2  
**Stack:** Next.js 14 (App Router), Supabase (PostgreSQL + Auth + Storage), Tailwind CSS, TypeScript  
**Date:** October 2026

---

## 📖 HOW TO USE THIS FILE

When you want to start a phase, just tell OpenCode:

> "start phase 1"  
> "start phase 2"  
> "start phase 3"  
> ...etc

OpenCode will read this file, find the phase, and execute it completely.

**Rules for OpenCode:**
1. Execute only the specified phase
2. Complete all tasks in that phase
3. Verify the checkpoint before marking the phase complete
4. Commit to git after successful completion
5. If you encounter errors, fix them before proceeding
6. Do not move to the next phase until the current one is verified

---

# 📋 PHASE 1: PROJECT INITIALIZATION

**Goal:** Initialize the Next.js project with all required dependencies and folder structure.

## Tasks:

1. Initialize Next.js 14 project with:
   - App Router
   - TypeScript (strict mode)
   - Tailwind CSS
   - ESLint
   - Use `app` directory at root (no `src` folder)

2. Install dependencies:
   ```bash
   npm install @supabase/supabase-js @supabase/auth-helpers-nextjs lucide-react date-fns react-hot-toast zustand recharts
   ```

3. Create folder structure:
   ```
   /app
     /login
     /register
     /dashboard
     /tickets
       /new
       /[id]
     /admin
       /dashboard
       /tickets
       /users
       /analytics
       /seed
     /maintenance
       /dashboard
       /tickets
     /api
   /components
     /ui
     /layout
     /tickets
     /forms
     /charts
     /admin
   /lib
     /supabase
     /utils
     /types
     /constants
   /public
     /images
   ```

4. Create placeholder files:
   - `/app/layout.tsx` - basic root layout with metadata
   - `/app/page.tsx` - simple landing page
   - `/app/globals.css` - with Tailwind directives

## Checkpoint:
- [ ] `npm run dev` runs successfully
- [ ] http://localhost:3000 loads without errors
- [ ] No TypeScript or ESLint errors
- [ ] Commit: "Phase 1: Project initialization"

---

# 📋 PHASE 2: TYPESCRIPT TYPES AND CONSTANTS

**Goal:** Define all TypeScript interfaces and constants used throughout the app.

## Tasks:

1. Create `/lib/types/database.ts` with interfaces:
   - `UserRole`: 'student' | 'teacher' | 'staff' | 'maintenance' | 'admin'
   - `TicketStatus`: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled'
   - `TicketCategory`: 'electrical' | 'plumbing' | 'furniture' | 'ac' | 'it_equipment' | 'other'
   - `User`: id, email, full_name, role, created_at, updated_at
   - `Ticket`: id, reporter_id, category, location, description, photo_url, status, assigned_to, created_at, updated_at, completed_at, notes
   - `TicketUpdate`: id, ticket_id, user_id, old_status, new_status, note, created_at

2. Create `/lib/constants/index.ts` with:
   - `TICKET_CATEGORIES` array (value/label pairs)
   - `TICKET_STATUSES` array (value/label/color pairs for Tailwind classes)
   - `USER_ROLES` array (value/label pairs)

## Checkpoint:
- [ ] All types compile without errors
- [ ] Constants are properly exported
- [ ] Commit: "Phase 2: Types and constants"

---

# 📋 PHASE 3: SUPABASE CLIENT SETUP

**Goal:** Configure Supabase clients for browser and server usage.

## Tasks:

1. Create `/lib/supabase/client.ts`:
   - Browser-side Supabase client
   - Uses `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`

2. Create `/lib/supabase/server.ts`:
   - Server-side Supabase client
   - Uses `createServerComponentClient` from `@supabase/auth-helpers-nextjs`

3. Create `/.env.local` with placeholders:
   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   ```
   Only these two. The secret key is deliberately absent — see `.env.example`.

4. Create `/.env.example` with the same two placeholders

5. Add `.env.local` to `.gitignore`

## Checkpoint:
- [ ] Both client files compile without errors
- [ ] Environment variables file exists
- [ ] Commit: "Phase 3: Supabase client setup"

---

# 📋 PHASE 4: TAILWIND CONFIGURATION

**Goal:** Configure Tailwind with custom colors and styling directives.

## Tasks:

1. Update `/tailwind.config.ts`:
   - Add custom 'primary' color palette (50 to 700)
   - Primary 600 = #2563eb (blue)
   - Ensure content paths include all directories

2. Update `/app/globals.css`:
   - Include Tailwind directives
   - Add base styles for body (bg-gray-50)

3. Styling directive for the project:
   - Mobile-first approach
   - Clean, modern UI
   - White cards, gray-50 backgrounds, primary-600 accents
   - Rounded corners: rounded-lg for cards, rounded-md for inputs/buttons

## Checkpoint:
- [ ] Tailwind config compiles
- [ ] Custom colors work (test with a div using `bg-primary-600`)
- [ ] Commit: "Phase 4: Tailwind configuration"

---

# 📋 PHASE 5: DATABASE SCHEMA

**Goal:** Set up the database schema in Supabase (manual step + SQL).

## Manual Steps (Do this in Supabase Dashboard):

1. Create a Supabase project at supabase.com
2. Go to Authentication → Providers → Email, disable "Confirm email"
3. Copy the **Project URL** and the **Publishable key** (`sb_publishable_...`, called
   *anon key* on legacy projects) from Project Settings → API Keys into
   `.env.local`, then restart `npm run dev`. The secret key is not needed and must
   not be exposed to the browser.
4. **Run the files in `supabase/parts/` in order** — `00-preflight.sql` through
   `06-verify.sql` — not the SQL below. Each file is a small paste wrapped in its own
   transaction, and each refuses to run out of order by naming the step you skipped.
   `supabase/schema.sql` is the single-file original that the parts are generated
   from, and applies cleanly to an empty database. Prefer the parts: a single
   ~17 KB paste that stops halfway produces errors pointing at the wrong thing.
   After editing the schema, regenerate the parts and run `npm run check:sql`.
5. Add the two demo users in Authentication → Users, then run `supabase/seed.sql`
   to grant their roles.

   `supabase/README.md` is the authoritative setup order, including what to do
   when a script fails and how to reset an existing project.

   > **Superseded.** The SQL below is the original Phase 5 draft, kept for reference
   > only. It was audited in Phase 5 and contains four security bugs: signup could
   > self-grant the `admin` role, a user could rewrite their own `role`, the admin
   > policies recursed infinitely, and a reporter could self-complete their ticket.
   > Do not run it. The corrected version is `supabase/schema.sql`; see
   > `supabase/README.md` for the full write-up and the extra constraints and
   > triggers that were added.

```sql
-- PROFILES TABLE
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'staff', 'maintenance', 'admin')) DEFAULT 'student',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id, 
    NEW.email, 
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'student')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- TICKETS TABLE
CREATE TABLE public.tickets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  reporter_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('electrical', 'plumbing', 'furniture', 'ac', 'it_equipment', 'other')),
  location TEXT NOT NULL,
  description TEXT NOT NULL,
  photo_url TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'assigned', 'in_progress', 'completed', 'cancelled')) DEFAULT 'pending',
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own tickets" ON public.tickets FOR SELECT USING (
  reporter_id = auth.uid() 
  OR assigned_to = auth.uid()
  OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('maintenance', 'admin'))
);
CREATE POLICY "Users can create tickets" ON public.tickets FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "Users can update own tickets" ON public.tickets FOR UPDATE USING (reporter_id = auth.uid());
CREATE POLICY "Maintenance and Admin can update all tickets" ON public.tickets FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('maintenance', 'admin'))
);
CREATE POLICY "Admin can delete tickets" ON public.tickets FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
);

-- TICKET UPDATES TABLE
CREATE TABLE public.ticket_updates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  old_status TEXT NOT NULL,
  new_status TEXT NOT NULL,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.ticket_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view updates for their tickets" ON public.ticket_updates FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.tickets
    WHERE id = ticket_id AND (
      reporter_id = auth.uid()
      OR assigned_to = auth.uid()
      OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('maintenance', 'admin'))
    )
  )
);
CREATE POLICY "Maintenance and Admin can create updates" ON public.ticket_updates FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('maintenance', 'admin'))
);

-- INDEXES
CREATE INDEX idx_tickets_reporter_id ON public.tickets(reporter_id);
CREATE INDEX idx_tickets_assigned_to ON public.tickets(assigned_to);
CREATE INDEX idx_tickets_status ON public.tickets(status);
CREATE INDEX idx_tickets_created_at ON public.tickets(created_at DESC);
```

5. Create storage bucket 'ticket-photos' in Supabase dashboard (make it public)

6. Create seed users via Supabase Auth dashboard:
   - Admin: admin@schoolfix.com / admin123 (role: admin)
   - Maintenance: maintenance@schoolfix.com / maint123 (role: maintenance)

## Checkpoint:
- [ ] All tables created in Supabase
- [ ] RLS policies enabled
- [ ] Storage bucket created
- [ ] Seed users created
- [ ] Commit: "Phase 5: Database schema"

---

# 📋 PHASE 6: REGISTER PAGE

**Goal:** Build the user registration page.

## Tasks:

1. Create `/app/register/page.tsx`:
   - Form fields: Full Name, Email, Password, Confirm Password, Role (dropdown: student, teacher, staff)
   - Validation: Email format, password min 6 chars, passwords match
   - On submit: Call `supabase.auth.signUp()` with `options.data: { full_name, role }`
   - Show error toasts for failures
   - Redirect to `/login` on success
   - Link to `/login` if already have account

2. Styling:
   - Centered card on white background
   - Max width: 400px
   - Clean inputs with labels
   - Primary button for submit

## Checkpoint:
- [ ] Register page renders
- [ ] Can register a new student user
- [ ] User appears in Supabase `profiles` table
- [ ] Redirects to `/login` after registration
- [ ] Validation errors show correctly
- [ ] Commit: "Phase 6: Register page"

---

# 📋 PHASE 7: LOGIN PAGE

**Goal:** Build the user login page with role-based redirects.

## Tasks:

1. Create `/app/login/page.tsx`:
   - Form fields: Email, Password
   - On submit: Call `supabase.auth.signInWithPassword()`
   - On success: Fetch user profile to get role
   - Redirect based on role:
     * student/teacher/staff → `/dashboard`
     * maintenance → `/maintenance/dashboard`
     * admin → `/admin/dashboard`
   - Show error message for invalid credentials
   - Link to `/register` if no account

2. Styling:
   - Same as register page
   - Centered card, clean inputs

## Checkpoint:
- [ ] Login page renders
- [ ] Can login as admin@schoolfix.com / admin123 → redirects to `/admin/dashboard`
- [ ] Can login as maintenance@schoolfix.com / maint123 → redirects to `/maintenance/dashboard`
- [ ] Can login as registered student → redirects to `/dashboard`
- [ ] Invalid credentials show error
- [ ] Commit: "Phase 7: Login page"

---

# 📋 PHASE 8: AUTH HELPERS AND MIDDLEWARE

**Goal:** Create authentication helper functions and route protection middleware.

## Tasks:

1. Create `/lib/utils/auth.ts`:
   - `getUser()`: Gets current session
   - `getUserProfile()`: Fetches profile data
   - `signOut()`: Signs out and redirects to `/login`

2. Create `/middleware.ts`:
   - Redirect to `/login` if no session on protected routes (`/dashboard/*`, `/admin/*`, `/maintenance/*`, `/tickets/*`)
   - Redirect to `/dashboard` if non-admin tries to access `/admin/*`
   - Redirect to `/dashboard` if non-maintenance/admin tries to access `/maintenance/*`

## Checkpoint:
- [ ] Helper functions work
- [ ] Accessing `/admin/dashboard` as student → redirects to `/dashboard`
- [ ] Accessing `/maintenance/dashboard` as student → redirects to `/dashboard`
- [ ] Accessing `/dashboard` while logged out → redirects to `/login`
- [ ] Sign out works
- [ ] Commit: "Phase 8: Auth helpers and middleware"

---

# 📋 PHASE 9: NAVBAR COMPONENT

**Goal:** Build the top navigation bar.

## Tasks:

1. Create `/components/layout/Navbar.tsx`:
   - Left: "SchoolFix" logo (font-bold text-primary-600)
   - Right: User's full name, Role badge, "Sign Out" button
   - Props: user (User type)

2. Styling:
   - Height: h-16
   - Background: bg-white
   - Border bottom: border-b border-gray-200
   - Padding: px-4 sm:px-6

## Checkpoint:
- [ ] Navbar renders on all authenticated pages
- [ ] Shows user name and role
- [ ] Sign out button works
- [ ] Commit: "Phase 9: Navbar component"

---

# 📋 PHASE 10: SIDEBAR COMPONENT

**Goal:** Build the desktop sidebar navigation.

## Tasks:

1. Create `/components/layout/Sidebar.tsx`:
   - Desktop sidebar (hidden md:block)
   - Props: userRole, currentPath
   - Links based on role:
     * All: Dashboard, My Tickets, Submit Ticket
     * Maintenance/Admin: Assigned Tickets
     * Admin only: All Tickets, User Management, Analytics
   - Active link: bg-primary-50 text-primary-600
   - Inactive: text-gray-700 hover:bg-gray-50
   - Use lucide-react icons (LayoutDashboard, Ticket, PlusCircle, ClipboardList, List, Users, BarChart3)

2. Styling:
   - Width: w-64
   - Background: bg-white
   - Border right: border-r border-gray-200
   - Height: h-screen

## Checkpoint:
- [ ] Sidebar shows on desktop
- [ ] Links change based on user role
- [ ] Active link highlights correctly
- [ ] Hidden on mobile
- [ ] Commit: "Phase 10: Sidebar component"

---

# 📋 PHASE 11: MOBILE NAV COMPONENT

**Goal:** Build the bottom navigation for mobile.

## Tasks:

1. Create `/components/layout/MobileNav.tsx`:
   - Bottom navigation (md:hidden, fixed bottom)
   - 4 links: Dashboard, Tickets, Submit, Profile
   - Active state: text-primary-600
   - Inactive: text-gray-500
   - Use lucide-react icons

2. Styling:
   - Position: fixed bottom-0 left-0 right-0 z-30
   - Height: h-16
   - Background: bg-white
   - Border top: border-t border-gray-200

## Checkpoint:
- [ ] MobileNav shows on mobile
- [ ] Hidden on desktop
- [ ] Links navigate correctly
- [ ] Active state works
- [ ] Commit: "Phase 11: MobileNav component"

---

# 📋 PHASE 12: MAIN LAYOUT WRAPPER

**Goal:** Create the main layout wrapper and apply it to all authenticated pages.

## Tasks:

1. Create `/components/layout/MainLayout.tsx`:
   - Wrapper for authenticated pages
   - Structure: Sidebar (desktop) + Main content + MobileNav (mobile)
   - Main content needs pb-20 md:pb-0 (space for mobile nav)
   - Props: children, user

2. Create layout files:
   - `/app/dashboard/layout.tsx`
   - `/app/admin/layout.tsx`
   - `/app/maintenance/layout.tsx`
   - All wrap children in MainLayout
   - Fetch user session
   - Redirect to `/login` if no session

## Checkpoint:
- [ ] Layout renders correctly on desktop
- [ ] Layout renders correctly on mobile
- [ ] Main content not hidden behind mobile nav
- [ ] All authenticated pages use the layout
- [ ] Commit: "Phase 12: Main layout"

---

# 📋 PHASE 13: BUTTON AND INPUT UI COMPONENTS

**Goal:** Build the Button and Input reusable components.

## Tasks:

1. Create `/components/ui/Button.tsx`:
   - Props: variant ('primary', 'secondary', 'danger', 'ghost'), size ('sm', 'md', 'lg'), loading, disabled, children, onClick
   - Include loading spinner state
   - Primary: bg-primary-600 text-white hover:bg-primary-700
   - Secondary: bg-gray-100 text-gray-900 hover:bg-gray-200
   - Danger: bg-red-600 text-white hover:bg-red-700
   - Ghost: bg-transparent text-gray-700 hover:bg-gray-100

2. Create `/components/ui/Input.tsx`:
   - Props: label, type, value, onChange, error, placeholder, required, disabled
   - Styling: w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500
   - Error text in red

## Checkpoint:
- [ ] Button renders with all variants
- [ ] Button loading state works
- [ ] Input renders with label
- [ ] Input error state shows
- [ ] Commit: "Phase 13: Button and Input"

---

# 📋 PHASE 14: SELECT, TEXTAREA, CARD, BADGE COMPONENTS

**Goal:** Build more reusable UI components.

## Tasks:

1. Create `/components/ui/Select.tsx`:
   - Props: label, value, onChange, options (array of {value, label}), error, required, disabled
   - Similar styling to Input

2. Create `/components/ui/Textarea.tsx`:
   - Props: label, value, onChange, error, placeholder, required, rows (default 4)
   - Similar styling to Input

3. Create `/components/ui/Card.tsx`:
   - Props: children, className, hover (boolean)
   - Styling: bg-white rounded-lg shadow-sm p-6
   - If hover: hover:shadow-md transition-shadow

4. Create `/components/ui/Badge.tsx`:
   - Props: variant ('default', 'success', 'warning', 'danger', 'info'), children
   - Styling: inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
   - Default: bg-gray-100 text-gray-800
   - Success: bg-green-100 text-green-800
   - Warning: bg-yellow-100 text-yellow-800
   - Danger: bg-red-100 text-red-800
   - Info: bg-blue-100 text-blue-800

## Checkpoint:
- [ ] All components render correctly
- [ ] Props work as expected
- [ ] Commit: "Phase 14: Select, Textarea, Card, Badge"

---

# 📋 PHASE 15: MODAL, LOADING SPINNER, EMPTY STATE COMPONENTS

**Goal:** Build the final set of reusable UI components.

## Tasks:

1. Create `/components/ui/Modal.tsx`:
   - Props: isOpen, onClose, title, children
   - Overlay: fixed inset-0 bg-black/50 z-40
   - Content: fixed inset-0 z-50 flex items-center justify-center p-4
   - Inner: bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto

2. Create `/components/ui/LoadingSpinner.tsx`:
   - Props: size ('sm', 'md', 'lg')
   - Styling: animate-spin rounded-full border-2 border-gray-300 border-t-primary-600

3. Create `/components/ui/EmptyState.tsx`:
   - Props: icon (LucideIcon), title, description, action (optional {label, onClick})
   - Centered layout with icon, title, description, optional button

## Checkpoint:
- [ ] Modal opens and closes
- [ ] LoadingSpinner animates
- [ ] EmptyState renders with icon and text
- [ ] Commit: "Phase 15: Modal, LoadingSpinner, EmptyState"

---

# 📋 PHASE 16: REPORTER DASHBOARD PAGE

**Goal:** Build the dashboard page for reporters (students, teachers, staff).

## Tasks:

1. Create `/app/dashboard/page.tsx`:
   - Welcome message with user's name
   - 4 Stat Cards: Total Submitted, Pending, In Progress, Completed
   - "Recent Tickets" list (last 5)
   - "Submit New Ticket" quick action button
   - Fetch from Supabase where reporter_id = current user

2. Use Card and Badge components
3. Use lucide-react icons for stat cards

## Checkpoint:
- [ ] Dashboard renders with user's name
- [ ] Stat cards show correct counts
- [ ] Recent tickets list shows
- [ ] Submit button navigates to ticket form
- [ ] Commit: "Phase 16: Reporter dashboard"

---

# 📋 PHASE 17: PHOTO UPLOAD COMPONENT

**Goal:** Build the photo upload component for ticket submissions.

## Tasks:

1. Create `/components/forms/PhotoUpload.tsx`:
   - Drag and drop or click to upload
   - Shows image preview
   - Handles Supabase storage upload
   - Returns public URL
   - Shows upload progress/loading state
   - Remove photo button
   - File validation (size max 5MB, type: jpg, png, webp)
   - Upload to bucket 'ticket-photos' with path: `{user_id}/{timestamp}_{filename}`

## Checkpoint:
- [ ] Can select image file
- [ ] Preview shows
- [ ] Uploads to Supabase storage
- [ ] Returns public URL
- [ ] Remove button works
- [ ] File validation works
- [ ] Commit: "Phase 17: Photo upload component"

---

# 📋 PHASE 18: TICKET SUBMISSION FORM

**Goal:** Build the ticket submission form page.

## Tasks:

1. Create `/app/tickets/new/page.tsx`:
   - Fields: Category (Select), Location (Input), Description (Textarea), Photo (PhotoUpload)
   - Validation: Category, Location (min 3 chars), Description (min 10 chars) required
   - On Submit: Insert into `tickets` table with status 'pending'
   - Create initial record in `ticket_updates` with note='Ticket created'
   - Redirect to `/tickets/{id}` on success
   - Show toast notifications using react-hot-toast

## Checkpoint:
- [ ] Form renders with all fields
- [ ] Validation works
- [ ] Can submit ticket with photo
- [ ] Ticket appears in database
- [ ] Redirects to ticket details
- [ ] Toast notification shows
- [ ] Commit: "Phase 18: Ticket submission form"

---

# 📋 PHASE 19: TICKET HELPER UTILITIES

**Goal:** Create utility functions for ticket operations.

## Tasks:

1. Create `/lib/utils/tickets.ts`:
   - `getTicketsByUser(userId)`: Fetch user's tickets
   - `getTicketById(ticketId)`: Fetch single ticket
   - `createTicket(data)`: Create new ticket + initial update
   - `cancelTicket(ticketId, userId)`: Cancel ticket + create update
   - `getTicketUpdates(ticketId)`: Fetch timeline updates
   - `uploadPhoto(file, userId)`: Upload photo to storage, return URL

## Checkpoint:
- [ ] All functions work correctly
- [ ] No TypeScript errors
- [ ] Commit: "Phase 19: Ticket utilities"

---

# 📋 PHASE 20: MY TICKETS LIST PAGE

**Goal:** Build the page that shows all tickets submitted by the current user.

## Tasks:

1. Create `/app/tickets/page.tsx`:
   - Page title: "My Tickets"
   - Filter tabs: All, Pending, In Progress, Completed, Cancelled
   - Search bar (searches location/description)
   - Sort dropdown: Newest, Oldest
   - List of TicketCard components
   - EmptyState if no tickets
   - Fetch where reporter_id = current user

## Checkpoint:
- [ ] Page renders with title
- [ ] Filter tabs work
- [ ] Search works
- [ ] Sort works
- [ ] Ticket cards show
- [ ] Empty state shows when no tickets
- [ ] Commit: "Phase 20: My tickets list"

---

# 📋 PHASE 21: TICKET CARD AND TIMELINE COMPONENTS

**Goal:** Build the ticket card and timeline components.

## Tasks:

1. Create `/components/tickets/TicketCard.tsx`:
   - Category badge (top-left), Status badge (top-right)
   - Location (bold), Description (2-line clamp)
   - Created date (relative time using date-fns)
   - onClick navigates to `/tickets/{id}`
   - Uses Card component with hover effect

2. Create `/components/tickets/TicketTimeline.tsx`:
   - Vertical timeline UI with left border line
   - Dots for each update
   - Shows: user name, "Changed status from X to Y", note, timestamp
   - Each item: flex gap-4 pb-6

## Checkpoint:
- [ ] TicketCard renders correctly
- [ ] TicketCard click navigates
- [ ] TicketTimeline renders updates
- [ ] Timeline shows status changes and notes
- [ ] Commit: "Phase 21: Ticket card and timeline"

---

# 📋 PHASE 22: TICKET DETAILS PAGE

**Goal:** Build the ticket details page for reporters.

## Tasks:

1. Create `/app/tickets/[id]/page.tsx`:
   - Back button to `/tickets`
   - Header: Ticket ID (first 8 chars + "..."), large Status Badge, Created date
   - Details Card: Category with icon, Location, Description, Photo (clickable for full view)
   - Timeline: Fetch from `ticket_updates` ordered by created_at DESC
   - Show status changes, notes, timestamps
   - Actions: If status is 'pending' and user is reporter, show "Cancel Ticket" button
   - Verify user has access (reporter OR assigned maintenance OR admin)

## Checkpoint:
- [ ] Page renders with ticket details
- [ ] Photo shows and is clickable
   - Photo modal opens with full image
- [ ] Timeline shows all updates
- [ ] Cancel button works (if pending)
- [ ] Access control works
- [ ] Commit: "Phase 22: Ticket details page"

---

# 📋 PHASE 23: MAINTENANCE DASHBOARD PAGE

**Goal:** Build the dashboard page for maintenance personnel.

## Tasks:

1. Create `/app/maintenance/dashboard/page.tsx`:
   - Welcome message
   - 4 Stat Cards: Assigned to Me, Pending (assigned), In Progress, Completed (this week)
   - Recent Assigned Tickets list (last 5)
   - Fetch where assigned_to = current user

## Checkpoint:
- [ ] Dashboard renders
- [ ] Stats show correct counts
- [ ] Recent tickets list shows
- [ ] Commit: "Phase 23: Maintenance dashboard"

---

# 📋 PHASE 24: ASSIGNED TICKETS LIST AND MAINTENANCE TICKET DETAILS

**Goal:** Build the maintenance tickets list and details pages.

## Tasks:

1. Create `/app/maintenance/tickets/page.tsx`:
   - Page title: "Assigned Tickets"
   - List of tickets where assigned_to = current user
   - Filter tabs: All, Pending, In Progress, Completed
   - Sort dropdown: Newest, Oldest
   - Uses TicketCard component
   - EmptyState if no tickets

2. Create `/app/maintenance/tickets/[id]/page.tsx`:
   - Same view as reporter ticket details
   - Action buttons based on status:
     * If status == 'assigned': "Start Work" button
     * If status == 'in_progress': "Mark as Completed" button
     * Otherwise: No action buttons
   - Clicking action buttons opens StatusUpdateModal
   - Verify user has access (assigned_to = current user OR admin)

## Checkpoint:
- [ ] Assigned tickets list renders
- [ ] Filters work
- [ ] Ticket details page renders
- [ ] Action buttons show based on status
- [ ] Commit: "Phase 24: Maintenance tickets"

---

# 📋 PHASE 25: STATUS UPDATE MODAL AND MAINTENANCE HELPERS

**Goal:** Build the status update modal and maintenance utility functions.

## Tasks:

1. Create `/components/tickets/StatusUpdateModal.tsx`:
   - Modal showing Current Status → New Status
   - Textarea for "Add a note/progress update"
   - Confirm button calls update function
   - Cancel button
   - Updates `tickets` status and inserts into `ticket_updates`
   - If new status is 'completed', set completed_at timestamp

2. Create `/lib/utils/maintenance.ts`:
   - `getAssignedTickets(userId)`: Fetch tickets assigned to user
   - `startWork(ticketId, userId, note)`: Change status to 'in_progress' + create update
   - `completeWork(ticketId, userId, note)`: Change status to 'completed' + set completed_at + create update
   - `getMaintenanceStats(userId)`: Calculate stats for dashboard

## Checkpoint:
- [ ] Modal opens and closes
- [ ] Can update status with note
- [ ] Status updates in database
- [ ] Timeline shows update
- [ ] completed_at set when completed
- [ ] Commit: "Phase 25: Status update modal and helpers"

---

# 📋 PHASE 26: ADMIN DASHBOARD PAGE

**Goal:** Build the admin dashboard page.

## Tasks:

1. Create `/app/admin/dashboard/page.tsx`:
   - Welcome message
   - Overview Stats: Total Tickets, Pending, In Progress, Completed, Cancelled, Total Users
   - Charts using recharts:
     * Tickets by Category (bar chart)
     * Tickets by Status (pie chart)
   - Recent Activity Feed (last 10 ticket updates)

## Checkpoint:
- [ ] Dashboard renders
- [ ] Stats show correct counts
- [ ] Charts render
- [ ] Activity feed shows
- [ ] Commit: "Phase 26: Admin dashboard"

---

# 📋 PHASE 27: CHART COMPONENTS

**Goal:** Build reusable chart components using recharts.

## Tasks:

1. Create `/components/charts/SimpleChart.tsx`:
   - Wrapper for recharts
   - Props: type ('bar', 'pie', 'line'), data, title, dataKey, nameKey
   - Responsive sizing
   - Custom colors matching primary palette
   - Tooltip on hover

## Checkpoint:
- [ ] Chart component renders
   - Bar chart works
   - Pie chart works
   - Line chart works
- [ ] Responsive sizing works
- [ ] Commit: "Phase 27: Chart components"

---

# 📋 PHASE 28: ADMIN ALL TICKETS PAGE

**Goal:** Build the admin page to view all tickets.

## Tasks:

1. Create `/app/admin/tickets/page.tsx`:
   - Page title: "All Tickets"
   - Table view (desktop), card view (mobile)
   - Filters: Status, Category, Date Range
   - Search bar
   - Sort: Newest, Oldest, Status
   - Table columns: ID (short), Category, Location, Reporter, Assigned To, Status, Created, Actions
   - Action column: "Assign" button, "View" button
   - Pagination (20 per page)
   - "Export to CSV" button

## Checkpoint:
- [ ] Page renders with all tickets
- [ ] Filters work
- [ ] Search works
- [ ] Table/card view switches on mobile
- [ ] Pagination works
- [ ] Commit: "Phase 28: Admin all tickets"

---

# 📋 PHASE 29: ADMIN TICKET DETAILS AND ASSIGN MODAL

**Goal:** Build the admin ticket details page and assign modal.

## Tasks:

1. Create `/app/admin/tickets/[id]/page.tsx`:
   - Full ticket info
   - "Assign to Personnel" button (opens AssignTicketModal)
   - "Update Status" dropdown
   - "Cancel Ticket" button (with confirmation)
   - "Delete Ticket" button (with confirmation modal)
   - Verify user is admin

2. Create `/components/admin/AssignTicketModal.tsx`:
   - Dropdown of users with role 'maintenance'
   - Optional note textarea
   - Assign button
   - Updates ticket assigned_to and status to 'assigned' (if was 'pending')
   - Creates ticket_update record

3. Create `/components/admin/ConfirmDeleteModal.tsx`:
   - Simple confirmation modal
   - Props: isOpen, onClose, onConfirm, title, message
   - Red danger button for confirm

## Checkpoint:
- [ ] Ticket details page renders
- [ ] Assign modal works
- [ ] Ticket gets assigned
- [ ] Status updates correctly
- [ ] Delete modal works
- [ ] Commit: "Phase 29: Admin ticket details and assign modal"

---

# 📋 PHASE 30: USER MANAGEMENT PAGE

**Goal:** Build the admin user management page.

## Tasks:

1. Create `/app/admin/users/page.tsx`:
   - Page title: "User Management"
   - Table: Name, Email, Role (badge), Tickets Submitted (count), Joined Date, Actions
   - Search bar
   - Filter by role dropdown
   - "Change Role" dropdown for each user

## Checkpoint:
- [ ] Page renders with all users
- [ ] Search works
- [ ] Filter works
- [ ] Can change user role
- [ ] Role updates in database
- [ ] Commit: "Phase 30: User management"

---

# 📋 PHASE 31: ANALYTICS PAGE

**Goal:** Build the admin analytics page.

## Tasks:

1. Create `/app/admin/analytics/page.tsx`:
   - Page title: "Analytics"
   - Date range selector: Last 7 days, 30 days, 90 days, All time
   - Metrics cards:
     * Average resolution time
     * Tickets completed this period
     * Most common category
     * Busiest location
   - Charts:
     * Tickets over time (line chart)
     * Tickets by category (bar chart)
     * Tickets by location (horizontal bar chart)

## Checkpoint:
- [ ] Page renders
- [ ] Date range selector works
- [ ] Metrics calculate correctly
- [ ] Charts render
- [ ] Commit: "Phase 31: Analytics page"

---

# 📋 PHASE 32: ADMIN HELPERS AND CSV EXPORT

**Goal:** Build admin utility functions and CSV export.

## Tasks:

1. Create `/lib/utils/admin.ts`:
   - `getAllTickets(filters)`: Fetch all tickets with filters
   - `getAllUsers()`: Fetch all users with ticket counts
   - `updateUserRole(userId, newRole)`: Update user role
   - `assignTicket(ticketId, userId, note)`: Assign ticket to user + create update
   - `deleteTicket(ticketId)`: Delete ticket (cascades to updates)
   - `getAdminStats()`: Calculate admin dashboard stats
   - `getAnalyticsData(dateRange)`: Calculate analytics data
   - `exportTicketsToCSV(tickets)`: Generate CSV string and trigger download

2. Create `/lib/utils/csv.ts`:
   - `convertTicketsToCSV(tickets)`: Convert array to CSV string
   - `downloadCSV(csvString, filename)`: Trigger browser download
   - Use basic string manipulation (no external library)

## Checkpoint:
- [ ] All helper functions work
- [ ] CSV export downloads file
- [ ] CSV contains correct data
- [ ] Commit: "Phase 32: Admin helpers and CSV"

---

# 📋 PHASE 33: RESPONSIVE DESIGN REVIEW

**Goal:** Review and fix responsive design issues across all pages.

## Tasks:

1. Review all pages on mobile (320px), tablet (768px), desktop (1024px+)
2. Ensure MobileNav doesn't overlap content
3. Ensure tables scroll horizontally on mobile or stack properly
4. Ensure forms are easy to tap (min 44x44px touch targets)
5. Fix any layout issues found

## Checkpoint:
- [ ] All pages render correctly on mobile
- [ ] All pages render correctly on tablet
- [ ] All pages render correctly on desktop
- [ ] No overlapping content
- [ ] Touch targets are adequate
- [ ] Commit: "Phase 33: Responsive design review"

---

# 📋 PHASE 34: EDGE CASES AND ERROR HANDLING

**Goal:** Handle edge cases and improve error handling.

## Tasks:

1. Test and fix:
   - Submit ticket with no photo → should work
   - Photo upload fails → should show error toast
   - Admin deletes ticket → should cascade delete updates
   - All loading states have spinners/skeletons
   - All empty states use EmptyState component
   - Special characters in description → should work
   - Very long description (1000+ chars) → should work
   - Wrong file type upload → should reject with error
   - File too large (>5MB) → should reject with error

## Checkpoint:
- [ ] All edge cases handled
- [ ] Error messages are user-friendly
- [ ] Loading states show correctly
- [ ] Empty states show correctly
- [ ] Commit: "Phase 34: Edge cases and error handling"

---

# 📋 PHASE 35: CODE CLEANUP

**Goal:** Clean up the codebase.

## Tasks:

1. Remove all `console.log` statements
2. Ensure all TypeScript types are strictly defined (no `any`)
3. Ensure all environment variables properly prefixed
4. Check for hardcoded values that should be in constants
5. Ensure no N+1 queries in React components
6. Use Next.js Image component for photos

## Checkpoint:
- [ ] No console.log statements
- [ ] No `any` types
- [ ] No hardcoded values
- [ ] `npm run build` succeeds
- [ ] `npm run lint` succeeds
- [ ] Commit: "Phase 35: Code cleanup"

---

# 📋 PHASE 36: TESTING REPORT

**Goal:** Generate a comprehensive testing report.

## Tasks:

1. Create `/TESTING_REPORT.md`:
   - Test Summary (total tests, passed, failed)
   - Authentication Tests
   - Reporter Flow Tests
   - Maintenance Flow Tests
   - Admin Flow Tests
   - RBAC Tests
   - Integration Tests
   - Quality Metrics Results:
     * Test case pass rate: ___%
     * Data accuracy: ___%
     * Average response time: ___ seconds
     * RBAC compliance: ___%
     * Critical defects: ___
   - Known Issues (if any)
   - Recommendations

## Checkpoint:
- [ ] TESTING_REPORT.md created
- [ ] All sections filled out
- [ ] Quality metrics documented
- [ ] Commit: "Phase 36: Testing report"

---

# 📋 PHASE 37: README DOCUMENTATION

**Goal:** Create comprehensive README documentation.

## Tasks:

1. Update `/README.md`:
   - Project Title: SchoolFix: School Maintenance Request and Tracking System
   - Team Members: Gabriel Baldovino, Ralph Basilio, Paul Hofileña, Keanne Quicoy
   - Course: IS 005 - Introduction to Project Management
   - Section: BSCS/CS41S2
   - Instructor: Ms. Janice Capule
   - Date: October 2026
   - Tech Stack: Next.js 14, Supabase, Tailwind CSS, TypeScript
   - Features list
   - Prerequisites (Node.js 18+, npm, Supabase account)
   - Installation steps:
     * Clone repository
     * Install dependencies
     * Set up Supabase project
     * Run SQL schema
     * Create storage bucket 'ticket-photos'
     * Configure environment variables
     * Run development server
   - Environment variables needed
   - Default test accounts:
     * Admin: admin@schoolfix.com / admin123
     * Maintenance: maintenance@schoolfix.com / maint123
   - Deployment instructions (Vercel)
   - Database backup info

## Checkpoint:
- [ ] README.md complete and accurate
- [ ] All sections present
- [ ] Commit: "Phase 37: README documentation"

---

# 📋 PHASE 38: ENVIRONMENT FILES AND CONFIG

**Goal:** Finalize environment files and configuration.

## Tasks:

1. Verify `.env.example` exists with all required variables
2. Verify `.gitignore` properly excludes:
   - .env.local
   - .env
   - node_modules
   - .next
   - dist
   - .DS_Store
3. Update `next.config.js` (or `next.config.mjs`):
   ```javascript
   module.exports = {
     images: {
       remotePatterns: [
         {
           protocol: 'https',
           hostname: '*.supabase.co',
         },
       ],
     },
   }
   ```

## Checkpoint:
- [ ] .env.example exists
- [ ] .gitignore correct
- [ ] next.config.js allows Supabase images
- [ ] Commit: "Phase 38: Environment and config"

---

# 📋 PHASE 39: SEED DATA SCRIPT

**Goal:** Create a seed data script for demo purposes.

## Tasks:

1. Create `/lib/utils/seed.ts`:
   - Function `seedDemoData()` that creates 5-10 sample tickets
   - Use realistic data:
     * Different categories (AC, electrical, plumbing, furniture)
     * Realistic locations (Room 302, 3rd Floor CR, Laboratory 1)
     * Realistic descriptions
     * Mix of statuses (pending, assigned, in_progress, completed)
     * Placeholder image URLs

2. Create `/app/admin/seed/page.tsx`:
   - Button "Generate Demo Data"
   - Calls seed function
   - Shows success/error toast
   - Protected by admin middleware

## Checkpoint:
- [ ] Seed script exists
- [ ] Can generate demo data
- [ ] Demo data looks realistic
- [ ] Commit: "Phase 39: Seed data script"

---

# 📋 PHASE 40: DEMO INSTRUCTIONS

**Goal:** Create demo instructions for the presentation.

## Tasks:

1. Create `/public/DEMO_INSTRUCTIONS.md`:
   - How to demo the reporter flow (step by step)
   - How to demo the maintenance flow
   - How to demo the admin flow
   - Key features to highlight
   - Troubleshooting common issues
   - Suggested demo order

## Checkpoint:
- [ ] DEMO_INSTRUCTIONS.md created
- [ ] Instructions are clear
- [ ] Commit: "Phase 40: Demo instructions"

---

# 📋 PHASE 41: FINAL VERIFICATION

**Goal:** Final verification before deployment.

## Tasks:

1. Run `npm run build` → ensure ZERO errors
2. Run `npm run lint` → ensure ZERO errors
3. Test entire flow on mobile viewport (Chrome DevTools)
4. Verify all features work:
   - Registration and login
   - Ticket submission with photo
   - Ticket tracking
   - Maintenance workflow
   - Admin dashboard and analytics
   - User management
   - CSV export
5. Verify all documentation exists:
   - README.md
   - TESTING_REPORT.md
   - DEMO_INSTRUCTIONS.md
   - .env.example

## Checkpoint:
- [ ] Build succeeds
- [ ] Lint succeeds
- [ ] All features work
- [ ] All documentation exists
- [ ] Commit: "Phase 41: Final verification"

---

# 📋 PHASE 42: FINAL DEPLOYMENT (MANUAL)

**Goal:** Deploy the application to Vercel.

## This phase is MANUAL - do not use OpenCode

## Steps:

1. **Push to GitHub:**
   ```bash
   git add .
   git commit -m "Phase 42: Final deployment"
   git push origin main
   ```

2. **Deploy to Vercel:**
   - Go to https://vercel.com
   - Click "Add New Project"
   - Import GitHub repository
   - Framework Preset: Next.js
   - Environment Variables: Add these two from .env.local
     * NEXT_PUBLIC_SUPABASE_URL
     * NEXT_PUBLIC_SUPABASE_ANON_KEY  (the publishable/anon key)
     * Do NOT add the secret key (sb_secret_... / SUPABASE_SERVICE_ROLE_KEY). It
       bypasses RLS and is not used by anything in this app.
   - Click "Deploy"
   - Wait 2-3 minutes

3. **Verify Production:**
   - Visit Vercel URL
   - Test login with admin@schoolfix.com / admin123
   - Test login with maintenance@schoolfix.com / maint123
   - Register new student account
   - Submit test ticket
   - Verify photo uploads work
   - Test all three user flows

4. **Run Seed Data (Optional):**
   - Visit /admin/seed
   - Click "Generate Demo Data"

5. **Final Checklist:**
   - [ ] Production URL works
   - [ ] All three user roles can login
   - [ ] Ticket submission works
   - [ ] Photo uploads work
   - [ ] Status updates work
   - [ ] Admin dashboard shows data
   - [ ] Charts render correctly
   - [ ] Responsive design works on mobile
   - [ ] No console errors
   - [ ] CSV export works
   - [ ] All filters and search work

---

## 🎉 PROJECT COMPLETE!

Your SchoolFix application is now:
- ✅ Fully functional
- ✅ Tested and polished
- ✅ Documented
- ✅ Deployed to production
- ✅ Ready for presentation

### 🎓 PRESENTATION TIPS:
1. **Demo the app live** - Show the three user flows
2. **Emphasize the API-first architecture** - Explain how this allows future mobile app development
3. **Highlight strict scope adherence** - You built exactly what was in the proposal
4. **Show the quality metrics** - Reference your TESTING_REPORT.md
5. **Be ready to explain:**
   - How Supabase RLS works
   - How middleware protects routes
   - How the database schema is structured
   - How the ticket lifecycle works
   - Why you chose this tech stack

### 📱 FUTURE MOBILE APP:
When you're ready to build the Android app:
1. Use React Native or Kotlin
2. Connect to the same Supabase backend
3. Reuse the same API endpoints
4. No backend changes needed!

**Good luck with your presentation!** 🚀