# SchoolFix — Project Overview

**Team:** Gabriel Baldovino, Ralph Basilio, Paul Hofileña, Keanne Quicoy
**Course:** IS 005 — Introduction to Project Management
**Live site:** <https://school-fix-eight.vercel.app>
**Repository:** <https://github.com/alchemistUser/SchoolFix>

---

## 1. What SchoolFix is

SchoolFix is a web application for reporting and tracking maintenance problems in a school.
When something breaks — a leaking tap, a flickering light, a broken chair, a projector that won't
turn on — anyone in the school community can report it in under a minute from a phone or a
computer, attach a photo, and then follow the repair until it is finished. Maintenance staff see
every new report in a shared queue, pick up the jobs they can do, and keep the reporter informed
with short progress updates. Administrators oversee the whole process: they see which tickets are
stuck, assign or reassign work, manage user accounts, and look at trends over time.

The problem it addresses is a familiar one. In many schools, maintenance requests travel by word
of mouth, paper slips or chat messages. Reports get lost, the same problem is reported several
times, nobody knows whether anyone is working on it, and there is no record of how long repairs
take. SchoolFix replaces that with a single place where every problem has an owner, a status and a
visible history.

## 2. The people who use it

SchoolFix is built around five roles, which fall into three groups.

**Reporters — students, teachers and staff.** These are the people who notice problems. They can
create an account themselves, submit tickets, follow their own tickets, comment on them, and cancel
a ticket while nobody has started on it yet. They cannot see other people's tickets.

**Maintenance workers.** These are the people who fix things. Their accounts cannot be created by
signing up; only an administrator can issue one. Maintenance workers see a shared queue of open
tickets, claim the ones they will handle, post progress updates while they work, and mark tickets
completed.

**Administrators.** Administrators have a full view of the system. They can see and manage every
ticket, change any ticket's status, assign work to specific people, delete tickets, create
maintenance accounts, change user roles, and review analytics.

Every page in the app adapts to the role of the person signed in: the navigation, the dashboard and
the buttons available on a ticket are all different for a student, a maintenance worker and an
administrator.

## 3. How a ticket moves through the system

The best way to understand SchoolFix is to follow a single ticket from start to finish.

A student notices a leaking tap in a restroom. They open SchoolFix, choose **Submit a ticket**, tap
the *Plumbing* tile, type the location ("Building B, Room 204"), describe the problem, and take a
photo. Before the photo is uploaded, the app shrinks it in the browser — a 4 MB phone photo
typically becomes a few hundred kilobytes — and removes hidden information such as the phone's GPS
location. A confirmation screen shows the new ticket number, and the ticket starts life as
**Pending**.

Every maintenance worker now sees the ticket in the **Open tickets** section of their dashboard,
with the longest-waiting tickets first. One of them opens it and presses **Start work**. That single
action claims the ticket — it becomes theirs and moves to **In Progress** — and the database makes
sure that if two workers press the button at the same moment, only one of them gets it. (An
administrator can also assign a ticket to a specific worker directly, in which case it becomes
**Assigned** first.)

While the repair is underway, the worker posts **progress steps**: *Inspected* when they have looked
at the problem, *Parts ordered* with an expected arrival date, *Waiting / on hold* with a short
reason if they are blocked by something outside their control, and *Scheduled* with a date and time
if the repair has to happen later. Each step appears in the ticket's timeline, and the current step
is shown next to the status everywhere the ticket is listed ("In Progress · Parts ordered · Oct 18").
The student can ask questions in the comments, and the worker can reply there.

When the job is done — at any point, whatever step it is on — the worker presses **Mark completed**.
The ticket's status changes to **Completed**, the completion time is recorded, and the student sees
the whole story in the timeline: who picked it up, every step, every comment, and how long it took.

Throughout, the administrator's dashboard keeps watch. Its **Needs attention** panel flags tickets
that nobody has claimed for over a day, tickets assigned but not started, parts that are overdue,
repairs that missed their scheduled time, and work that has not been updated in several days.
Tickets that are deliberately on hold are not flagged as stuck; they are counted separately.

## 4. Features in more detail

**Tickets and their detail page.** Every ticket has a detail page that shows the category, location,
status, a progress bar (Pending → Assigned → In Progress → Completed), the full uncropped photo with
a full-screen viewer, the description, staff notes, the people involved, key dates including the
time it took to resolve, and an activity timeline. The timeline combines status changes, progress
steps and comments into one readable story, with an icon and a plain-English sentence for each event,
and can be sorted newest-first or oldest-first. Administrators get the same view in a slide-out
panel on the All Tickets page so they can triage without leaving the list.

**Dashboards.** Each role has its own dashboard. Students see a greeting, counts of their tickets
by status, and their recent tickets. Maintenance workers see the open queue, their active work and
how many jobs they completed this week. Administrators see school-wide counts, the Needs attention
panel, an On hold count, user and cancellation totals, and recent tickets. Every number on every
dashboard is clickable and leads to the matching filtered list.

**Lists and filtering.** Ticket lists offer status filter chips with counts, search, sorting, and —
when looking at tickets in progress — a second row of chips to filter by progress step. Filters are
kept in the page address, so a filtered list can be bookmarked or shared. The administrator's table
can be exported to CSV.

**Accounts.** Students, teachers and staff register themselves; the registration form only offers
those three roles, and the database enforces this even if someone tampers with the request.
Maintenance accounts are created by an administrator, who receives a temporary password to pass on;
the worker must choose their own password the first time they sign in. Everyone can change their
name and password on their profile page, and can choose a light, dark or system theme.

**Analytics.** Administrators can see charts of tickets over time, by category and by location, the
average resolution time, the most common category and the busiest location, over the last 7, 30 or
90 days or all time.

## 5. Design and user experience

SchoolFix is designed to be quick and obvious for people who will use it rarely and without
training. The interface uses a consistent set of building blocks — page headers, status badges,
ticket cards, statistic cards, filter chips — so that every page feels like part of the same
product. It works equally well on phones and computers: on a phone, a bottom navigation bar gives
each role its most important pages, and the actions for a ticket stay pinned to the bottom of the
screen. Light and dark themes are supported, with no flash of the wrong theme when a page loads.

Accessibility was treated as a requirement rather than an extra. Controls are reachable and usable
with the keyboard, focus is returned to sensible places when dialogs close, labels and error
messages are connected to their form fields for screen readers, touch targets are at least 44
pixels, colour contrast follows WCAG AA, and animations are reduced for people who ask their device
to minimise motion. Wording was reviewed for consistency: buttons use sentence case, every error
message follows the same pattern, and the app always speaks of "tickets".

## 6. How it is built

SchoolFix is a **Next.js 14** application written in **TypeScript** with **React 18**, styled with
**Tailwind CSS**. Supporting libraries provide icons (Lucide), animation (Framer Motion), charts
(Recharts), date formatting (date-fns) and notifications (react-hot-toast).

All data, accounts and photos live in **Supabase**, which provides a PostgreSQL database, user
authentication and file storage. The application itself holds no data; it reads and writes through
Supabase, and most pages are rendered on the server so that each person only ever receives the data
they are allowed to see. A small piece of code called middleware runs before every page to check
who is signed in, send visitors to the login page when needed, keep each role inside its own area,
and redirect newly created maintenance accounts to the password-change page.

The code is organised by purpose. The `app` folder contains one folder per page (for example
`app/tickets/submit` or `app/admin/users`). The `components` folder holds the reusable interface
pieces, grouped into general UI elements, layout (navigation, theme, user menu), ticket views,
lists, forms, and admin and maintenance tools. The `lib` folder contains shared logic such as
Supabase connections, labels for statuses, categories and progress steps, photo compression, and the
rules that decide which tickets need attention. The `supabase` folder contains the database setup
scripts, migration files for updating an existing database, and a checker that verifies the scripts
are consistent.

## 7. The database and its safety rules

The database is deliberately small. It has three tables: **profiles** (one row per user, holding
their name, email and role), **tickets** (the reports themselves, including status, assignee,
photo, notes, completion time and current progress step) and **ticket_updates** (the history of
each ticket: status changes, progress steps and comments). Twelve indexes keep common lookups fast.

Security is enforced inside the database rather than trusted to the app. **Row level security** is
switched on for every table, with thirteen policies that decide exactly who may read or write each
row — for example, a student can only read their own tickets, and only maintenance staff and
administrators can see the queue. **Triggers** add further protection that row rules alone cannot
express: one creates a profile automatically when someone registers and forces self-registered
roles to student, teacher or staff; another stops anyone but an administrator from changing a role;
another stops reporters from changing anything about a ticket except cancelling it while it is
pending; and another clears a ticket's progress step when it leaves In Progress. Progress steps can
only be posted through a single database function, `post_progress_step`, which checks that the
caller is the assigned worker or an administrator, validates the input, and records the step in one
step so the history and the ticket can never disagree.

Photos are kept in a Supabase storage bucket. Anyone with a photo's link can view it, but each user
can only upload into their own folder.

The one secret in the system, Supabase's secret key, is used for a single purpose — creating
maintenance accounts — and only on the server after confirming that the person asking is an
administrator. It never reaches a browser, and the build fails if any browser-side code ever tries
to use it. Even then, the role itself is set using the administrator's own session, so the
database's role protection still applies.

## 8. Deployment and operations

The live site runs on **Vercel**, which builds the application from the GitHub repository and
runs its server code in Singapore; keeping that region close to the Supabase database's region keeps
pages fast, because each signed-in page talks to the database several times. Every
time new code is pushed to the `main` branch, Vercel rebuilds and publishes it automatically within a
couple of minutes, and any previous version can be restored instantly if something goes wrong. The
production database is a separate Supabase project from the one used during development, so test
data and demo accounts never appear on the live site.

Three settings connect the two services: the Supabase project address and its public key, which the
browser needs and which are safe to expose because the database rules protect the data, and the
secret key, which is stored only on Vercel's servers. Changes to the database are made through
migration files that only add what is missing and are safe to run twice; the original setup scripts
rebuild the tables and must never be run against the live database again.

The full, beginner-friendly deployment and maintenance procedure — including troubleshooting for the
problems met during the first deployment — is documented in `ROADMAP_DEPLOY_VERCEL.md`.

## 9. How the project was developed

The project was built incrementally, with each major piece of work planned in a roadmap document
before any code was written. Each roadmap broke the work into stages and small phases, each with a
clear acceptance check, and every stage ended with the same quality gate: type checking, linting,
the database script checker, a production build, and a visual check in light and dark mode on phone
and desktop sizes.

After the original feature set (reporting, maintenance dashboards, admin tools and analytics) and a
first interface redesign, the later roadmaps added, in order: a much richer ticket detail page and
admin slide-out panel; an app-wide polish covering role-aware navigation, a working theme switcher,
clickable dashboards, consistent components and redesigned entry pages; the shared maintenance
queue; automatic photo compression; the administrator-issued account system; and maintenance
progress steps. Along the way a number of real defects were found and fixed — among them photo
uploads that silently failed because a storage rule was missing, history entries attributed to the
wrong person, dialogs that were trapped behind other elements on phones, and a count of "completed
this week" that counted tickets created rather than finished. Database changes were tested on a
local PostgreSQL server with automated checks before being applied to the real database.

## 10. Limitations and possible next steps

SchoolFix is complete enough for real use, but some gaps remain and are worth knowing about:

- There is no **"Forgot password"** page yet. Passwords can be reset by an administrator through the
  database, but self-service reset would be friendlier for students.
- Email confirmation is turned off so that new users can sign in immediately, which means accounts
  can be registered with any email address. Restricting sign-up to the school's email domain, or
  turning confirmation back on with a proper email sender, would tighten this.
- There are no **notifications**: reporters see progress when they open the app, but are not emailed
  or alerted when their ticket changes.
- On the free Supabase plan, the project is **paused after about a week without activity**, which
  matters during school holidays, and backups are limited; regular CSV exports are recommended.
  Vercel's free plan is intended for personal, non-commercial use, so official adoption by the school
  would call for checking its terms or moving to a paid plan.
- The earlier **social feed** idea was considered and deliberately not built, because showing other
  people's tickets school-wide raises privacy, security and moderation concerns. A safer
  alternative — a "school status" board showing anonymous, non-sensitive open issues with a "me too"
  button to reduce duplicate reports — remains a good candidate for future work.

## 11. Summary

SchoolFix turns an informal, easily lost process into a clear and accountable one. Problems are
reported quickly with a photo, every report has a visible owner and status, maintenance staff can
show their progress, and administrators can see at a glance what is moving and what is stuck. Under
the surface, the database itself enforces who may see and change what, so the system stays safe even
as the interface grows. The project is live, documented, and structured so that new features and
fixes can be added and published in minutes.
