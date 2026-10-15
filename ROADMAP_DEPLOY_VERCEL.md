# Roadmap: Putting SchoolFix on the Internet (Vercel + Supabase)

> **Who this is for:** someone who has never deployed a website before. Every step says
> *where to click* and *what you should see*. Do the stages in order, and tick each box
> `[ ]` → `[x]` as you go.
>
> **Time needed:** about 2–3 hours the first time, spread over Stages 0–6. After that,
> publishing an update takes about 2 minutes (Stage 8).
>
> **Cost:** $0 to start. Both services have free plans. See "Costs and limits" before
> the school relies on it every day.

---

## Part A — Understand the big picture (read once, 10 minutes)

### What you are building

```
   Students / staff / maintenance                      You (the developer)
   on phones and laptops                               on this PC
            │                                                  │
            │ open https://schoolfix-xxxx.vercel.app           │ git push
            ▼                                                  ▼
   ┌──────────────────────┐   pulls code from      ┌──────────────────────┐
   │       VERCEL         │ ◀───────────────────── │       GITHUB         │
   │ runs the Next.js app │                        │ stores your code     │
   │ (pages, buttons,     │                        │ (repo: SchoolFix)    │
   │  server actions)     │                        └──────────────────────┘
   └──────────┬───────────┘
              │ reads/writes data, logins, photos
              ▼
   ┌──────────────────────┐
   │      SUPABASE        │
   │ database (tickets,   │
   │ users), logins,      │
   │ photo storage        │
   └──────────────────────┘
```

- **GitHub** is an online copy of your code. You'll create your own repository for it in Stage 1
  (the project is currently linked to someone else's repo, `opencode001/SchoolFix`, which you don't own).
- **Vercel** takes the code from GitHub, *builds* it (turns it into a fast website) and
  runs it on the internet at a web address. Every time you push new code to GitHub, Vercel
  rebuilds and updates the site automatically.
- **Supabase** is where the data lives: accounts, tickets, comments and photos. Vercel does
  not store any data. It only runs the app, and the app talks to Supabase.

### Words you will see

| Word | Plain meaning |
|---|---|
| **Repository (repo)** | A project folder tracked by git, here or on GitHub. |
| **Commit** | A saved snapshot of your code with a short message ("Add progress steps"). |
| **Push** | Upload your commits from this PC to GitHub. |
| **Deploy / deployment** | Vercel building your code and putting it online. Each push makes a new deployment. |
| **Build** | Turning source code into the runnable website (`npm run build`). If the build fails, nothing goes online. |
| **Production** | The real, live site people use. |
| **Preview deployment** | A test copy Vercel makes for branches other than `main`, with its own temporary URL. |
| **Environment variable (env var)** | A setting the app reads at runtime, such as the Supabase address or a secret key. Locally they live in `.env.local`. On Vercel you type them into the dashboard. They are **never** stored in GitHub. |
| **Domain** | The web address, e.g. `schoolfix-abc.vercel.app` or `fix.yourschool.edu`. |
| **SQL Editor** | Supabase's page where you paste and run database scripts. |
| **RLS (row level security)** | The database rules that decide who can read or change which rows. Already written in `supabase/schema.sql`. |

### The three secrets your app needs

| Name | Where it comes from | Safe to show in a browser? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → **API Keys** (or **Data API**) → *Project URL* | Yes (it's an address) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → **API Keys** → *Publishable key* (`sb_publishable_…`) or legacy *anon* key | Yes. RLS protects the data. |
| `SUPABASE_SECRET_KEY` | Supabase → Project Settings → **API Keys** → *Secret key* (`sb_secret_…`) or legacy *service_role* key | **NO. Never.** It bypasses all security. It only lets admins create maintenance accounts. |

> **Rule:** anything starting with `NEXT_PUBLIC_` is sent to every visitor's browser. That's
> fine for the first two and **disastrous** for the secret key, which is why it has no
> `NEXT_PUBLIC_` prefix. Never rename it.

---

## Part B — The roadmap

### Stage 0 — Accounts and tools (15 minutes)

- [ ] **0.1 GitHub account.** Sign in at <https://github.com>, or create a free account at
  <https://github.com/signup>. Remember your **username**. Your new repository's address will be
  `github.com/YOUR-USERNAME/SchoolFix`.
- [ ] **0.2 Secure it.** GitHub → your picture (top right) → **Settings → Password and
  authentication** → enable **two-factor authentication**. GitHub requires it for many
  accounts anyway, and it protects your code.
- [ ] **0.3 Vercel account.** Go to <https://vercel.com/signup>, choose **Hobby**, and click
  **Continue with GitHub**. Approve the permissions. This links Vercel to your GitHub.
- [ ] **0.4 Supabase account.** You already have one (the app works locally). Sign in at
  <https://supabase.com/dashboard>.
- [ ] **0.5 A password manager or a safe place to store secrets.** You'll create a strong
  database password and an admin password. Don't save them in a text file on the Desktop.

**Done when:** you can sign in to GitHub, Vercel and Supabase.

---

### Stage 1 — Put the code in your own GitHub repository (30–40 minutes)

**Why this stage exists:** this project is currently linked to
`https://github.com/opencode001/SchoolFix`, a repository on **someone else's GitHub account**
(probably whoever created the starting code). You can't publish from a repo you don't own, so
you'll create a new, empty repository on **your** account and point the project at it. Your full
history (109+ saved commits) comes along. Nothing is lost.

Also, **116 changed files on this PC are not saved in git yet** (everything built in this
session). Vercel only sees what's on GitHub.

> All commands below are typed in the **terminal, inside the project folder**
> (`C:\Users\Pololoers\Desktop\New folder\projman`). In VS Code: **Terminal → New Terminal**.

- [ ] **1.1 Make sure the app builds.**
  ```bash
  npm run build
  ```
  The end of the output must say **`✓ Compiled successfully`** with no `Failed to compile`.
  Warnings are OK. (Vercel runs this exact command. If it fails here, it will fail there too.)

- [ ] **1.2 Confirm your secrets will NOT be uploaded.**
  ```bash
  git status --short
  ```
  The list must **not** include `.env.local`. (It's excluded by `.gitignore`. If you ever see it
  in the list, stop and ask for help.)

- [ ] **1.3 Check that no secret is hiding in the old history.** Your whole history is about to be
  copied to the new repo, so check it **before** uploading:
  ```bash
  git log -p --all -S "sb_secret_" --oneline
  ```
  ```bash
  git log -p --all -S "service_role" --oneline
  ```
  Results that only show those words inside **comments or instructions** (e.g. in `.env.example` or
  `supabase/seed.sql`) are fine. If either shows a **real key value** (a long random string), treat that
  key as leaked: in Supabase go to **Project Settings → API Keys** and **roll/regenerate** it
  before continuing, then put the new one in your `.env.local`.

- [ ] **1.4 Save everything as commits.** Either ask Claude to "commit everything, one commit per
  feature", or do it yourself:
  ```bash
  git add -A
  ```
  ```bash
  git commit -m "Ticket redesign, UI polish, accounts, progress steps"
  ```
  Afterwards `git status --short` should print nothing (everything is saved).

- [ ] **1.5 (Optional) Put your own name on future commits.** New commits are signed with the
  name already configured on this PC. To use yours:
  ```bash
  git config --global user.name "Your Name"
  ```
  ```bash
  git config --global user.email "your-github-email@example.com"
  ```
  *Privacy tip:* commit emails are visible to anyone who can see the repo. GitHub can give you a
  private address. Go to **github.com → Settings → Emails**, tick **Keep my email addresses private**,
  and use the `…@users.noreply.github.com` address it shows. This only affects **new** commits.

- [ ] **1.6 Create your new, empty repository on GitHub.**
  1. Sign in at <https://github.com>. Top-right **+** → **New repository**.
  2. **Owner:** your account. **Repository name:** `SchoolFix` (or any name, without spaces).
  3. **Description:** optional, e.g. *School maintenance ticket system*.
  4. Choose **Private** (recommended: only you, and people you invite, can see the code).
  5. **Leave all of these UNTICKED / set to "None":** *Add a README file*, *Add .gitignore*,
     *Choose a license*. The repo must be **completely empty**, or the upload in 1.8 is rejected.
  6. Click **Create repository**.
  7. On the next page, find the HTTPS address. It looks like
     `https://github.com/YOUR-USERNAME/SchoolFix.git`. Click the copy button next to it.

- [ ] **1.7 Point the project at your new repository.** First see where it points now:
  ```bash
  git remote -v
  ```
  You'll see `origin  https://github.com/opencode001/SchoolFix.git` (twice). Replace it with
  **your** address from 1.6 (paste yours in place of the example):
  ```bash
  git remote set-url origin https://github.com/YOUR-USERNAME/SchoolFix.git
  ```
  Check it changed:
  ```bash
  git remote -v
  ```
  Both lines should now show **your** username. *(This only changes where uploads go. It doesn't
  touch your files, and nothing is sent to the old repository.)*

- [ ] **1.8 Upload everything.**
  ```bash
  git push -u origin main
  ```
  - The first time, a **browser window or a "Connect to GitHub" box** opens (Git Credential Manager).
    Choose **Sign in with your browser**, sign in to **your** GitHub account, and click **Authorize**.
  - It takes a few seconds and ends with something like `branch 'main' set up to track 'origin/main'`.
  - `-u` is only needed this once. Afterwards, plain `git push` is enough.
  - Errors? See the **"Uploading to GitHub"** rows in Part C.

- [ ] **1.9 Check it on GitHub.** Refresh your repository page. You should see:
  - your folders (`app`, `components`, `supabase`, …) and files like `package.json`,
  - your latest commit message at the top,
  - **no** `.env.local` file anywhere in the list.

**Done when:** your own `github.com/YOUR-USERNAME/SchoolFix` shows the project, without `.env.local`.

> **Later (Stage 4):** when Vercel asks which repository to import, pick **your** `SchoolFix`,
> not `opencode001/SchoolFix`.

---

### Stage 2 — Decide: reuse your current Supabase project, or make a fresh one?

| | **A. Fresh production project (recommended)** | **B. Reuse the project you've been testing with** |
|---|---|---|
| Data | Starts empty and clean | Keeps all your test tickets, test users and demo passwords |
| Setup | Run the setup scripts once (Stage 3) | Must run every migration you skipped (progress steps, photo upload rule…) |
| Safety | Test accounts like `admin123` never exist in production | You **must** change or delete the demo accounts |
| Testing later | You can keep the old project for experiments | Experiments happen on the live data |

**Recommendation: A.** It avoids the "progress function is still false" type of problem,
because `supabase/schema.sql` already contains **everything** (progress steps, storage rules,
comment rules).

- [ ] **2.1 Decide A or B.** If **B**, skip to Stage 3.6 and make sure every check there says `true`.

---

### Stage 3 — Set up the production database in Supabase (30–40 minutes)

*(Option A. Fresh project.)*

- [ ] **3.1 Create the project.** Supabase dashboard → **New project**.
  - **Name:** `schoolfix-production`
  - **Database password:** click **Generate a password**, then **copy it into your password manager now**.
  - **Region:** pick the one **closest to your school** (for example *Southeast Asia (Singapore)* if
    you're in the Philippines). Remember it, because Stage 5.5 uses it.
  - **Plan:** Free. Click **Create new project** and wait 1–2 minutes until it says the project is ready.

- [ ] **3.2 Turn off "Confirm email" (matches how the app works today).**
  **Authentication → Sign In / Providers → Email** → switch **Confirm email** OFF → **Save**.
  - *Why:* the Register page tells people "Account created. You can sign in now." With confirmation
    ON, they couldn't sign in until they clicked an email link, and Supabase's built-in email
    sender only allows a few emails per hour.
  - *Trade-off:* anyone can register with any email address, even one they don't own. Admins can
    see and fix roles in **Users**. If this matters to the school, ask Claude later to add
    email confirmation or restrict sign-up to the school's email domain.

- [ ] **3.3 Run the setup scripts, in order.** Open **SQL Editor** → **New query**. For **each** file
  below, open it from this project in VS Code, copy **all** of it, paste it into the editor
  (replacing what's there), click **Run**, and check the result before moving on:

  | Order | File | You should see |
  |---|---|---|
  | 0 | `supabase/parts/00-preflight.sql` | `PREFLIGHT PASSED` and a one-row report |
  | 1 | `supabase/parts/01-tables.sql` | Success, no rows |
  | 2 | `supabase/parts/02-functions.sql` | Success |
  | 3 | `supabase/parts/03-rls.sql` | Success |
  | 4 | `supabase/parts/04-triggers.sql` | Success |
  | 5 | `supabase/parts/05-grants-bucket.sql` | Success (creates the `ticket-photos` storage bucket + upload rules) |
  | 6 | `supabase/parts/06-verify.sql` | A small table: **tables 3, policies 13, indexes 12, rls_enabled 3** |

  - A red `ERROR:` means **stop**. Every file runs as one unit, so nothing from that file was applied. Copy the
    error message and ask for help. Don't continue to the next file.
  - **Don't** run `supabase/migrations/…` on a fresh project. The parts already include it.
  - **Don't** run `supabase/seed.sql` in production. It's for demo accounts with weak passwords.

- [ ] **3.4 Create your real admin account.**
  1. **Authentication → Users → Add user → Create new user.**
  2. Enter **your real email** and a **strong password** (save it in the password manager).
     Tick **Auto Confirm User**. Click **Create user**.
  3. SQL Editor → New query → paste this, **with your email**, → Run:
     ```sql
     UPDATE public.profiles SET role = 'admin', full_name = 'Your Name'
     WHERE email = 'you@yourschool.edu';
     ```
     It should say `UPDATE 1`. (`UPDATE 0` means the email didn't match. Check spelling and
     capitals.)

- [ ] **3.5 Copy your keys (keep this tab open for Stage 4).** **Project Settings → API Keys**:
  - *Project URL* → for `NEXT_PUBLIC_SUPABASE_URL`
  - *Publishable key* (`sb_publishable_…`) → for `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - *Secret key* (`sb_secret_…`, click **Reveal**) → for `SUPABASE_SECRET_KEY`

- [ ] **3.6 Health check (every option).** SQL Editor → New query → Run:
  ```sql
  SELECT 'progress function' AS item, count(*) > 0 AS ok FROM pg_proc WHERE proname = 'post_progress_step'
  UNION ALL SELECT 'comment rule', count(*) > 0 FROM pg_policies WHERE policyname = 'Participants can add comments'
  UNION ALL SELECT 'photo upload rule', count(*) > 0 FROM pg_policies WHERE policyname = 'Users can upload ticket photos to their folder'
  UNION ALL SELECT 'photo bucket', count(*) > 0 FROM storage.buckets WHERE id = 'ticket-photos'
  UNION ALL SELECT 'an admin exists', count(*) > 0 FROM public.profiles WHERE role = 'admin';
  ```
  **All five must say `true`.** If one is `false`:
  - *progress function / comment rule* → run `supabase/migrations/2026-10-progress-steps.sql`
  - *photo upload rule / photo bucket* → re-run `supabase/parts/05-grants-bucket.sql`
  - *an admin exists* → redo 3.4

**Done when:** all five checks are `true`.

---

### Stage 4 — Create the site on Vercel (15 minutes)

- [ ] **4.1 Import the repo.** Vercel dashboard → **Add New…** → **Project** → find **your**
  **SchoolFix** (under your username, *not* `opencode001`) → **Import**. (Not listed? Click **Adjust GitHub App Permissions** and give Vercel access
  to that repo.)
- [ ] **4.2 Check the settings Vercel guessed.** On the *Configure Project* screen:
  - **Framework Preset:** `Next.js` (auto-detected)
  - **Root Directory:** `./` (leave as is)
  - **Build and Output Settings:** leave everything default
- [ ] **4.3 Add the environment variables BEFORE the first deploy.** Expand **Environment
  Variables** and add three, one at a time (Key on the left, Value on the right, **Add**):

  | Key | Value | Notes |
  |---|---|---|
  | `NEXT_PUBLIC_SUPABASE_URL` | your Project URL, **exactly** `https://<ref>.supabase.co` | no quotes, **nothing after `.co`**. Not the "REST URL" (`…/rest/v1/`) |
  | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your publishable key | |
  | `SUPABASE_SECRET_KEY` | your secret key | after the first deploy, open it in **Settings → Environment Variables** and mark it **Sensitive** if offered |

  - Paste values **exactly**, with no spaces before or after.
  - **Variable type:** newer Vercel asks whether a variable is **Secret/Sensitive** or **Config**.
    The two `NEXT_PUBLIC_…` variables are meant to be public, so choose **Config**. If you
    mark them secret, Vercel shows a red warning (*"Remove the public framework prefix…"*). **Don't**
    remove the prefix, because the login page needs it. `SUPABASE_SECRET_KEY` is **Secret/Sensitive**.
  - **You can't change a variable's type or environments after creating it.** To change
    either, delete the variable and add it again, then redeploy.
  - **Where they live in newer Vercel:** **Settings → Environments → Production →
    Environment Variables** (there's no separate "Environment Variables" item in Settings).
  - *Why before?* `next.config.mjs` reads the Supabase URL **while building** to allow photos from
    your storage bucket. If it's missing during the build, photos won't load until you redeploy.
- [ ] **4.4 Click Deploy.** You'll see the build log scroll by. It takes about 1–3 minutes. When it finishes
  you'll see **Congratulations!** and a preview image of the landing page.
  - **Build failed?** Click into the deployment → **Building** logs. Scroll to the first red
    line. The most common causes and fixes are in Part C.
- [ ] **4.5 Note your address.** It looks like `https://schoolfix-xxxx.vercel.app`. You can find it
  under **Domains** on the project page. **This permanent address never changes.** Each deploy or
  redeploy *also* gets a one-off address like `school-1d0feomuk-yourname.vercel.app`. Ignore those
  and always share and configure the permanent one.
- [ ] **4.6 Check which Supabase project the site uses (optional).** The Supabase address is
  public, so it can be found in the site's code. If sign-in fails with *"Invalid path specified in
  request URL"*, the address has something after `.co` (see Part C).

**Done when:** opening the address shows the SchoolFix landing page.

---

### Stage 5 — Connect the two services properly (10 minutes)

- [ ] **5.1 Tell Supabase your site's address.** Supabase → **Authentication → URL Configuration**:
  - **Site URL:** `https://schoolfix-xxxx.vercel.app` (your address from 4.5)
  - **Redirect URLs:** add `https://schoolfix-xxxx.vercel.app/**`, and `http://localhost:3000/**`
    if you use the same project for local testing.
  - **Save.** (This matters for any email links Supabase sends, like confirmations or resets.)
- [ ] **5.2 Mark the secret key Sensitive.** Vercel project → **Settings → Environment
  Variables** → `SUPABASE_SECRET_KEY` → edit → enable **Sensitive** if offered. Scope it to
  **Production** only, so preview copies of the site can't create accounts in your real database.
- [ ] **5.3 Redeploy after changing any variable.** Variables are read during the build, so changes
  only apply to *new* deployments: **Deployments** → newest one → **⋯** → **Redeploy**.
- [ ] **5.4 (Optional) Your own web address.** If the school has a domain (e.g. `fix.myschool.edu`):
  Vercel → **Settings → Domains → Add**, then follow the DNS instructions Vercel shows
  (usually adding one CNAME record wherever the school manages its domain). Afterwards, repeat 5.1 with
  the new address.
- [ ] **5.5 Put the app next to the database (speed).** Every page checks your login with
  Supabase, so distance matters. Vercel → **Settings → Functions → Function Region** → pick
  the region **closest to your Supabase region** (from 3.1) → **Save** → redeploy (5.3).

**Done when:** Supabase's Site URL shows your Vercel address and the site has been redeployed.

---

### Stage 6 — Test the live site, step by step (30 minutes)

Use **three browsers or private windows** so you can be three people at once. Tick each
item only when it works **on the live address**, not localhost.

**As a student (register a new test account)**
- [ ] 6.1 Landing page loads. **Create account** → register as *Student* → you land on the dashboard.
- [ ] 6.2 **Submit a ticket** with a **phone photo** → "Photo optimized: … → …" appears → submit →
  success screen → **View ticket** shows the photo.
- [ ] 6.3 Click the photo → full-screen viewer opens.
- [ ] 6.4 Post a comment on the ticket.
- [ ] 6.5 Profile → change your name → it updates in the top bar. Switch theme to Dark and back.

**As admin (your account from 3.4)**
- [ ] 6.6 Admin dashboard shows the student's ticket. **Needs attention** is empty (the ticket is new).
- [ ] 6.7 **Users → Add maintenance account** → create one → copy the sign-in details.
  - *"Account creation isn't set up yet"* → `SUPABASE_SECRET_KEY` is missing or wrong (Stage 4.3/5.3).

**As the new maintenance worker (in another private window)**
- [ ] 6.8 Sign in with the temporary password → you're sent to **Choose your password** → set it.
- [ ] 6.9 Maintenance dashboard shows the student's ticket under **Open tickets** → open it →
  **Start work**.
- [ ] 6.10 **Post update** → *Inspected*, then *Parts ordered* (with a date), then *Waiting / on hold*
  (with a reason) → each appears in the timeline.
  - *"Progress updates aren't set up yet"* → Stage 3.6 check failed. Run the migration.
- [ ] 6.11 **Mark completed.**

**Back as the student**
- [ ] 6.12 The ticket shows **Completed**, and the timeline shows every step and the comment.

**On a real phone**
- [ ] 6.13 Open the address on a phone. The bottom navigation shows, pages fit without sideways
  scrolling, and taking a photo with the camera works.

**Done when:** all 13 pass. Delete the test student/worker afterwards if you like
(Supabase → Authentication → Users → ⋯ → Delete user).

---

### Stage 7 — Go live safely (20 minutes)

- [ ] **7.1 No demo accounts in production.** Supabase → **Authentication → Users**: there
  must be no `admin@schoolfix.com` / `maintenance@schoolfix.com` (they have published passwords).
  If you used Option B, **delete them** or change their passwords.
- [ ] **7.2 Secret key only in Vercel.** It's in Vercel's environment variables and your local `.env.local`, and nowhere else:
  not in GitHub, chat messages, screenshots or documents.
- [ ] **7.3 Turn on 2-step login** for your GitHub, Vercel and Supabase accounts (each has it
  under account/security settings). Anyone who gets into these accounts controls the site.
- [ ] **7.4 Know the free-plan catch (important for a school).** Supabase **pauses free projects
  after a period of no activity** (currently about a week). During school holidays the site
  could be "asleep" when people come back. Restore it from the Supabase dashboard
  (**Restore project**), or use the Pro plan for a site the school depends on.
- [ ] **7.5 Backups.** Free plans have limited backup options. Before term starts and every few weeks,
  export important data: Supabase → **Table Editor** → `tickets` → **Export to CSV** (and the
  same for `profiles`). In the app, **All tickets → Export CSV** also works.
- [ ] **7.6 Write down "who to call".** A short note for the school: the site address, who the
  admin is, and the GitHub / Vercel / Supabase account owners. The **Forgot password** section
  in Part C applies until a reset feature exists.
- [ ] **7.7 Share the address** with students and staff. Create the real maintenance accounts
  from **Users → Add maintenance account**.

---

### Stage 8 — Updating the site later (every time)

**Normal code change**
1. Make and test the change locally (`npm run dev`).
2. Run `npm run build` and make sure it compiles.
3. Commit and push:
   ```bash
   git add -A
   ```
   ```bash
   git commit -m "Describe the change"
   ```
   ```bash
   git push origin main
   ```
4. Vercel deploys automatically in about 2 minutes. Watch it under the project's **Deployments** tab.

**A change that also needs the database changed** (a new file in `supabase/migrations/`)
1. **First** run the migration in Supabase's SQL Editor (production project).
2. **Then** push the code. *(Code that expects a new database function will show errors if the
   database isn't ready yet. That's what "Progress updates aren't set up yet" was.)*
3. Never run `schema.sql` or `parts/01-tables.sql` on production again. They **delete all
   tables and data**. Only migration files are for updating an existing database.

**Something broke after a deploy?** Vercel → **Deployments** → find the last good one → **⋯** →
**Promote to Production** (also called *Instant Rollback*). The old version is live again within
seconds while you fix the problem. (This doesn't undo database changes.)

**Try changes before they go live (optional):** push to a different branch
(`git checkout -b try-something`, then push). Vercel gives it its own preview address and
leaves the real site untouched. Note that previews talk to whichever Supabase project their variables
point to.

---

## Part C — Troubleshooting

| What you see | Likely cause | Fix |
|---|---|---|
| **Uploading to GitHub:** `remote: Repository not found` | Typo in the address from 1.7, or you signed in to a different GitHub account | `git remote -v` to check the address. To sign in again on Windows: **Credential Manager → Windows Credentials** → remove the `git:https://github.com` entry → push again |
| **Uploading to GitHub:** `! [rejected] main -> main (fetch first)` | The new repo isn't empty (it was created with a README/.gitignore/license) | Easiest: delete that GitHub repo (**Settings → Danger Zone → Delete**), create it again **empty** (1.6), push again |
| **Uploading to GitHub:** `File … exceeds GitHub's file size limit of 100.00 MB` / `GH001: Large files detected` | An old commit contains a huge file (here: runaway copies of `PROGRESS.md`, up to 1.9 GB) | **What we did:** uploaded a fresh single-commit snapshot of the current files (`git checkout --orphan fresh-main`, commit, rename it to `main`, push). Full history is kept locally on branch `old-history`. Alternative: strip the file from history with `git filter-branch`, which rewrites commits |
| **Uploading to GitHub:** `Permission to opencode001/SchoolFix.git denied` | The project still points at the old repo | Do step 1.7, then push again |
| **Uploading to GitHub:** `src refspec main does not match any` | Nothing committed yet, or your branch has another name | Do step 1.4. `git branch --show-current` shows the branch name. Use it instead of `main` |
| Build fails: `Missing environment variable: NEXT_PUBLIC_SUPABASE_URL` | Variable not added, or added only to *Preview* | Settings → Environment Variables → add for **Production** → Redeploy |
| Build fails: `Type error` / `Failed to compile` | Code error that also fails locally | Run `npm run build` locally, fix the error, push again |
| Site loads but **sign-in fails** ("Invalid API key", "Failed to fetch") | Wrong/old key or URL pasted, extra space, or the URL has a trailing `/` | Re-copy from Supabase API Keys → fix in Vercel → **Redeploy** |
| Sign-in fails: **"Invalid path specified in request URL"** | `NEXT_PUBLIC_SUPABASE_URL` has a path on the end (e.g. `…supabase.co/rest/v1/`, copied from the REST URL field) | Delete the variable, re-add it as **Config** with only `https://<ref>.supabase.co`, then **Redeploy** |
| Red warning: "Remove the public framework prefix to keep this value private…" | A `NEXT_PUBLIC_` variable was created as Secret/Sensitive | Keep the name. Delete and re-create it as **Config**. Then redeploy |
| Can't change a variable's environments or type (greyed out) | Vercel locks these after creation | Delete the variable and add it again with the right settings, then redeploy |
| **"Invalid login credentials"** for an account made in the dashboard | Wrong password, or the user was created in a different Supabase project | Check the dashboard address contains your production project ref. Reset the password with the SQL in **Forgot password** below |
| Sign-in works locally but not live, or redirects in a loop | Supabase Site URL still `localhost` | Stage 5.1 |
| **Photos don't show** on tickets (broken image) | Site was built before `NEXT_PUBLIC_SUPABASE_URL` existed | Redeploy (5.3) |
| "Could not upload the photo…" | Storage upload rule missing | Stage 3.6 → re-run `parts/05-grants-bucket.sql` |
| "Progress updates aren't set up yet" | `post_progress_step` function missing | Run `supabase/migrations/2026-10-progress-steps.sql`, then `NOTIFY pgrst, 'reload schema';` |
| "Account creation isn't set up yet" | `SUPABASE_SECRET_KEY` missing in **Production**, or not redeployed | Stage 4.3 / 5.2 / 5.3 |
| Students "Could not post comment" | Comment rule missing | Run the progress-steps migration (it includes the comment rules) |
| Everything is slow (2–3 s per page) | Vercel functions far from Supabase | Stage 5.5 |
| Site shows errors after school holidays | Supabase free project paused | Supabase dashboard → **Restore project** (7.4) |
| A page shows "Application error" | A crash at runtime | Vercel → project → **Logs** (Runtime). The red lines say what failed. Supabase → **Logs** shows database errors. |

**Forgot password (no reset feature in the app yet):**
- *A maintenance worker:* there is no self-service reset yet. In Supabase → Authentication → Users,
  delete the user, then the admin re-creates them with **Add maintenance account**. (Their old tickets stay;
  reassign them from All tickets.) Or ask Claude to build a "Forgot password" page.
- *Anyone, including you (the admin):* set a new password with SQL (Supabase → SQL Editor):
  ```sql
  UPDATE auth.users
  SET encrypted_password = extensions.crypt('NewStrongPassword', extensions.gen_salt('bf')),
      email_confirmed_at = COALESCE(email_confirmed_at, now())
  WHERE email = 'person@example.com';
  ```
  It should say `1 row affected`. Clear the editor afterwards so the password doesn't stay in the
  query history, and give the person the new password privately.

---

## Costs and limits (check current prices before relying on these)

| Service | Free plan is fine for | Consider paying when |
|---|---|---|
| **Vercel Hobby** | Trying it out, personal/student projects | The school uses it officially. Vercel's Hobby plan is meant for **personal, non-commercial** use, so read their terms. The **Pro** plan (paid per month) is for team/organisation use. Also consider it if you hit traffic or image-optimisation limits shown under **Usage**. |
| **Supabase Free** | A pilot with a few classes | The school depends on it daily: Pro removes the inactivity pause and adds proper backups. Also when storage (photos) approaches the free limit. Photos are compressed to about 150–400 KB each, so roughly 1 GB holds thousands. |

Check usage any time: Vercel → project → **Usage**; Supabase → **Project Settings → Usage**
(or the project home page).

---

## Final checklist

- [ ] Code is in **your own** GitHub repo (private), committed and pushed. `.env.local` was never uploaded.
- [ ] Production Supabase project created, 7 setup scripts run, health check all `true`.
- [ ] Real admin account exists. No demo accounts in production.
- [ ] Vercel project has the 3 variables (secret key Sensitive and Production-only), and was redeployed after any change.
- [ ] Supabase Site URL = your Vercel address. Function region is close to the database.
- [ ] All 13 live tests in Stage 6 pass, including on a real phone.
- [ ] 2-step login on GitHub, Vercel and Supabase. A backup/export routine is planned.
- [ ] You know how to update (Stage 8) and how to roll back (Instant Rollback).
