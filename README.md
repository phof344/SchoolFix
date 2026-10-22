# SchoolFix: School Maintenance Request and Tracking System

**Team Members:** Gabriel Baldovino, Ralph Basilio, Paul Hofileña, Keanne Quicoy  
**Course:** IS 005 - Introduction to Project Management  
**Section:** BSCS/CS41S2  
**Instructor:** Ms. Janice Capule  
**Date:** October 2026

Live site: https://school-fix-eight.vercel.app

## Tech Stack

- Next.js 14.2.35 (App Router)
- TypeScript
- Tailwind CSS
- Supabase (Auth, Database, Storage)
- Recharts
- React Hot Toast
- Vitest and Playwright for tests

## Features

- Role-based access control (Admin, Maintenance, Student/Staff)
- Ticket submission with camera capture, device-camera fallback, or photo upload (photos upload only on submit)
- Ticket lifecycle with progress steps and status history
- Dashboard, analytics, and per-worker workload
- Admin tools: edit, assign, hide, bulk actions, CSV export
- Signed-in status board with "Me too" counts
- In-app notifications for reporters and admins
- Forgot / reset password flow
- Optional signup restriction to school email domains

## Prerequisites

- Node.js 20+
- npm
- Supabase account

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SECRET_KEY` (only needed to create maintenance accounts)
3. Run the SQL in `supabase/schema.sql` on a fresh Supabase project, or apply the
   additive files in `supabase/migrations/` in order to an existing project.
4. Run the dev server: `npm run dev`
5. Open http://localhost:3000

The `ticket-photos` storage bucket and its policies are created by the SQL. Bucket
uploads are limited to 5 MB and JPEG, PNG, or WebP files.

The live camera needs HTTPS (or localhost) and camera permission. When it is
unavailable, the form falls back to the device camera input and normal file upload.

### Camera QA checklist

Run this on a real phone after deploying, once each on Android Chrome and iOS Safari:

- [ ] `Take photo` opens the in-app camera and shows a live preview.
- [ ] Denying camera permission shows an error with working `Device camera` and `Upload photo` actions.
- [ ] `Capture`, `Retake`, and `Use photo` all work; the chosen photo appears in the form.
- [ ] `Device camera` opens the phone's native camera and its photo appears in the form.
- [ ] Front/back switching works when the device exposes more than one camera.
- [ ] Rotating the phone keeps the preview usable and the captured photo is not cropped.
- [ ] Backdrop, Escape, and the close button all stop the camera and close the modal.
- [ ] Backgrounding the app or losing the camera to another app stops the preview and offers `Try again`.
- [ ] Uploading a large photo still compresses it, and submitting the ticket succeeds.

### Signup email domains

Registration accepts any email address until an allowlist is configured. To restrict
it, insert rows into `allowed_email_domains`:

```sql
insert into allowed_email_domains (domain) values ('school.edu');
```

The register form checks the domain and the `handle_new_user()` trigger enforces it.

## Scripts

- `npm run dev` - development server
- `npm run build` - production build
- `npm run lint` - ESLint
- `npx tsc --noEmit` - type check
- `npm run check:sql` - validate the SQL schema and mirrored parts
- `npm test` - unit tests (Vitest)
- `npm run test:e2e` - browser smoke tests (Playwright, needs a running app and env vars)

## Testing

Unit tests cover `lib/utils/attention.ts`, `progressStep.ts`, `csv.ts`, and
`storage.ts`. Playwright smoke tests cover the login, forgot-password, registration,
and status-board entry points.

For end-to-end tests, install browsers once with `npx playwright install chromium`
and make sure `.env.local` points at a non-production Supabase project. Set
`E2E_BASE_URL` to test an already-running deployment instead of starting a dev server.

## Deployment

Deployed on Vercel from `main`. Set the environment variables above in the Vercel
dashboard, and add the production redirect URL under Supabase Auth URL configuration
(`https://school-fix-eight.vercel.app/**`) so password reset emails work.

## Documentation

- `PROJECT_OVERVIEW.md` - system overview
- `leftoff/01_SYSTEM_DOCUMENTATION.md` - architecture and data model
- `leftoff/02_USER_MANUAL.md` - user guide
- `leftoff/03_WHERE_WE_LEFT_OFF.md` - current state and next steps
- `ROADMAP_DEPLOY_VERCEL.md` - deployment notes
