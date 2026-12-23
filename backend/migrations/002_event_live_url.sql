-- Add live_url to events (for databases created from 001_init.sql before this
-- column existed) and publish the featured event's live website.
-- Idempotent: safe to re-run. To feature a different event later, clear
-- live_url on the old row and set it on the new one.

ALTER TABLE events
    ADD COLUMN IF NOT EXISTS live_url TEXT;

UPDATE events
SET live_url = 'https://ignition.vasudevai.in/'
WHERE slug = 'jan-2027-reliable-rust-apis';
