# SCE Digital Library

A responsive digital library frontend for Supaul College of Engineering, Bihar.

## Run locally

Use Node.js 20.19+ or 22.12+ and pnpm.

```sh
pnpm install
pnpm dev
```

Open the address printed by Vite. To check a production build, run `pnpm typecheck` and `pnpm build`. Use `pnpm preview` to serve the build locally.

## Experience

- Full-screen campus photography with a sticky navigation bar and smooth section navigation
- Responsive light and dark themes, saved in local storage
- Smart Book Explorer with featured books, a weekly selection and new arrivals
- Global book search, filters, sorting, detail pages and locally saved books
- Library facilities, staff information and expandable rules
- Searchable, category-filtered directory of 32 supplied resource links
- Local study planner with a three-step outline
- Reduced-motion support, keyboard focus indicators and dialog keyboard navigation

The 42 book records are demo recommendations. They do not represent confirmed library holdings. The study planner uses a local template and does not call an AI model. Saved books and theme preferences remain in the current browser.

## Stack and structure

React, TypeScript, Vite, Tailwind CSS, Framer Motion, GSAP, Lucide and Supabase JS are installed.

```text
public/assets/          College seal, original photograph and optimized hero image
src/App.tsx             Page sections and interactive UI
src/data/library.ts     Facilities, rules and staff
src/data/catalogue-seed.json  Structured demo recommendations
src/pages/Explorer.tsx   Explorer, detail pages and catalogue dashboard
src/lib/catalogue.ts     Catalogue loading and editing
src/data/resources.ts   Supplied resource directory
src/lib/supabase.ts     Shared Supabase client and bucket setting
src/lib/motion.ts       GSAP helper with cleanup
src/styles.css          Theme tokens, responsive layouts and visual styles
```

## Supabase

Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and optionally `VITE_SUPABASE_BUCKET`. Use a browser publishable or anon key. Restart Vite after changing environment values.

The catalogue reads from Supabase when configured and `VITE_SUPABASE_CATALOGUE_ENABLED` is not `false`. Otherwise it uses the bundled demo seed and saves catalogue edits in the current browser. A failed live connection displays an error.

## Smart Book Explorer

Open `/#/explorer` for search, department, semester and subject filters, sorting, saved books and collection views. Individual books have `/#/books/<id>` pages. The `/#/admin` dashboard edits catalogue fields and department and subject associations.

The seed contains six books each for CSE, AI & ML, ECE, EE, Mechanical, Civil, and Mathematics & Computing. The seventh department follows the [Bihar admissions seat matrix](https://bceceboard.bihar.gov.in/pdf_Seat/UGEAC26_SM.pdf). All records begin with `is_demo = true`. Semester, publisher and ISBN remain unverified and empty. No physical copies or circulation quantities are seeded.

Twenty-eight matching cover images were obtained from [Open Library](https://openlibrary.org/). Their source URLs are recorded in the seed JSON. Other books use designed placeholders. The optional `node scripts/fetch-catalogue-covers.mjs` script looks for exact title and first-author matches.

### Database setup and seeding

The schema is in `supabase/migrations/202612290001_catalogue.sql`. It defines books, departments, subjects, many-to-many associations and separate physical copies. The dashboard saves book edits and associations in one database operation.

1. Apply the migration to the intended Supabase PostgreSQL project.
2. Generate and verify the seed with `pnpm seed:catalogue` and `pnpm verify:catalogue`.
3. Apply it through your database migration workflow using `supabase/seed.sql`, or install the PostgreSQL `psql` command and run `pnpm seed:apply` with `DATABASE_URL` set in your environment. To apply the migration first, use `pnpm seed:apply --migrate`.
4. Set the browser project URL and publishable key in `.env.local` as described above, then restart Vite. Live dashboard writes require the connected project to permit the operation for the current session.

The seed uses stable IDs and conflict handling. Reapplying it preserves existing book edits and associations. `supabase/verify-catalogue.sql` reports database demo counts. Availability is calculated only from recorded rows in `book_copies`. A book without copy records displays “Availability not verified.”

## Academic Productivity Suite

Open `/#/study` for the Pomodoro, stopwatch, countdown, study planner, calendar, goals, history and activity charts. The workspace works locally without signing in. Timers use timestamps so elapsed time is recalculated when a background tab resumes. Study totals are grouped by the local date on which each session ends.

Daily reminders and upcoming-event notices appear while the suite is open or when it is revisited. Optional browser notifications require browser permission. The suite does not schedule background notifications after the browser closes.

### Supabase sync

With a configured Supabase client and an existing signed-in session, the suite syncs study sessions and workspace preferences. It keeps a separate local workspace per account and shows sync failures in the header. Guest data stays local.

The adapter expects these existing tables and columns

- `study_sessions` with `id`, `user_id`, `started_at`, `ended_at`, `duration_ms` and `kind`.
- `user_preferences` with `user_id`, `preference_key` and JSON `value`, using a unique pair of `user_id` and `preference_key`.

The `productivity_suite` preference contains tasks, events, goals, timer settings and notices. No Supabase project or signed-in session was available for live verification.

## Contact and request service
The homepage and `/#/contact` share a contact form that inserts into
`contact_messages` through the configured Supabase client. The database generates
the ID, status and timestamp. A test submission was verified in the connected
project. The request management page and email delivery are not implemented.

The catalogue remains on its demo data until its separate schema is deployed and
`VITE_SUPABASE_CATALOGUE_ENABLED` is enabled.

## Deploy to Vercel

Import this repository as a Vite project in Vercel. The included `vercel.json`
sets the install command to `pnpm install --frozen-lockfile`, the build command
to `pnpm build`, and the output directory to `dist`. Use Node.js 22.13+ or 24.x.
Hash-based routes work on static hosting.

Set these environment variables in the Vercel project settings for each
deployment environment.

- `VITE_SUPABASE_URL` — your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — the browser publishable or anon key
- `VITE_SUPABASE_BUCKET` — optional, defaults to `library-resources`
- `VITE_SUPABASE_CATALOGUE_ENABLED` — set to `false` until the catalogue schema is available

Redeploy after changing Vite environment variables. Local `.env` files are
ignored by Git. Never commit private keys or database connection strings.
The contact form requires the existing `contact_messages` table.

## Content notes

Resource URLs and staff details follow the supplied material. The supplied Ethos URL duplicates the University of Leicester link and should be confirmed by the library. The original campus photograph is preserved alongside the smaller hero JPEG.

## Contact

vivekartprofile@gmail.com

Designed & Developed by VIVEK KUMAR

