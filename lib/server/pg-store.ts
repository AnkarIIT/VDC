import { Pool } from 'pg';
import type {
  Announcement,
  BafbInterest,
  BafbTrack,
  Profile,
  RegisteredEvent,
} from '@/lib/types';
import { hashPassword } from './auth';
import {
  DEMO_BAFB,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  DEMO_PROFILE,
  DEMO_REGISTRATIONS,
  DEMO_USER_ID,
} from './seed';
import type {
  DecoratedEvent,
  EventRecord,
  PublicPreview,
  RegistrationResult,
  StoreOps,
  StoredUser,
  UpdateProfileInput,
} from './types';

interface PgGlobals {
  pool?: Pool;
  demoSeeded?: boolean;
}

// Cached on globalThis so Next.js hot reloads reuse a single connection pool.
const globalRef = globalThis as unknown as { __vdcPg?: PgGlobals };

function getPool(): Pool {
  if (!globalRef.__vdcPg) globalRef.__vdcPg = {};
  if (!globalRef.__vdcPg.pool) {
    const connectionString = process.env.DATABASE_URL?.trim();
    if (!connectionString) {
      throw new Error('DATABASE_URL is not set; cannot initialize the Postgres store.');
    }
    globalRef.__vdcPg.pool = new Pool({ connectionString });
  }
  return globalRef.__vdcPg.pool;
}

function toIsoString(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapProfile(row: any): Profile {
  return {
    user_id: row.user_id,
    email: row.email,
    full_name: row.full_name,
    institution: row.institution,
    interests: Array.isArray(row.interests) ? row.interests : [],
    onboarding_completed: row.onboarding_completed,
    updated_at: toIsoString(row.updated_at),
  };
}

function mapEvent(row: any): EventRecord {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    month_label: row.month_label,
    date_time: toIsoString(row.date_time),
    mode: row.mode,
    location: row.location,
    summary: row.summary,
    description: row.description,
    agenda: Array.isArray(row.agenda) ? row.agenda : [],
    capacity: Number(row.capacity),
    image_key: row.image_key ?? undefined,
    live_url: row.live_url ?? null,
  };
}

function mapAnnouncement(row: any): Announcement {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    tag: row.tag,
    published_at: toIsoString(row.published_at),
  };
}

function mapBafbInterest(row: any): BafbInterest {
  return {
    id: row.id,
    user_id: row.user_id,
    track: row.track as BafbTrack,
    note: row.note,
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

const PROFILE_COLUMNS =
  'user_id, email, full_name, institution, interests, onboarding_completed, updated_at';

const EVENT_COLUMNS = `
  e.id, e.slug, e.title, e.month_label, e.date_time, e.mode, e.location,
  e.summary, e.description, e.agenda, e.capacity, e.image_key, e.live_url`;

const EVENT_AGGREGATES = `
  COUNT(r.id) AS registered_count,
  COALESCE(BOOL_OR(r.user_id = $1), FALSE) AS is_registered`;

const EVENT_FROM = `
  FROM events e
  LEFT JOIN event_registrations r ON r.event_id = e.id`;

/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * Seeds the demo member (same account as the JSON store) so the Render
 * deployment offers the identical reviewer experience. Idempotent; failures
 * are logged but never fatal — real queries surface schema problems loudly.
 */
async function ensureDemoAccount(): Promise<void> {
  if (globalRef.__vdcPg?.demoSeeded) return;
  const pool = getPool();
  try {
    const { hash, salt } = hashPassword(DEMO_PASSWORD);
    await pool.query(
      `INSERT INTO auth_users (user_id, email, password_hash, password_salt, provider)
       VALUES ($1, $2, $3, $4, 'email')
       ON CONFLICT (user_id) DO NOTHING`,
      [DEMO_USER_ID, DEMO_EMAIL, hash, salt]
    );
    await pool.query(
      `INSERT INTO profiles (user_id, email, full_name, institution, interests, onboarding_completed)
       VALUES ($1, $2, $3, $4, $5::text[], TRUE)
       ON CONFLICT (user_id) DO NOTHING`,
      [DEMO_USER_ID, DEMO_EMAIL, DEMO_PROFILE.full_name, DEMO_PROFILE.institution, DEMO_PROFILE.interests]
    );
    for (const reg of DEMO_REGISTRATIONS) {
      await pool.query(
        `INSERT INTO event_registrations (id, user_id, event_id, registered_at)
         VALUES ($1, $2, $3, $4::timestamptz)
         ON CONFLICT (user_id, event_id) DO NOTHING`,
        [reg.id, DEMO_USER_ID, reg.event_id, reg.registered_at]
      );
    }
    await pool.query(
      `INSERT INTO bafb_early_interest (id, user_id, track, note, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5::timestamptz, $5::timestamptz)
       ON CONFLICT (user_id) DO NOTHING`,
      [DEMO_BAFB.id, DEMO_USER_ID, DEMO_BAFB.track, DEMO_BAFB.note, DEMO_BAFB.created_at]
    );
    if (!globalRef.__vdcPg) globalRef.__vdcPg = {};
    globalRef.__vdcPg.demoSeeded = true;
  } catch (err) {
    console.warn(
      'Demo account seeding failed (have all db/migrations/*.sql been applied?):',
      err
    );
  }
}

/**
 * PostgreSQL store for production (Render). Schema lives in
 * db/migrations/001_init.sql + 002_event_live_url.sql + 003_nextjs_platform.sql.
 */
export async function getPgStore(): Promise<StoreOps> {
  await ensureDemoAccount();
  return {
    async findUserByEmail(email) {
      const { rows } = await getPool().query(
        `SELECT user_id, email, password_hash, password_salt, provider, created_at
         FROM auth_users WHERE email = $1`,
        [email]
      );
      const row = rows[0];
      if (!row) return null;
      return {
        user_id: row.user_id,
        email: row.email,
        password_hash: row.password_hash,
        password_salt: row.password_salt,
        provider: row.provider,
        created_at: toIsoString(row.created_at),
      } satisfies StoredUser;
    },

    async createUser({ userId, email, password, provider }) {
      const { hash, salt } = password ? hashPassword(password) : { hash: '', salt: '' };
      const { rows } = await getPool().query(
        `INSERT INTO auth_users (user_id, email, password_hash, password_salt, provider)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING user_id, email, password_hash, password_salt, provider, created_at`,
        [userId, email, hash, salt, provider]
      );
      const row = rows[0];
      return {
        user_id: row.user_id,
        email: row.email,
        password_hash: row.password_hash,
        password_salt: row.password_salt,
        provider: row.provider,
        created_at: toIsoString(row.created_at),
      } satisfies StoredUser;
    },

    async getOrCreateProfile(userId, email) {
      const pool = getPool();
      await pool.query(
        `INSERT INTO profiles (user_id, email)
         VALUES ($1, $2)
         ON CONFLICT (user_id) DO NOTHING`,
        [userId, email]
      );
      const { rows } = await pool.query(
        `SELECT ${PROFILE_COLUMNS} FROM profiles WHERE user_id = $1`,
        [userId]
      );
      return mapProfile(rows[0]);
    },

    async updateProfile(userId, email, patch: UpdateProfileInput) {
      const { rows } = await getPool().query(
        `INSERT INTO profiles (user_id, email, full_name, institution, interests, onboarding_completed, updated_at)
         VALUES ($1, $2, $3, $4, $5::text[], $6, NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           full_name = EXCLUDED.full_name,
           institution = EXCLUDED.institution,
           interests = EXCLUDED.interests,
           onboarding_completed = EXCLUDED.onboarding_completed,
           updated_at = NOW()
         RETURNING ${PROFILE_COLUMNS}`,
        [
          userId,
          email,
          patch.full_name,
          patch.institution,
          patch.interests,
          patch.onboarding_completed,
        ]
      );
      return mapProfile(rows[0]);
    },

    async listAnnouncements() {
      const { rows } = await getPool().query(
        `SELECT id, title, body, tag, published_at
         FROM announcements
         ORDER BY published_at DESC`
      );
      return rows.map(mapAnnouncement);
    },

    async listPublicPreview(): Promise<PublicPreview> {
      const pool = getPool();
      const eventsResult = await pool.query(
        `SELECT id, slug, title, month_label, date_time, mode, location, summary, image_key
         FROM events
         ORDER BY date_time ASC
         LIMIT 3`
      );
      const announcementsResult = await pool.query(
        `SELECT id, title, body, tag, published_at
         FROM announcements
         ORDER BY published_at DESC
         LIMIT 3`
      );
      return {
        events: eventsResult.rows.map((row) => ({
          id: row.id,
          slug: row.slug,
          title: row.title,
          month_label: row.month_label,
          date_time: toIsoString(row.date_time),
          mode: row.mode,
          location: row.location,
          summary: row.summary,
          image_key: row.image_key ?? undefined,
        })),
        announcements: announcementsResult.rows.map(mapAnnouncement),
      };
    },

    async listEvents(userId) {
      const { rows } = await getPool().query(
        `SELECT ${EVENT_COLUMNS}, ${EVENT_AGGREGATES}
         ${EVENT_FROM}
         GROUP BY e.id
         ORDER BY e.date_time ASC`,
        [userId]
      );
      return rows.map((row) => ({
        ...mapEvent(row),
        registered_count: Number(row.registered_count),
        is_registered: Boolean(row.is_registered),
      })) satisfies DecoratedEvent[];
    },

    async findEvent(idOrSlug, userId) {
      const { rows } = await getPool().query(
        `SELECT ${EVENT_COLUMNS}, ${EVENT_AGGREGATES}
         ${EVENT_FROM}
         WHERE e.slug = $2 OR e.id::text = $2
         GROUP BY e.id`,
        [userId, idOrSlug]
      );
      const row = rows[0];
      if (!row) return null;
      return {
        ...mapEvent(row),
        registered_count: Number(row.registered_count),
        is_registered: Boolean(row.is_registered),
      } satisfies DecoratedEvent;
    },

    async registerForEvent(
      userId,
      email,
      eventId
    ): Promise<RegistrationResult | null> {
      const pool = getPool();
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Ensure parent profile exists so the FK constraint always succeeds.
        await client.query(
          `INSERT INTO profiles (user_id, email)
           VALUES ($1, $2)
           ON CONFLICT (user_id) DO NOTHING`,
          [userId, email]
        );

        const eventExists = await client.query('SELECT capacity FROM events WHERE id = $1', [
          eventId,
        ]);
        if (eventExists.rowCount === 0) {
          await client.query('ROLLBACK');
          return null;
        }

        const inserted = await client.query(
          `INSERT INTO event_registrations (user_id, event_id)
           VALUES ($1, $2)
           ON CONFLICT (user_id, event_id) DO NOTHING
           RETURNING id, registered_at`,
          [userId, eventId]
        );

        if (inserted.rows[0]) {
          await client.query('COMMIT');
          return {
            registration_id: inserted.rows[0].id,
            registered_at: toIsoString(inserted.rows[0].registered_at),
            already_registered: false,
          };
        }

        const existing = await client.query(
          `SELECT id, registered_at
           FROM event_registrations
           WHERE user_id = $1 AND event_id = $2`,
          [userId, eventId]
        );
        await client.query('COMMIT');
        return {
          registration_id: existing.rows[0].id,
          registered_at: toIsoString(existing.rows[0].registered_at),
          already_registered: true,
        };
      } catch (err) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw err;
      } finally {
        client.release();
      }
    },

    async listMyEvents(userId): Promise<RegisteredEvent[]> {
      const { rows } = await getPool().query(
        `SELECT
           r.id AS registration_id,
           e.id AS event_id,
           e.slug, e.title, e.month_label, e.date_time, e.mode, e.location,
           e.summary, e.image_key,
           r.registered_at
         FROM event_registrations r
         INNER JOIN events e ON e.id = r.event_id
         WHERE r.user_id = $1
         ORDER BY e.date_time ASC`,
        [userId]
      );
      return rows.map((row) => ({
        registration_id: row.registration_id,
        event_id: row.event_id,
        slug: row.slug,
        title: row.title,
        month_label: row.month_label,
        date_time: toIsoString(row.date_time),
        mode: row.mode,
        location: row.location,
        summary: row.summary,
        image_key: row.image_key ?? undefined,
        registered_at: toIsoString(row.registered_at),
      }));
    },

    async getBafbInterest(userId) {
      const { rows } = await getPool().query(
        `SELECT id, user_id, track, note, created_at, updated_at
         FROM bafb_early_interest
         WHERE user_id = $1`,
        [userId]
      );
      return rows[0] ? mapBafbInterest(rows[0]) : null;
    },

    async upsertBafbInterest(
      userId,
      email,
      track: BafbTrack,
      note
    ): Promise<BafbInterest> {
      const pool = getPool();
      await pool.query(
        `INSERT INTO profiles (user_id, email)
         VALUES ($1, $2)
         ON CONFLICT (user_id) DO NOTHING`,
        [userId, email]
      );
      const { rows } = await pool.query(
        `INSERT INTO bafb_early_interest (user_id, track, note, created_at, updated_at)
         VALUES ($1, $2, $3, NOW(), NOW())
         ON CONFLICT (user_id) DO UPDATE SET
           track = EXCLUDED.track,
           note = EXCLUDED.note,
           updated_at = NOW()
         RETURNING id, user_id, track, note, created_at, updated_at`,
        [userId, track, note]
      );
      return mapBafbInterest(rows[0]);
    },
  };
}
