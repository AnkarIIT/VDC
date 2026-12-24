-- 003: Parity additions for the Next.js full-stack platform.
--
-- 1) auth_users — self-managed email/password auth (scrypt hashes computed by
--    the app at runtime), replacing the JSON preview store's in-memory user
--    collection. The demo member is seeded by application code on first boot.
-- 2) events.image_key — editorial image variant per event, matching the JSON
--    store seed values so both storage backends render identically.
--
-- Idempotent: safe to re-run.

CREATE TABLE IF NOT EXISTS auth_users (
    user_id UUID PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL DEFAULT '',
    password_salt TEXT NOT NULL DEFAULT '',
    provider TEXT NOT NULL DEFAULT 'email'
        CHECK (provider IN ('email', 'google_demo')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE events
    ADD COLUMN IF NOT EXISTS image_key TEXT
    CHECK (image_key IN ('campus', 'systems', 'opensource', 'flagship'));

UPDATE events SET image_key = 'systems'    WHERE slug = 'jan-2027-reliable-rust-apis';
UPDATE events SET image_key = 'campus'     WHERE slug = 'mar-2027-indic-llm-evals';
UPDATE events SET image_key = 'opensource' WHERE slug = 'may-2027-open-source-first-pr';
UPDATE events SET image_key = 'systems'    WHERE slug = 'aug-2027-local-first-web-apps';
UPDATE events SET image_key = 'flagship'   WHERE slug = 'oct-2027-ai-systems-readiness';
