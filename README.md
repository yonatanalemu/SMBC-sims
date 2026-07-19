# SMBC Student Information Management System — Framework

This is the working skeleton: auth, RBAC, department scoping, credential
issuance (Admin → staff, Registrar → students), exam approval, grades, and
Chapa payments (incl. Finance manual reconciliation). No UI polish yet —
functionality first, per plan.

## Backend setup

```
cd backend
cp .env.example .env      # fill in DATABASE_URL (Railway Postgres connection string), JWT secrets, Chapa keys
npm install
npm run prisma:migrate    # creates tables from prisma/schema.prisma
npm run dev                # starts on http://localhost:4000
```

Seed at least one Admin user manually the first time (via `prisma studio`
or a one-off script) — every other account is created through the app
from there (Admin creates staff, Registrar creates students).

## Frontend setup

```
cd frontend
npm install
npm run dev                # starts on http://localhost:5173
```

Create a `.env` with `VITE_API_URL=http://localhost:4000` (or your deployed
backend URL) if it's not on localhost:4000.

## What's wired up
- JWT login/refresh, forced password change on first login (`mustChangePassword`)
- Admin: create Registrar/Dept Head/Teacher + auto-generate username/temp password, manage departments, manage courses
- Registrar: register students + auto-generate their username/temp password, view student list, **view/download approved grades only — no edit access exists on this data**
- Department scoping middleware — Teacher/Dept Head/Student calls are rejected outside their own department
- Exam workflow: teacher submits → pending → dept_head/admin approves/rejects, with a working UI on both sides
- **Grade approval workflow** (new): teacher submits/edits a grade → always resets to `pending` → Dept Head approves/rejects → only then is it visible to the Registrar (as a CSV download) or the student. This closes the gap where a teacher's entry went straight into the record with no checkpoint.
- **Course-teacher assignment** (new): every `Course` has one assigned teacher (set by Admin when creating the course, or reassigned via `PATCH /courses/:id/teacher`). A teacher can only submit exams or grades for courses they're assigned to — not just any course in their department. This means a student's grades are always traceable to the specific teacher who entered them, not "someone in that department." Each grade also stores `teacherId` directly for a clean audit trail even if a course is reassigned later.
- **Payments** (revised): Chapa initialize (placeholder — see below) + webhook (signature-verified) for the real payment channel. Finance no longer records cash/bank line items — the school doesn't accept physical payment — instead Finance sees every student's payment status and can mark Paid/Unpaid directly as a reconciliation override (waivers, delayed settlements, webhook misses), with an optional note.
- Frontend: login screen with branding, role-based routing, functional dashboards for all six roles:
  - **Admin** — department CRUD, course CRUD, staff account creation with credential display
  - **Registrar** — student registration with credential display, student list with department filter, approved-grades CSV download
  - **Teacher** — exam submission, exam status list, grade entry (always routes through Dept Head approval)
  - **Dept Head** — pending grade approvals, pending exam approvals, exam history — all department-scoped
  - **Finance** — full student list with payment status, Mark Paid/Unpaid toggle with optional note
  - **Student** — Chapa payment trigger, payment history, approved grades only

## Not built yet (next passes)
- Real email/SMS delivery of generated credentials (currently shown once in the UI after creation — TODO markers left in `admin.routes.js` / `registrar.routes.js`)
- Actual Chapa `initialize` API call (still stubbed — the student dashboard creates a `Payment` record and shows a placeholder message instead of redirecting to a real Chapa checkout page — TODO marker in `payment.routes.js`)
- Timetable upload/viewing
- File upload for exams (currently a plain text/URL field, no real file storage wired in)
- A rejection-reason field on grades/exams so teachers know why something bounced back
- A real student-course enrollment table — right now a teacher's "students" list for grading is their whole department (there's no per-course roster yet), so nothing stops them opening the grade form for a department student not actually in their class. Worth adding once real course rosters exist.

## First login (bootstrapping)
There's no account until you seed one:
```
cd backend
npm run seed
```
This creates `admin-01` with a temp password (printed to the console, or set
`SEED_ADMIN_PASSWORD` in `.env` to choose it yourself). Log in as that Admin,
change the password, then use the Admin dashboard to create Registrar/Dept
Head/Teacher accounts, and Registrar to create Students — no more manual DB
work needed after this.

## Deploying to Railway
1. Push this repo to GitHub.
2. Create a Railway project → add a **PostgreSQL** service → copy its connection string into the backend's `DATABASE_URL`.
3. Add a second Railway service pointing at `/backend` (it will pick up `backend/railway.json`), set the env vars from `.env.example`. On deploy it runs `prisma migrate deploy` automatically before starting the server (`railway:start` script).
4. Run `npm run seed` once against that service (Railway's one-off command / shell) to create the first Admin.
5. Add a third Railway service pointing at `/frontend` (picks up `frontend/railway.json`) with `VITE_API_URL` set to the backend service's public URL. It builds with Vite and serves the static bundle via `serve`.

## Quality check performed in this environment
- `npm install` succeeded clean for both backend and frontend (0 vulnerabilities on backend; frontend has one moderate/high advisory in `esbuild`, dev-server-only, not a production risk)
- Every backend source file passed `node --check` (no syntax errors)
- `npm run build` succeeded for the frontend — logo, routing, and Tailwind all compile correctly
- **Not verified here:** `prisma generate`'s engine binary download is blocked by this sandbox's network policy (only pypi/npm/github domains are reachable — Prisma's binary host isn't). It installs and works normally on your machine or on Railway. Also not verified: an actual live Postgres connection, and the real Chapa API call (still a TODO stub) — both need real credentials to test.
