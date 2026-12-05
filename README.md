# PAHUNCH---GAT-HACKATHON-2026
Healthcare within every village's reach. It's simple and people say it every day.

Pahunch connects three people after a hospital discharge: the **hospital** that prescribes follow-up tests, the **patient** who has to find a centre that is actually running that test, and the **Pahunch verification team** that checks centres are what they claim to be.

This repository is the **frontend prototype only**. There is no backend, database, authentication, file upload or notification service. All data is mock data held in memory in the browser tab.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 and choose a portal. The role picker is a demo shortcut, **not** authentication.

```bash
npm run build && npm start   # production build
npm run lint
```

## The three portals

| Portal | Route | What's there |
| --- | --- | --- |
| Patient | `/patient` | Dashboard with next task, My tests, Find a centre (map + list, availability states), booking with slots and reference, reports, feedback and complaints, reminders and after-care, help. Mobile-first, Hindi/English toggle. |
| Pahunch admin | `/admin` | Verification overview, centre directory and detail, record a site visit, complaints (list + investigation), visit schedule (list + calendar), trust score rules (weights with live preview). |
| Hospital | `/hospital` | Overview, patients (list, detail, add), discharge plan builder with review and patient preview, test tracking with bulk reminders, report review (mark reviewed, flag, history), follow-ups. |

### Try the connected flow

All three portals share one in-memory store, so changes made with in-app links show up everywhere until you reload:

1. **Hospital → patient.** In `/hospital/discharge/new`, choose *Ramesh Kumar*, add a test, review and publish, then click *See it as the patient*. The new test is a task in `/patient/tests`.
2. **Patient → admin.** In `/patient/feedback`, report a test as not available at a centre. It appears in `/admin/complaints`.
3. **Admin → patient.** Record a site visit in `/admin/verification` marking a test *not running*. The centre's listing changes in *Find a centre*.

Use the panel on the home page to simulate a slow network or failing requests (to see loading and error states) and to reset demo data.

## Honesty rules in the UI

- Every action that would talk to a server shows a **Demo** note or toast: "Saved in this tab, nothing was sent."
- Availability is never shown as live when it isn't. Each listing is *Confirmed*, *Unavailable*, *Awaiting confirmation* or *Verification outdated*, with who last updated it.
- A complaint alone never lowers a trust score. Scores change only after a site visit or the centre's own records confirm a problem.
- Trust score weights (30/25/20/15/10) are illustrative and configurable.
- The QR code on a booking is a decorative placeholder, not scannable.
- The after-care section shows warning signs and emergency numbers. It does not diagnose or dispatch.

## Code layout

```
src/
  app/                 routes: /, /patient/*, /admin/*, /hospital/*
  components/
    shared/            UI kit: AppShell, Button, Badge, DataTable, Form, Overlay, States, Toast, charts…
    patient/ admin/ hospital/   portal-specific pieces
  data/mock/           static mock data (typed)
  hooks/useQuery.ts    tiny query/mutation hooks
  lib/
    api/               ← the only place that touches data
      store.ts         in-memory demo store, simulated latency and errors
      views.ts         joined view models (what an API would return)
      patient.ts hospital.ts admin.ts   one function per endpoint
    i18n.tsx           Hindi/English dictionary
    status.ts          status labels and colours
    format.ts          dates, money, helpers
  types/index.ts       domain types
```

UI components never import mock data. They call functions in `src/lib/api` through `useQuery` and `useMutation`.

## Connecting a real backend later

Each function in `src/lib/api/{patient,hospital,admin}.ts` is annotated with the endpoint it stands in for (for example `GET /admin/visits`, `POST /hospital/discharge-plans`). To connect Supabase, FastAPI or anything else:

1. Replace the body of each function with a real call that returns the same shape. The types in `src/types` and `src/lib/api/views.ts` are the contract.
2. Move derived values such as the trust score (`computeTrustScore`) and distances to the server.
3. Replace `useQuery` with TanStack Query or SWR if you want caching. The call sites stay the same.
4. Replace `DEMO_SESSION` in `src/lib/session.ts` with real authentication and role checks.
5. Delete `src/data/mock` and `store.ts`.

The demo date is fixed at **5 December 2026** (`DEMO_TODAY` in `src/data/mock/reference.ts`) so due dates and overdue states read consistently.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, lucide-react icons, Recharts, Inter / Inter Tight / Noto Sans Devanagari via Fontsource (no external font requests).

`cacheComponents` is intentionally off in `next.config.ts`: every page is a client component reading URL state, and the prototype has no server data to cache.
