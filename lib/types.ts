export const INTEREST_OPTIONS = [
  'Software Dev',
  'AI & ML',
  'Open Source',
  'Projects & Innovation',
  'Learning & Knowledge Sharing',
  'Community & Collaboration',
] as const;

export const BAFB_TRACKS = ['Builder', 'Student', 'Researcher', 'Mentor'] as const;
export type BafbTrack = (typeof BAFB_TRACKS)[number];

export const DEMO_PREVIEW_ACCOUNT = {
  email: 'demo.vasudevai.com',
  password: 'vdc2027',
  displayName: 'Aarav Mehta',
} as const;

export interface Profile {
  user_id: string;
  email: string;
  full_name: string;
  institution: string;
  interests: string[];
  onboarding_completed: boolean;
  updated_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  tag: string;
  published_at: string;
}

export type EventImageKey = 'campus' | 'systems' | 'opensource' | 'flagship';

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  month_label: string;
  date_time: string;
  mode: 'Online' | 'In-Person' | 'Hybrid';
  location: string;
  summary: string;
  description: string;
  agenda: string[];
  capacity: number;
  registered_count: number;
  is_registered: boolean;
  image_key?: EventImageKey;
  /** Working live website for this event (https only), or null when none is published. */
  live_url?: string | null;
}

export interface RegisteredEvent {
  registration_id: string;
  event_id: string;
  slug: string;
  title: string;
  month_label: string;
  date_time: string;
  mode: 'Online' | 'In-Person' | 'Hybrid';
  location: string;
  summary: string;
  image_key?: EventImageKey;
  registered_at: string;
}

export interface RegisterEventResponse {
  status: 'confirmed';
  already_registered: boolean;
  registration_id: string;
  event_id: string;
  registered_at: string;
}

export interface BafbInterest {
  id: string;
  user_id: string;
  track: BafbTrack;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  token: string;
  profile: Profile;
}
