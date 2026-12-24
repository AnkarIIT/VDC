import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Announcement,
  BafbInterest,
  BafbTrack,
  Profile,
  RegisteredEvent,
} from '@/lib/types';
import { hashPassword, verifyPassword } from './auth';
import {
  DEMO_BAFB,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  DEMO_PROFILE,
  DEMO_REGISTRATIONS,
  DEMO_USER_ID,
  FEATURED_EVENT_LIVE_URL,
  FEATURED_EVENT_SLUG,
  SEED_ANNOUNCEMENTS,
  SEED_EVENTS,
} from './seed';
import type {
  DecoratedEvent,
  EventRecord,
  EventRegistration,
  PublicPreview,
  RegistrationResult,
  StoreOps,
  StoredUser,
  UpdateProfileInput,
} from './types';

interface StoreState {
  users: StoredUser[];
  profiles: Profile[];
  announcements: Announcement[];
  events: EventRecord[];
  // Structurally separate collections mirroring the PostgreSQL schema in
  // db/migrations/001_init.sql — BAFB interest is never mixed with registrations.
  event_registrations: EventRegistration[];
  bafb_early_interest: BafbInterest[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'vdc-store.json');

// Cached on globalThis so Next.js hot reloads keep the live store in memory.
const globalRef = globalThis as unknown as { __vdcJsonStore?: StoreState };

function createDefaultStore(): StoreState {
  return {
    users: [],
    profiles: [],
    announcements: SEED_ANNOUNCEMENTS,
    events: SEED_EVENTS,
    event_registrations: [],
    bafb_early_interest: [],
  };
}

function loadStore(): StoreState {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreState>;
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        profiles: Array.isArray(parsed.profiles) ? parsed.profiles : [],
        announcements:
          Array.isArray(parsed.announcements) && parsed.announcements.length > 0
            ? parsed.announcements
            : SEED_ANNOUNCEMENTS,
        events:
          Array.isArray(parsed.events) && parsed.events.length > 0
            ? parsed.events
            : SEED_EVENTS,
        event_registrations: Array.isArray(parsed.event_registrations)
          ? parsed.event_registrations
          : [],
        bafb_early_interest: Array.isArray(parsed.bafb_early_interest)
          ? parsed.bafb_early_interest
          : [],
      };
    }
  } catch (err) {
    console.warn('Could not load existing store file, initializing clean seed:', err);
  }
  return createDefaultStore();
}

function saveStore(state: StoreState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist local store:', err);
  }
}

// Backfill for stores persisted before live_url/image_key existed: normalize
// the fields on every event and ensure the featured event carries its live URL.
function backfillEventFields(state: StoreState): void {
  let changed = false;
  for (const event of state.events) {
    if (event.live_url === undefined) {
      event.live_url = event.slug === FEATURED_EVENT_SLUG ? FEATURED_EVENT_LIVE_URL : null;
      changed = true;
    }
    if (event.slug === FEATURED_EVENT_SLUG && !event.live_url) {
      event.live_url = FEATURED_EVENT_LIVE_URL;
      changed = true;
    }
  }
  if (changed) saveStore(state);
}

function ensureDemoAccount(state: StoreState): void {
  const existing = state.users.find(
    (u) => u.user_id === DEMO_USER_ID || u.email.toLowerCase() === DEMO_EMAIL
  );
  const now = new Date().toISOString();
  const { hash, salt } = hashPassword(DEMO_PASSWORD);

  if (existing) {
    if (
      existing.email !== DEMO_EMAIL ||
      !verifyPassword(DEMO_PASSWORD, existing.password_salt, existing.password_hash)
    ) {
      existing.email = DEMO_EMAIL;
      existing.password_hash = hash;
      existing.password_salt = salt;
      const existingProfile = state.profiles.find((p) => p.user_id === existing.user_id);
      if (existingProfile) {
        existingProfile.email = DEMO_EMAIL;
        existingProfile.updated_at = now;
      }
      saveStore(state);
    }
    return;
  }

  state.users.push({
    user_id: DEMO_USER_ID,
    email: DEMO_EMAIL,
    password_hash: hash,
    password_salt: salt,
    provider: 'email',
    created_at: now,
  });

  if (!state.profiles.some((p) => p.user_id === DEMO_USER_ID)) {
    state.profiles.push({
      user_id: DEMO_USER_ID,
      email: DEMO_EMAIL,
      full_name: DEMO_PROFILE.full_name,
      institution: DEMO_PROFILE.institution,
      interests: DEMO_PROFILE.interests,
      onboarding_completed: true,
      updated_at: now,
    });
  }

  // Two confirmed monthly events (leaving March, August & October open to
  // test live registration).
  for (const reg of DEMO_REGISTRATIONS) {
    const alreadyExists = state.event_registrations.some(
      (r) => r.user_id === DEMO_USER_ID && r.event_id === reg.event_id
    );
    if (!alreadyExists) {
      state.event_registrations.push({
        id: reg.id,
        user_id: DEMO_USER_ID,
        event_id: reg.event_id,
        registered_at: reg.registered_at,
      });
    }
  }

  // Separate BAFB 2027 early-interest entry (never shown inside My Events).
  if (!state.bafb_early_interest.some((b) => b.user_id === DEMO_USER_ID)) {
    state.bafb_early_interest.push({
      id: DEMO_BAFB.id,
      user_id: DEMO_USER_ID,
      track: DEMO_BAFB.track,
      note: DEMO_BAFB.note,
      created_at: DEMO_BAFB.created_at,
      updated_at: DEMO_BAFB.created_at,
    });
  }

  saveStore(state);
}

function getState(): StoreState {
  if (!globalRef.__vdcJsonStore) {
    const state = loadStore();
    backfillEventFields(state);
    ensureDemoAccount(state);
    globalRef.__vdcJsonStore = state;
  }
  return globalRef.__vdcJsonStore;
}

function getOrCreateProfile(state: StoreState, userId: string, email: string): Profile {
  let profile = state.profiles.find((p) => p.user_id === userId);
  if (!profile) {
    profile = {
      user_id: userId,
      email,
      full_name: '',
      institution: '',
      interests: [],
      onboarding_completed: false,
      updated_at: new Date().toISOString(),
    };
    state.profiles.push(profile);
    saveStore(state);
  }
  return profile;
}

function decorateEvent(state: StoreState, event: EventRecord, userId: string): DecoratedEvent {
  const registrations = state.event_registrations.filter((r) => r.event_id === event.id);
  const isRegistered = registrations.some((r) => r.user_id === userId);
  return {
    ...event,
    registered_count: registrations.length,
    is_registered: isRegistered,
  };
}

/**
 * File-backed store for local development (zero setup). State persists to
 * data/vdc-store.json; on Render set DATABASE_URL to use the Postgres store.
 */
export function getJsonStore(): StoreOps {
  return {
    async findUserByEmail(email) {
      return getState().users.find((u) => u.email === email) ?? null;
    },

    async createUser({ userId, email, password, provider }) {
      const state = getState();
      const { hash, salt } = password ? hashPassword(password) : { hash: '', salt: '' };
      const user: StoredUser = {
        user_id: userId,
        email,
        password_hash: hash,
        password_salt: salt,
        provider,
        created_at: new Date().toISOString(),
      };
      state.users.push(user);
      saveStore(state);
      return user;
    },

    async getOrCreateProfile(userId, email) {
      return getOrCreateProfile(getState(), userId, email);
    },

    async updateProfile(userId, email, patch: UpdateProfileInput) {
      const state = getState();
      const profile = getOrCreateProfile(state, userId, email);
      profile.full_name = patch.full_name;
      profile.institution = patch.institution;
      profile.interests = patch.interests;
      profile.onboarding_completed = patch.onboarding_completed;
      profile.updated_at = new Date().toISOString();
      saveStore(state);
      return profile;
    },

    async listAnnouncements() {
      return [...getState().announcements].sort(
        (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
      );
    },

    async listPublicPreview(): Promise<PublicPreview> {
      const state = getState();
      const events = [...state.events]
        .sort((a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime())
        .slice(0, 3)
        .map((event) => ({
          id: event.id,
          slug: event.slug,
          title: event.title,
          month_label: event.month_label,
          date_time: event.date_time,
          mode: event.mode,
          location: event.location,
          summary: event.summary,
          image_key: event.image_key,
        }));
      const announcements = [...state.announcements]
        .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime())
        .slice(0, 3);
      return { events, announcements };
    },

    async listEvents(userId) {
      const state = getState();
      return [...state.events]
        .sort((a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime())
        .map((event) => decorateEvent(state, event, userId));
    },

    async findEvent(idOrSlug, userId) {
      const state = getState();
      const event = state.events.find((e) => e.id === idOrSlug || e.slug === idOrSlug);
      return event ? decorateEvent(state, event, userId) : null;
    },

    async registerForEvent(
      userId,
      email,
      eventId
    ): Promise<RegistrationResult | null> {
      const state = getState();
      const event = state.events.find((e) => e.id === eventId);
      if (!event) return null;

      getOrCreateProfile(state, userId, email);

      const existing = state.event_registrations.find(
        (r) => r.user_id === userId && r.event_id === event.id
      );
      if (existing) {
        return {
          registration_id: existing.id,
          registered_at: existing.registered_at,
          already_registered: true,
        };
      }

      const registration: EventRegistration = {
        id: crypto.randomUUID(),
        user_id: userId,
        event_id: event.id,
        registered_at: new Date().toISOString(),
      };
      state.event_registrations.push(registration);
      saveStore(state);
      return {
        registration_id: registration.id,
        registered_at: registration.registered_at,
        already_registered: false,
      };
    },

    async listMyEvents(userId): Promise<RegisteredEvent[]> {
      const state = getState();
      return state.event_registrations
        .filter((r) => r.user_id === userId)
        .map((r) => {
          const event = state.events.find((e) => e.id === r.event_id);
          if (!event) return null;
          return {
            registration_id: r.id,
            event_id: event.id,
            slug: event.slug,
            title: event.title,
            month_label: event.month_label,
            date_time: event.date_time,
            mode: event.mode,
            location: event.location,
            summary: event.summary,
            image_key: event.image_key,
            registered_at: r.registered_at,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
        .sort((a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime());
    },

    async getBafbInterest(userId) {
      return getState().bafb_early_interest.find((b) => b.user_id === userId) ?? null;
    },

    async upsertBafbInterest(
      userId,
      email,
      track: BafbTrack,
      note
    ): Promise<BafbInterest> {
      const state = getState();
      getOrCreateProfile(state, userId, email);
      const now = new Date().toISOString();
      const existing = state.bafb_early_interest.find((b) => b.user_id === userId);

      if (existing) {
        existing.track = track;
        existing.note = note;
        existing.updated_at = now;
        saveStore(state);
        return existing;
      }

      const record: BafbInterest = {
        id: crypto.randomUUID(),
        user_id: userId,
        track,
        note,
        created_at: now,
        updated_at: now,
      };
      state.bafb_early_interest.push(record);
      saveStore(state);
      return record;
    },
  };
}
