# VDC
# Vasudev Developer Community (VDC) — Member & Event Platform

A minimal, mobile-first portal for the **Vasudev Developer Community** (`vdc.vasudevai.in`), built for Indian engineering communities scaling toward 10,000 members.

**What it does:**

- **One-time member onboarding** — captures only Full Name, Institution, and Interests (from six community tracks) to keep signup friction low.
- **Monthly 2027 event registration** (Jan–Nov 2027) — idempotent sign-ups that survive double-taps and flaky mobile networks.
- **Building AI for Bharat (BAFB) 2027 early interest** (December 2027 flagship) — collected as a strictly separate resource so it can never pollute confirmed event registrations.

---

## Tech Stack

Full-stack **Next.js 16 (App Router)** — one service serves both the React UI and the REST API:

| Layer | Technology |
|---|---|
| Framework | Next.js 16 · App Router · Turbopack |
| UI | React 19 · TypeScript · Tailwind CSS v4 · lucide-react |
| API | Next.js Route Handlers (`app/api/**`) — same-origin, no CORS needed |
| Storage | PostgreSQL via `pg` (production/Render) **or** JSON file store (local dev, zero setup) |
| Auth | Self-managed: scrypt password hashing + HS256 JWT bearer tokens (7-day expiry) |

---

## Repository Structure

```
.
├── app/                         # Next.js App Router
│   ├── layout.tsx               # Root layout: metadata, fonts, AuthProvider
│   ├── page.tsx                 # Public landing page
│   ├── login/ register/         # Auth pages (guest-guarded)
│   ├── onboarding/              # Member onboarding (auth-guarded)
│   ├── dashboard/ events/ events/[id]/ my-events/ profile/   # Member pages
│   ├── not-found.tsx
│   └── api/                     # REST API route handlers (14 endpoints)
│       ├── health/  public/preview/
│       ├── auth/{signup,login,google-demo}/
│       ├── me/  profile/  announcements/
│       ├── events/  events/[id]/  events/[id]/register/
│       ├── my-events/  bafb-interest/
│       └── [...path]/           # JSON 404 for unknown /api/* routes
├── components/                  # Client components (AppShell sidebar, cards, motion)
│   ├── AuthGuard.tsx            # Route guards (member + guest)
│   └── pages/                   # Page bodies migrated from the old SPA
├── context/AuthContext.tsx      # Session management & token storage
├── lib/
│   ├── api.ts                   # Typed REST client (same-origin by default)
│   ├── router.tsx               # Compat shim: legacy SPA router API → App Router
│   ├── types.ts · media.ts · dashboard.ts
│   └── server/                  # API-side modules (never imported by the UI)
│       ├── store.ts             # Storage facade: Postgres ⇄ JSON auto-switch
│       ├── json-store.ts        # File store (data/vdc-store.json) + seeding
│       ├── pg-store.ts          # PostgreSQL store (queries mirror db.rs lineage)
│       ├── auth.ts              # scrypt + HS256 JWT
│       ├── http.ts              # requireAuth, body parsing, error helpers
│       ├── seed.ts              # 5 events + 3 announcements + demo account
│       └── types.ts             # StoreOps data-access contract
├── db/migrations/               # PostgreSQL schema (apply in order)
│   ├── 001_init.sql             # Tables + seed events/announcements
│   ├── 002_event_live_url.sql   # Featured event live website
│   └── 003_nextjs_platform.sql  # auth_users table + events.image_key
├── public/images/               # Editorial imagery
└── next.config.ts               # Security headers (nosniff, referrer-policy)
```

---

## Getting Started

### Local Development (zero setup)

```bash
npm install
npm run dev
```

- Runs on `http://localhost:3000`.
- **No database required** — state persists to `data/vdc-store.json` (gitignored).
- A demo account is seeded automatically:

  | Field | Value |
  |---|---|
  | Email | `demo.vasudevai.com` |
  | Password | `vdc2027` |

  The demo profile has 2 confirmed event registrations and 1 BAFB early-interest entry, with March / August / October left open so you can test live registration flows.

### Production (Render + PostgreSQL)

1. **Create a Postgres instance** on Render and copy its internal connection string.
2. **Apply the migrations** in order (from your machine or Render shell with `psql`):

   ```bash
   psql "$DATABASE_URL" -f db/migrations/001_init.sql
   psql "$DATABASE_URL" -f db/migrations/002_event_live_url.sql
   psql "$DATABASE_URL" -f db/migrations/003_nextjs_platform.sql
   ```

3. **Create a Web Service** from this repo:
   - Build command: `npm install && npm run build`
   - Start command: `npm start` (Render injects `PORT`; Next.js honors it)
   - Node version: pinned via `engines` / `.node-version` (≥ 20.9 required by Next 16)
4. **Set environment variables** on the service:

   | Variable | Required | Purpose |
   |---|---|---|
   | `DATABASE_URL` | ✅ production | Switches storage to PostgreSQL (demo account auto-seeds on first boot) |
   | `VDC_JWT_SECRET` | ✅ production | Signs session tokens. **Without it, a random ephemeral secret is used and every restart invalidates sessions.** |
   | `NEXT_PUBLIC_API_BASE_URL` | ❌ | Only when the API is hosted on a different origin (not the standard setup) |

5. Attach your custom domain (`vdc.vasudevai.in` or `members.*`) in Render settings.

> ⚠️ Render's filesystem is ephemeral — the JSON store is for **local development only**. Always set `DATABASE_URL` in production.

---

## API Reference

All endpoints are served by the same Next.js app (same-origin). Protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | — | Liveness check (reports active storage mode) |
| `GET` | `/api/public/preview` | — | Upcoming 3 events + 3 announcements (landing page) |
| `POST` | `/api/auth/signup` | — | Email/password signup (password ≥ 8 chars) |
| `POST` | `/api/auth/login` | — | Email/password login |
| `POST` | `/api/auth/google-demo` | — | Gated local reviewer sign-in (replace with real OAuth in production) |
| `GET` | `/api/me` | ✓ | Current profile |
| `PUT` | `/api/profile` | ✓ | Create/update profile & complete onboarding |
| `GET` | `/api/announcements` | ✓ | Community announcements, newest first |
| `GET` | `/api/events` | ✓ | Full event catalog with per-user registration state |
| `GET` | `/api/events/:id` | ✓ | Event detail (by UUID **or** slug) |
| `POST` | `/api/events/:id/register` | ✓ | Idempotent registration |
| `GET` | `/api/my-events` | ✓ | Confirmed registrations only (never BAFB interest) |
| `GET` | `/api/bafb-interest` | ✓ | Member's BAFB 2027 early-interest record |
| `POST` | `/api/bafb-interest` | ✓ | Upsert BAFB early interest (track + optional note) |

Unknown `/api/*` paths return a clean JSON `404`.

**Validation rules:** name ≤ 120 chars · institution ≤ 160 chars · ≥ 1 interest from the six tracks · BAFB note ≤ 600 chars · BAFB track ∈ {Builder, Student, Researcher, Mentor} · request bodies capped at 100 KB.

---

## Member Dashboard

The member dashboard (`components/pages/DashboardPage.tsx`) is an action-oriented overview, not a vanity-metrics page. Every number and chart is derived from the member's real profile, registrations, and the 2027 event catalog — no placeholder analytics.

**Shell (`components/AppShell.tsx`):**
- On large screens (`lg` and up) member pages use a left sidebar rail: VDC wordmark, member chip (initial avatar, name, institution), grouped nav (Overview / Events / My Events / Profile) with right-aligned counts fetched from `GET /api/events` (open upcoming sessions, confirmed sessions), and Sign out. Fetch failure simply hides the counts.
- Below `lg`, the compact top bar + mobile bottom tab bar are unchanged.

Content layout is a two-column editorial grid (≈68/32 on desktop): contributions, upcoming events, and the BAFB banner on the left; member identity card and announcements on the right. On mobile it stacks as Member → Contributions → BAFB → Upcoming Events → Announcements.

1. **Your contributions** (`components/ContributionGraph.tsx`) — a GitHub-style graph (last 26 weeks × weekdays, `Less → More` legend) derived from data the API already returns: event registrations (`registered_at` from `/api/my-events`) and the BAFB interest creation date. No new backend or activity table; BAFB updates and profile edits are deliberately not counted. Hovering a square shows that day's exact actions.
2. **Upcoming monthly events** — the next 4 future sessions (month badge, title, IST date + mode + location, summary) with an `Open` pill or solid-green `Registered ✓` pill, a **View Details** link to `/events/:id`, and **View All Events** at the bottom.
3. **BAFB 2027 banner** — high-visibility amber-accented card using the same `BafbInterestSection` component: **Express Early Interest** (never "Register") expands to track + note, and afterwards shows the amber outline **Early Interest Logged** badge. It stays strictly separate from confirmed registrations.
4. **Member identity card** — avatar initial, full name, institution, `VDC MEMBER · 2027` badge, interest chips, confirmed/open counts, and an **Edit Profile** link to `/profile`.
5. **Announcements feed** — latest 3 announcements (tag, date, 2-line preview).

Loading is per-section (`Promise.allSettled` over events, announcements, BAFB interest, and my-events): if one request fails, the rest of the dashboard still renders and an inline **Retry** is offered. A mid-session `401` clears the stored token and redirects to `/login` (handled in `lib/api.ts` + `AuthContext`) instead of looping on Retry.

**Featured event live website:** events carry an optional `live_url` (https only). The featured (next/spotlight) event — currently the January 2027 session, seeded in `lib/server/seed.ts` and `db/migrations/002_event_live_url.sql` — points to `https://ignition.vasudevai.in/`. `getSafeLiveUrl()` (`lib/media.ts`) only accepts a valid https URL on a future event, so the link disappears automatically once the event passes. Where present, the featured event renders as a rich preview card (`components/FeaturedEventCard.tsx`) on the dashboard and Events page: a browser-chrome frame with the site's own poster image and a non-interactive sandboxed iframe preview fading in over it, beside the full event details (description, date/format/location, seats, agenda highlights). Clicking the preview (or **Visit Live Website**) opens the site in a new tab (`rel="noopener noreferrer"`); a separate internal **Details & Register** action always keeps the in-platform detail/registration page reachable. The event detail sidebar shows the same preview thumbnail above its live-site button. Events without `live_url` behave exactly as before. To feature a different event, set `live_url` on that event's row/seed entry and clear it on the old one.

---

## Architecture & Key Decisions

### One service, one language
The previous stack split a Vite SPA, an Express preview server, and a Rust/Axum API — two languages and two duplicate API implementations to maintain. The Next.js full-stack app collapses this into **one deployable**: pages, API routes, and storage in a single TypeScript codebase. The API is same-origin, so CORS disappears entirely; baseline security headers live in `next.config.ts`.

### Storage: one interface, two backends
`lib/server/store.ts` picks the backend at boot:

- **PostgreSQL** when `DATABASE_URL` is set — production. Idempotent registration is enforced by the database itself:

  ```sql
  CONSTRAINT uq_user_event UNIQUE (user_id, event_id)
  -- + INSERT ... ON CONFLICT (user_id, event_id) DO NOTHING (in a transaction)
  ```

- **JSON file store** otherwise — local development with zero setup.

Both implement the same `StoreOps` contract (`lib/server/types.ts`), so route handlers are storage-agnostic. Repeat registration submissions return `confirmed` with `already_registered: true` in both modes — no duplicate rows, no 500s.

### BAFB interest stays structurally separate
Early interest for BAFB 2027 lives in its own table (`bafb_early_interest`) with dedicated endpoints. `GET /api/my-events` joins strictly `event_registrations ⋈ events`, so BAFB interest can never inflate confirmed attendance. UI parity: confirmed events show a green **Confirmed ✓** badge; BAFB shows an amber **Early Interest Logged** badge labeled **"Express Early Interest"** (never "Register").

### Auth
Self-managed email/password (scrypt hashes) + HS256 JWTs, issued by the API routes. `/api/auth/google-demo` is a clearly-labeled preview stand-in for Google OAuth — replace it with a real PKCE flow (Supabase/Auth.js) before public launch. Tokens expire after 7 days; `VDC_JWT_SECRET` must be stable in production.

### Routing & guards
Pages use the Next.js App Router with file-based routing. `lib/router.tsx` is a thin compatibility shim exposing the legacy SPA router API (`useRouter()` → `{ pathname, search, navigate }`, `<Link to=…>`) on top of `next/navigation`, so migrated pages kept their original code. `AuthGuard`/`GuestGuard` (`components/AuthGuard.tsx`) replicate the old client-side route guards: unauthenticated → `/login`, onboarding incomplete → `/onboarding`, complete → `/dashboard`. Pages that read query params (e.g. `/events?quarter=Q2`) are wrapped in `<Suspense>` as required by the App Router.

### Design tokens
Shared editorial palette (`app/globals.css`): alabaster ground `#0F0F0E` canvas, ink `#F4F3EF`, hairline rules `#2A2926`, teal accent `#2C8B8E`; typefaces: *Bricolage Grotesque* + *Plus Jakarta Sans* + *IBM Plex Mono* (+ *DM Sans*, *Outfit*, *Fraunces*, *Source Serif 4*).

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server with HMR |
| `npm run build` | Production build (Turbopack) + type check |
| `npm start` | Serve the production build (honors `PORT`) |
| `npm run lint` | `tsc --noEmit` type check |

---

## Out of Scope (intentionally, for this prototype)

- **Admin CMS / analytics** — events are seeded via SQL migration; role-gated organizer publishing is a future phase.
- **Maintainer analytics, discussions, bounties, GitHub sync** — the member dashboard uses only real member/event data today; community-health metrics (DAU/WAU, response times, moderation queues) need an activity-ingestion backend and RBAC first, so they are deliberately not faked in the UI.
- **Transactional email & `.ics` invites** — planned via Postmark/Resend on confirmed registration.
- **Waitlists & capacity locks** — capacity is metadata today; row-locking + `waitlist` status comes later.
- **QR check-in, attendance, certificates, payments, team formation** — deferred until member growth stabilizes.
- **Production OAuth** — `/api/auth/google-demo` must be replaced with a real Google/Supabase PKCE flow before public launch.