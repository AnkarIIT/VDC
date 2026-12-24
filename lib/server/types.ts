import type {
  Announcement,
  BafbInterest,
  BafbTrack,
  EventImageKey,
  EventItem,
  Profile,
  RegisteredEvent,
} from '@/lib/types';

export type EventMode = 'Online' | 'In-Person' | 'Hybrid';

/** User record for the self-managed auth flow (JSON store + auth_users table). */
export interface StoredUser {
  user_id: string;
  email: string;
  password_hash: string;
  password_salt: string;
  provider: 'email' | 'google_demo';
  created_at: string;
}

/** Full event row as stored (no per-user registration decoration yet). */
export interface EventRecord {
  id: string;
  slug: string;
  title: string;
  month_label: string;
  date_time: string;
  mode: EventMode;
  location: string;
  summary: string;
  description: string;
  agenda: string[];
  capacity: number;
  image_key?: EventImageKey;
  /** Working live website for the featured (next/spotlight) event, else null. */
  live_url: string | null;
}

export type DecoratedEvent = EventRecord & {
  registered_count: number;
  is_registered: boolean;
};

export interface EventRegistration {
  id: string;
  user_id: string;
  event_id: string;
  registered_at: string;
}

export interface RegistrationResult {
  registration_id: string;
  registered_at: string;
  already_registered: boolean;
}

/** Event shape returned by GET /api/public/preview (landing page). */
export type PublicPreviewEvent = Pick<
  EventItem,
  | 'id'
  | 'slug'
  | 'title'
  | 'month_label'
  | 'date_time'
  | 'mode'
  | 'location'
  | 'summary'
  | 'image_key'
>;

export interface PublicPreview {
  events: PublicPreviewEvent[];
  announcements: Announcement[];
}

export interface UpdateProfileInput {
  full_name: string;
  institution: string;
  interests: string[];
  onboarding_completed: boolean;
}

/**
 * Data-access contract shared by the JSON file store (local development) and
 * the PostgreSQL store (production, e.g. Render). Route handlers only ever
 * talk to this interface.
 */
export interface StoreOps {
  findUserByEmail(email: string): Promise<StoredUser | null>;
  createUser(input: {
    userId: string;
    email: string;
    password?: string;
    provider: StoredUser['provider'];
  }): Promise<StoredUser>;
  getOrCreateProfile(userId: string, email: string): Promise<Profile>;
  updateProfile(
    userId: string,
    email: string,
    patch: UpdateProfileInput
  ): Promise<Profile>;
  listAnnouncements(): Promise<Announcement[]>;
  listPublicPreview(): Promise<PublicPreview>;
  listEvents(userId: string): Promise<DecoratedEvent[]>;
  /** Finds an event by UUID or slug; null when missing. */
  findEvent(idOrSlug: string, userId: string): Promise<DecoratedEvent | null>;
  /** Idempotent registration; null when the event does not exist. */
  registerForEvent(
    userId: string,
    email: string,
    eventId: string
  ): Promise<RegistrationResult | null>;
  /** Confirmed monthly registrations ONLY — never BAFB early interest. */
  listMyEvents(userId: string): Promise<RegisteredEvent[]>;
  getBafbInterest(userId: string): Promise<BafbInterest | null>;
  upsertBafbInterest(
    userId: string,
    email: string,
    track: BafbTrack,
    note: string
  ): Promise<BafbInterest>;
}
