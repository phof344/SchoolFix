## Project Analysis

### 1. Tech Stack
| Category | Tech | Notes |
|---|---|---|
| Framework | Next.js 14.2.35 (App Router) + React 18 + TypeScript 5 | Root layout in app/layout.tsx |
| Styling | Tailwind CSS 3.4, PostCSS, lucide-react | tailwind.config.ts |
| Backend/Auth | Supabase (@supabase/supabase-js + @supabase/auth-helpers-nextjs 0.15) | Auth/DB/Storage |
| Libraries | recharts, react-hot-toast, date-fns, zustand | zustand not used anywhere |
| Lint/Config | eslint (next/core-web-vitals + next/typescript), empty next.config.mjs | no rewrites/redirects |

Env: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY.

---

### 2. Main Folders/Files

- pp/: App Router pages/layouts (dashboard/, admin/, maintenance/, login/, register/, tickets/ dirs mostly empty)
- components/: UI primitives (ui/), layouts (MainLayout/Sidebar/MobileNav/Navbar), forms, tickets/cards (duplicate TicketCard), lists, admin/maintenance
- lib/: supabase (client/server), utils (auth implemented; tickets/admin/csv/seed unused), constants, types
- middleware.ts: auth + role-based protection
- supabase/: schema, seed, parts, SQL checks
- Root MDs: README, FEATURES, PROGRESS, roadmap, UI_UX_ROADMAP*, USER_MANUAL, TESTING_REPORT, verification roadmap

---

### 3. What the App Appears to Do
SchoolFix is a maintenance ticketing system with 3 roles (student/teacher/staff reporters, maintenance, admin).
Implemented: login/register, role-based redirects, maintenance dashboard + assigned tickets list, admin user management + analytics. Most reporter/admin ticket workflows exist as components but are not wired to pages.

---

### 4. Obvious Issues
- **Docs vs code:** PROGRESS/TESTING_REPORT claim ticket/admin pages exist and flows pass; they do not (mostly placeholders).
- **Orphaned code:** Many components/utils (MyTicketsList, AdminTicketsList, TicketForm, TicketDetailsClient, etc., plus utils/tickets/admin/csv/seed) are unused. Two TicketCard implementations. uth.ts exports unused createClient() with no args.
- **Nav/UX:** Active path detection uses x-invoke-path/x-matched-path (unreliable in Next 14 App Router); dashboards have nested <main>; login ignores redirectTo; admin seed page is a stub.
- **Empty configs/routes:** next.config.mjs empty; app/api empty; tickets/ and admin/tickets/ mostly .gitkeep.
- **Minor:** README has escape chars; references non-existent npm run typecheck; eslint has one react-hooks warning.

---

### 5. 404s: Missing Pages (Not Connector Issue)
The 404s occur because page files don't exist. There are no rewrites/redirects causing it.

| Nav Link | Target | Status |
|---|---|---|
| My Tickets | /tickets/my | No app/tickets/my/page.tsx |
| Submit Ticket | /tickets/submit | app/tickets/submit/ is empty |
| Assigned Tickets (Sidebar) | /tickets/assigned | No folder/page (real is /maintenance/tickets) |
| All Tickets (Admin) | /tickets/all | No (should be /admin/tickets) |
| Ticket detail | /tickets/[id] | app/tickets/[id]/ is empty |
| Profile (MobileNav) | /profile | No page |

Notes:
- Middleware allows /tickets/* for authenticated users (no redirect) so 404 is from missing route, not auth.
- next.config.mjs has no rewrites. No api routes interfering.
- Components exist but need pages + app/tickets/layout.tsx (since only dashboard/admin/maintenance sections wrap with MainLayout). Also Assigned Tickets should point to /maintenance/tickets.
