# PAHUNCH---GAT-HACKATHON-2026
Healthcare within every village's reach. It's simple and people say it every day.

Pahunch connects three people after a hospital discharge: the **hospital** that prescribes follow-up tests, the **patient** who has to find a centre that is actually running that test, and the **Pahunch verification team** that checks centres are what they claim to be.

One Next.js app with the backend built in (there is no separate backend server or second port): a local SQLite database, password sign-in with role-based access, and server-side APIs for all three portals. All patient data is **synthetic**.

## Run it

Requires Node.js 20 or newer. No accounts, API keys or paid services are needed.

```bash
npm install
cp .env.example .env.local   # optional; the defaults work
npm run dev                  # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

Checks:

```bash
npm run typecheck   # generates Next.js route types, then runs tsc
npm run lint
```

### Database

- SQLite file at `./data/pahunch.db` (set `DATABASE_PATH` to move it). Uploaded report files go to `./data/uploads` (`UPLOAD_DIR`). Both are git-ignored.
- **Nothing to set up by hand.** On the first request the server creates the file, runs the migrations (tracked in `schema_migrations`) and loads the synthetic seed: hospitals, doctors, patients, discharge plans, tests, centres, bookings, reports, complaints, visits and the three demo accounts.
- Start over: stop the server, then run `npm run db:reset` (deletes the database and uploads; they are recreated and reseeded on the next request). A signed-in admin can also restore the seed data without touching accounts from *Developer settings* on the home page.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Patient (Ramesh Kumar) | `patient@pahunch.demo` | `Patient@123` |
| Hospital (Dr. Anjali Sinha, District Hospital Muzaffarpur) | `hospital@pahunch.demo` | `Hospital@123` |
| Pahunch admin (Vikram Tiwari) | `admin@pahunch.demo` | `Admin@123` |

New accounts at `/register`:
- **Patient**: give the mobile number on a hospital's discharge record (seeded patients, for example Pooja Kumari `81020 70315`). The account is linked to that record and active at once.
- **Hospital staff**: the account waits until an admin approves it in `/admin/users`.
- Admin accounts cannot self-register.

## Backend

| Piece | Where |
| --- | --- |
| Database, schema, migrations | `src/server/db.ts` (better-sqlite3, WAL, foreign keys on) |
| Seed data and demo accounts | `src/server/seed.ts` (from `src/data/mock`) |
| Passwords and sessions | `src/server/auth.ts`: scrypt hashes, random session tokens stored hashed, 7-day httpOnly SameSite=Lax cookie |
| Page guards | `src/server/guard.ts`, used by each portal's `layout.tsx` |
| Business logic | `src/server/services/{patient,hospital,admin}.ts`, scoped to the signed-in user |
| HTTP API | `src/app/api/` |

API routes:

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` (login and register are rate-limited).
- `POST /api/rpc/{portal}/{function}` with body `{"args": [...]}`: calls one exported service function. The caller's role must match the portal and the account must be active, otherwise 401 or 403. Patients only reach their own records; hospital staff only their hospital's patients.
- `POST /api/reports/upload` (patient, multipart `file` + `prescribedTestId`; PDF, JPG or PNG checked by content, max 10 MB) and `GET /api/reports/{id}/file` (the patient, their hospital, or an admin).
- `POST /api/demo/reset` (admin only).

The UI calls the same function names as before through `src/lib/api` (`patientApi`, `hospitalApi`, `adminApi`). Every write updates SQLite in one transaction, and other open pages refetch.

### Try the connected flow

Sign in as each role in different browsers (or sign out between steps):

1. **Hospital → patient.** As hospital staff, open `/hospital/discharge/new`, choose *Ramesh Kumar*, add a test and publish. Sign in as the patient: the test is in *My tests*.
2. **Patient → hospital.** As the patient, book a centre for that test, then add a photo of the report in *Your reports*. The hospital sees it in *Reports* and can mark it reviewed.
3. **Patient → admin.** Report a test as not available in `/patient/feedback`. It appears in `/admin/complaints`.
4. **Admin → patient.** Record a site visit in `/admin/verification` marking a test *not running*. The centre's listing changes in *Find a centre*.

### Not connected yet

- No SMS, WhatsApp, call or email is sent. Reminders and notifications are saved and shown in the apps only.
- Diagnostic centres have no portal. The patient app's *simulate centre confirmation* button stands in for the centre accepting a booking.
- No ABHA lookup, maps or geocoding service: distances use the seeded coordinates.
- No password reset and no email verification.

## Honesty rules in the UI

- Actions that would notify someone say so: "Saved to the database. No SMS or call is sent yet."
- Availability is never shown as live when it isn't. Each listing is *Confirmed*, *Unavailable*, *Awaiting confirmation* or *Verification outdated*, with who last updated it.
- A complaint alone never lowers a trust score. Scores change only after a site visit or the centre's own records confirm a problem.
- Trust score weights (30/25/20/15/10) are illustrative and configurable.
- The QR code on a booking is a decorative placeholder, not scannable.
- The after-care section shows warning signs and emergency numbers. It does not diagnose or dispatch.

## Code layout

```
src/
  app/                 pages for /, /login, /register, /patient/*, /admin/*, /hospital/*
    api/               route handlers (auth, rpc, report files, demo reset)
  components/          UI kit and portal-specific pieces
  data/mock/           synthetic seed data (typed)
  hooks/useQuery.ts    query/mutation hooks; refetch after any write
  lib/api/             typed client: same function names as the services, over HTTP
  server/              database, auth, guards, services (server only)
  types/index.ts       domain types
scripts/db-reset.mjs   deletes the local database
```

The demo date is fixed at **5 December 2026** (`DEMO_TODAY` in `src/data/mock/reference.ts`) so due dates and overdue states read consistently.

## Stack

Next.js 16 (App Router), React 19, better-sqlite3, TypeScript, Tailwind CSS v4, lucide-react icons, Recharts, Inter / Inter Tight / Noto Sans Devanagari via Fontsource (no external font requests).

`cacheComponents` is off in `next.config.ts`: portal pages read the session cookie on every request.
