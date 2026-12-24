-- Vasudev Developer Community (VDC) Member & Event Platform
-- Supabase-compatible PostgreSQL migration + sample seed data (001_init.sql)
--
-- Key Architectural Decision:
-- `bafb_early_interest` is structurally separated from `event_registrations` so
-- Building AI for Bharat (BAFB) 2027 early interest can never be accidentally
-- queried, reported, or displayed as a confirmed monthly event registration.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Member Profiles (minimal data collection)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
    user_id UUID PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL DEFAULT '',
    institution TEXT NOT NULL DEFAULT '',
    interests TEXT[] NOT NULL DEFAULT '{}',
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 2. Community Announcements
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    tag TEXT NOT NULL,
    published_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 3. Monthly Events (Jan–Nov 2027)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    month_label TEXT NOT NULL,
    date_time TIMESTAMPTZ NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('Online', 'In-Person', 'Hybrid')),
    location TEXT NOT NULL DEFAULT 'Online · Link shared after registration',
    summary TEXT NOT NULL,
    description TEXT NOT NULL,
    agenda TEXT[] NOT NULL DEFAULT '{}',
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    -- Working live website for the featured (next/spotlight) event, else NULL.
    live_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 4. Confirmed Monthly Event Registrations (DB-level idempotency)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS event_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_user_event UNIQUE (user_id, event_id)
);

CREATE INDEX IF NOT EXISTS idx_event_registrations_user_id
    ON event_registrations(user_id);

CREATE INDEX IF NOT EXISTS idx_event_registrations_event_id
    ON event_registrations(event_id);

-- ---------------------------------------------------------------------------
-- 5. BAFB 2027 Early Interest (STRICTLY separate from event_registrations)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bafb_early_interest (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES profiles(user_id) ON DELETE CASCADE,
    track TEXT NOT NULL CHECK (track IN ('Builder', 'Student', 'Researcher', 'Mentor')),
    note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Seed: 3 Sample Announcements (idempotent inserts)
-- ---------------------------------------------------------------------------
INSERT INTO announcements (id, title, body, tag, published_at)
VALUES
    (
        '11111111-1111-4111-8111-111111111101',
        '2027 Monthly Event Calendar Published',
        'Eleven focused sessions spanning systems engineering, applied AI, and open-source collaboration run from January through November 2027. Register once per session with your VDC member profile.',
        'Schedule',
        '2026-12-18T09:00:00Z'
    ),
    (
        '11111111-1111-4111-8111-111111111102',
        'Campus Chapter Leads Call for Interest',
        'We are expanding VDC study circles across Indian engineering colleges toward our 10,000-member goal. Share your institution during onboarding to stay connected with nearby builders.',
        'Community',
        '2026-12-12T11:30:00Z'
    ),
    (
        '11111111-1111-4111-8111-111111111103',
        'Building AI for Bharat 2027: Early Interest Open',
        'Our flagship December 2027 initiative is accepting early interest notices only. Applications, problem statements, and track assignments open in Q3 2027—early interest notifies you first without confirming a seat.',
        'BAFB 2027',
        '2026-12-05T14:00:00Z'
    )
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Seed: 5 Sample Monthly VDC Events (Jan–Nov 2027)
-- ---------------------------------------------------------------------------
INSERT INTO events (id, slug, title, month_label, date_time, mode, location, summary, description, agenda, capacity, live_url)
VALUES
    (
        '22222222-2222-4222-8222-222222222201',
        'jan-2027-reliable-rust-apis',
        'Production Rust & Async APIs for High-Scale Communities',
        'January 2027',
        '2027-01-23T10:30:00Z',
        'Online',
        'Live Stream · Link shared on confirmation',
        'Hands-on walkthrough of Axum, SQLx, structured error handling, and idempotent PostgreSQL writes.',
        'Start the 2027 calendar with a practical architecture session built for backend engineers and curious students. We trace a real request lifecycle from JWT validation to connection-pooled PostgreSQL mutations, highlighting how to avoid silent duplication and runtime panics.',
        ARRAY[
            '10:30 IST — Welcome & VDC 2027 engineering roadmap',
            '10:45 IST — Designing Axum handlers with zero unwrap()',
            '11:20 IST — Idempotent writes with PostgreSQL UNIQUE constraints',
            '11:55 IST — Open Q&A and starter repository walkthrough'
        ],
        300,
        'https://ignition.vasudevai.in/'
    ),
    (
        '22222222-2222-4222-8222-222222222202',
        'mar-2027-indic-llm-evals',
        'Evaluating Small Language Models on Indic Tasks',
        'March 2027',
        '2027-03-20T05:30:00Z',
        'Hybrid',
        'Bengaluru Hub & Live Stream',
        'Practical benchmarks for latency, quantization, and multilingual accuracy across regional Indian languages.',
        'Moving from demo prompts to trustworthy systems requires reproducible evaluations. This hybrid workshop brings together builders and researchers to construct lightweight evaluation harnesses for Hindi, Tamil, Marathi, and code-switched queries on commodity hardware.',
        ARRAY[
            '11:00 IST — Why generic English benchmarks miss Indic failure modes',
            '11:30 IST — Live lab: building a 50-prompt deterministic eval suite',
            '12:15 IST — Quantization trade-offs for edge and mobile deployment',
            '12:45 IST — Lightning feedback from three community projects'
        ],
        180,
        NULL
    ),
    (
        '22222222-2222-4222-8222-222222222203',
        'may-2027-open-source-first-pr',
        'Open Source Maintainer Clinic & First Contribution Sprint',
        'May 2027',
        '2027-05-15T09:00:00Z',
        'In-Person',
        'IIT Delhi Research Park · Seminar Hall B',
        'Pair directly with Indian open-source maintainers to review issues, write crisp tests, and land meaningful PRs.',
        'Designed for students and early-career engineers making their first substantial contribution beyond documentation typos. Bring your laptop—maintainers from active developer-tool repositories will triage curated issues together in small working tables.',
        ARRAY[
            '14:30 IST — Anatomy of a clean issue report and reviewable pull request',
            '15:00 IST — Table matching by stack (Rust, TypeScript, Python)',
            '15:20 IST — Guided contribution sprint with maintainer pairing',
            '17:00 IST — Pull request showcase and next-month follow-up'
        ],
        120,
        NULL
    ),
    (
        '22222222-2222-4222-8222-222222222204',
        'aug-2027-local-first-web-apps',
        'Local-First & Mobile-Resilient Web Engineering',
        'August 2027',
        '2027-08-21T11:30:00Z',
        'Online',
        'Live Stream · Link shared on confirmation',
        'Building fast, low-bandwidth interfaces that remain responsive across tier-2 and tier-3 mobile networks.',
        'Millions of users in India experience software primarily on mid-range Android devices over variable connectivity. We explore bundle discipline, optimistic UI states, thumb-zone navigation ergonomics, and clean REST contracts that gracefully recover from dropped packets.',
        ARRAY[
            '17:00 IST — Latency budgets for real-world Indian mobile networks',
            '17:30 IST — React + TypeScript state design for resilient forms',
            '18:05 IST — Accessibility and WCAG contrast checks on outdoor screens',
            '18:30 IST — Live teardown of member-submitted web apps'
        ],
        250,
        NULL
    ),
    (
        '22222222-2222-4222-8222-222222222205',
        'oct-2027-ai-systems-readiness',
        'Systems Readiness Clinic: Preparing Projects for BAFB 2027',
        'October 2027',
        '2027-10-16T06:00:00Z',
        'Hybrid',
        'Hyderabad Co-Create Commons & Live Stream',
        'Architecture reviews and scoping clinics for teams preparing problem statements ahead of December 2027.',
        'Ahead of our flagship December gathering, this October session focuses on scoping realistic prototypes, estimating inference costs, and documenting public datasets responsibly. Note that attending this clinic is a monthly event and does not automatically enroll teams in BAFB 2027.',
        ARRAY[
            '11:30 IST — What separates a lasting tool from a weekend demo',
            '12:00 IST — Cost modeling and data privacy checklists',
            '12:40 IST — Mentor office hours & peer architecture critiques',
            '13:20 IST — Closing notes on Q4 BAFB 2027 application timeline'
        ],
        220,
        NULL
    )
ON CONFLICT (slug) DO NOTHING;
