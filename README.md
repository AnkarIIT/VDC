# Vasudev Developer Community (VDC) — Member & Event Platform

A minimal, mobile-first portal for the **Vasudev Developer Community** (`vdc.vasudevai.in`), built for Indian engineering communities scaling toward 10,000 members.

**What it does:**

- **One-time member onboarding** — captures only Full Name, Institution, and Interests (from six community tracks) to keep signup friction low.
- **Monthly 2027 event registration** (Jan–Nov 2027) — idempotent sign-ups that survive double-taps and flaky mobile networks.
- **Building AI for Bharat (BAFB) 2027 early interest** (December 2027 flagship) — collected as a strictly separate resource so it can never pollute confirmed event registrations.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 · TypeScript · Vite · Tailwind CSS v4 · History API router |
| Production backend | Rust — Axum · SQLx · Tokio · PostgreSQL (Supabase-compatible) |
| Preview backend | Express (`server.ts`) — mirrors the exact Rust REST contract for zero-setup local testing |
| Auth | Supabase Auth (HS256 JWT) in production; scrypt + HMAC-SHA256 JWTs locally |

---

## Repository Structure

```
.
├── backend/                     # Production Rust API (Axum + SQLx + Tokio)
│   ├── Cargo.toml
│   ├── .env.example
│   ├── migrations/
│   │   └── 001_init.sql         # Schema + 5 seeded monthly events + 3 announcements
│   └── src/
│       ├── main.rs              # Router, strict CORS, tracing, startup checks
│       ├── config.rs            # Typed env loader & DEV_AUTH_MODE gate
│       ├── error.rs             # Structured ApiError → HTTP responses (zero unwrap())
│       ├── auth.rs              # Supabase HS256 JWT extractor + gated local dev fallback
│       ├── models.rs            # Serde & SQLx domain models
│       ├── db.rs                # Parameterized queries & ON CONFLICT idempotency
│       └── routes.rs            # REST handlers with input validation
├── src/                         # React SPA (mobile-first)
│   ├── App.tsx                  # Auth & onboarding route guards
│   ├── context/AuthContext.tsx  # Session management & token storage
│   ├── lib/api.ts               # Typed REST client matching backend/src/routes.rs
│   ├── lib/router.tsx           # Lightweight History API router
│   ├── lib/media.ts             # Editorial assets & IST formatters
│   ├── components/              # AppShell, BafbInterestSection, EventCard, StatusBadge
│   ├── pages/                   # Login, Onboarding, Dashboard, Events, EventDetail,
│   │                            # MyEvents, Profile
│   └── assets/images/           # Generated editorial imagery
├── server.ts                    # Express preview API (mirrors the Rust contract)
├── index.html · vite.config.ts · tsconfig.json
└── README.md
```

---

## Getting Started

### Option A — Instant Live Preview (recommended for local development)

Runs the full interactive UI + API on `http://localhost:3000`. No database setup required.

```bash
npm install
npm run dev
```

- `server.ts` mirrors the exact `/api/*` REST contract, validation rules, and idempotency semantics of `backend/`.
- State persists to `data/vdc-store.json` (gitignored).
- A demo account is seeded automatically:

  | Field | Value |
  |---|---|
  | Email | `demo.vasudevai.com` |
  | Password | `vdc2027` |

  The demo profile has 2 confirmed event registrations and 1 BAFB early-interest entry, with March / August / October left open so you can test live registration flows.

### Option B — Production Rust Backend + PostgreSQL

1. **Apply the migration & seed data:**

   ```bash
   psql "$DATABASE_URL" -f backend/migrations/001_init.sql
   ```

2. **Configure the backend:**

   ```bash
   cp backend/.env.example backend/.env
   # Set DATABASE_URL, ALLOWED_ORIGINS, and SUPABASE_JWT_SECRET.
   # Keep DEV_AUTH_MODE=false whenever SUPABASE_JWT_SECRET is provided.
   ```

3. **Run the API:**

   ```bash
   cd backend
   cargo run --release
   ```

4. **Point the SPA at the Rust API:**

   ```bash
   # .env (project root)
   VITE_API_BASE_URL=http://localhost:8080
   ```

   Then `npm run build` and serve `dist/`, or run Vite in dev mode.

---

## Environment Variables

### Frontend / Preview server (root `.env`)

| Variable | Purpose |
|---|---|
| `PORT` | Preview server port (default `3000`) |
| `APP_URL` | Hosted URL, added to the CORS allowlist |
| `VDC_JWT_SECRET` | Preview-server JWT signing secret (ephemeral random secret if omitted) |
| `VITE_API_BASE_URL` | Base URL of the Rust API (leave unset to use the local Express mirror) |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | Optional Supabase Auth wiring |

### Rust backend (`backend/.env`)

| Variable | Purpose |
|---|---|
| `PORT` | API port (default `8080`) |
| `DATABASE_URL` | PostgreSQL / Supabase connection string |
| `ALLOWED_ORIGINS` | Comma-separated CORS allowlist |
| `SUPABASE_JWT_SECRET` | HS256 JWT verification secret |
| `DEV_AUTH_MODE` | `true` **only** for local reviewer testing; must be `false` in staging/production |

---

## API Reference

Both backends expose the identical contract. All protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | — | Liveness check |
| `GET` | `/api/public/preview` | — | Upcoming 3 events + 3 announcements (landing page) |
| `POST` | `/api/auth/signup` | — | Email/password signup (preview only) |
| `POST` | `/api/auth/login` | — | Email/password login (preview only) |
| `POST` | `/api/auth/google-demo` | — | Gated local Google sign-in preview |
| `GET` | `/api/me` | ✓ | Current profile |
| `PUT` | `/api/profile` | ✓ | Create/update profile & complete onboarding |
| `GET` | `/api/announcements` | ✓ | Community announcements, newest first |
| `GET` | `/api/events` | ✓ | Full event catalog with per-user registration state |
| `GET` | `/api/events/:id` | ✓ | Event detail (by UUID or slug) |
| `POST` | `/api/events/:id/register` | ✓ | Idempotent registration |
| `GET` | `/api/my-events` | ✓ | Confirmed registrations only (never BAFB interest) |
| `GET` | `/api/bafb-interest` | ✓ | Member's BAFB 2027 early-interest record |
| `POST` | `/api/bafb-interest` | ✓ | Upsert BAFB early interest (track + optional note) |

**Validation rules:** name ≤ 120 chars · institution ≤ 160 chars · at least one interest from the six tracks · BAFB note ≤ 600 chars · BAFB track ∈ {Builder, Student, Researcher, Mentor}.

---

## Architecture & Key Decisions

### Rust (Axum + SQLx) + Thin React Client
- **Predictable concurrency** — Axum on Tokio gives low-overhead async I/O for burst traffic around monthly event launches.
- **Safety by construction** — handlers return `Result<Json<T>, ApiError>` with sanitized payloads; no `unwrap()` or panics in HTTP paths; all SQL is bound-parameter only.
- **Thin mobile-first SPA** — ≥ 44px hit targets, bottom tab bar down to 375px, 3-zone top bar on desktop.

### Structural separation: BAFB interest vs. event registrations
Early interest for BAFB 2027 lives in its own table (`bafb_early_interest`) with dedicated endpoints — not a flag inside `event_registrations`.

- `GET /api/my-events` joins strictly `event_registrations ⋈ events`, so BAFB interest can never inflate confirmed attendance.
- UI parity: confirmed events show a solid green **Confirmed ✓** badge; BAFB shows an amber outline **Early Interest Logged** badge with the label **"Express Early Interest"** (never "Register").

### Database-level idempotency
Double-taps on mobile frequently cause duplicate registration POSTs. Enforced in PostgreSQL:

```sql
CONSTRAINT uq_user_event UNIQUE (user_id, event_id)
-- + INSERT ... ON CONFLICT (user_id, event_id) DO NOTHING
```

Repeat submissions return `confirmed` with `already_registered: true` — no duplicate rows, no 500s.

### Design tokens
Shared editorial palette (`src/index.css`): alabaster ground `#FAF9F6`, deep ink `#141413`, hairline dividers `#E5E2DC`; typefaces: *Bricolage Grotesque* + *Plus Jakarta Sans* + *IBM Plex Mono*.

---

## Deployment & Integration with `vdc.vasudevai.in`

Keep `vdc.vasudevai.in` as the **public entry & manifesto site** (static/SSR marketing pages, SEO, community vision). Deploy this member platform either:

- at `vdc.vasudevai.in/app` via reverse-proxy path routing, or
- on a dedicated subdomain (`members.vdc.vasudevai.in` / `app.vdc.vasudevai.in`).

Production checklist:

1. Apply `backend/migrations/001_init.sql` to your Postgres/Supabase instance.
2. Set `SUPABASE_JWT_SECRET` and `DEV_AUTH_MODE=false` on the Rust API.
3. Add the exact public origin to `ALLOWED_ORIGINS`.
4. Replace the preview auth endpoints in `server.ts` with Supabase Auth PKCE flows.
5. Build the SPA (`npm run build`) and point it at the Rust API via `VITE_API_BASE_URL`.

---

## Out of Scope (intentionally, for this prototype)

- **Admin CMS / analytics** — events are seeded via SQL migration; role-gated organizer publishing is a future phase.
- **Transactional email & `.ics` invites** — planned via Postmark/Resend on confirmed registration.
- **Waitlists & capacity locks** — capacity is metadata today; row-locking + `waitlist` status comes later.
- **QR check-in, attendance, certificates, payments, team formation** — deferred until member growth stabilizes.# VDC
