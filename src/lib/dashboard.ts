import { getEventQuarter, type QuarterFilter } from '../components/EventsChapterFilter';
import type { EventItem } from '../types';

type QuarterKey = Exclude<QuarterFilter, 'ALL'>;

export interface QuarterProgressItem {
  id: QuarterKey;
  phase: string;
  label: string;
  window: string;
  total: number;
  confirmed: number;
}

const QUARTER_META: Omit<QuarterProgressItem, 'total' | 'confirmed'>[] = [
  { id: 'Q1', phase: 'Phase I', label: 'Foundation', window: 'Jan – Mar' },
  { id: 'Q2', phase: 'Phase II', label: 'Expansion', window: 'Apr – Jun' },
  { id: 'Q3', phase: 'Phase III', label: 'Acceleration', window: 'Jul – Sep' },
  { id: 'Q4', phase: 'Phase IV', label: 'Execution', window: 'Oct – Nov' },
];

const INTEREST_KEYWORDS: Record<string, string[]> = {
  'Software Dev': ['rust', 'api', 'backend', 'postgres', 'postgresql', 'architecture', 'web', 'typescript', 'systems', 'engineering', 'react', 'axum', 'sqlx', 'mobile'],
  'AI & ML': ['ai', 'ml', 'language model', 'llm', 'indic', 'eval', 'evaluation', 'benchmark', 'quantization', 'inference', 'bafb', 'dataset'],
  'Open Source': ['open source', 'open-source', 'maintainer', 'pull request', 'pr', 'issue', 'contribution', 'repository', 'sprint', 'triage'],
  'Projects & Innovation': ['prototype', 'project', 'build', 'readiness', 'clinic', 'scoping', 'product', 'local-first', 'resilient'],
  'Learning & Knowledge Sharing': ['workshop', 'walkthrough', 'lab', 'clinic', 'hands-on', 'q&a', 'session', 'review', 'benchmark'],
  'Community & Collaboration': ['community', 'campus', 'mentor', 'peer', 'pairing', 'table', 'meetup', 'collaborat', 'hybrid', 'in-person'],
};

function istDayKey(date: Date): string {
  // YYYY-MM-DD in Asia/Kolkata, so "today"/"tomorrow" follow the IST calendar.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/** Whole calendar days (IST) from today until the target date; null if invalid/past. */
export function getDaysUntil(isoDate: string, now: Date = new Date()): number | null {
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime()) || target.getTime() < now.getTime()) return null;
  const dayMs = 24 * 60 * 60 * 1000;
  const from = Date.parse(`${istDayKey(now)}T00:00:00Z`);
  const to = Date.parse(`${istDayKey(target)}T00:00:00Z`);
  return Math.round((to - from) / dayMs);
}

/**
 * Returns a calm relative countdown label comparing the event timestamp to today.
 */
export function getRelativeCountdown(isoDate: string, now: Date = new Date()): string {
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime())) return 'Upcoming';
  if (target.getTime() < now.getTime()) return 'Session passed';

  const days = getDaysUntil(isoDate, now);
  if (days === null || days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

export function isFutureEvent(event: EventItem, now: Date = new Date()): boolean {
  const when = new Date(event.date_time);
  return !Number.isNaN(when.getTime()) && when.getTime() >= now.getTime();
}

/**
 * The single "next event" definition used across the dashboard:
 * next upcoming confirmed session, else the soonest upcoming session,
 * else null. Past events are never picked.
 */
export function pickSpotlightEvent(events: EventItem[], now: Date = new Date()): EventItem | null {
  const future = [...events]
    .filter((e) => isFutureEvent(e, now))
    .sort((a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime());
  return future.find((e) => e.is_registered) ?? future[0] ?? null;
}

/**
 * Matches a member's saved interests deterministically against an event's text.
 */
export function matchEventInterests(event: EventItem, interests: string[]): string[] {
  if (!interests || interests.length === 0) return [];
  // Pad with spaces and normalize punctuation so matches are word-boundary
  // based ("ai" must not match "against", "pr" must not match "process").
  const words = ` ${[
    event.title,
    event.summary,
    event.description,
    event.mode,
    ...event.agenda,
  ]
    .join(' ')
    .toLowerCase()
    .replaceAll(/[^a-z0-9&+]+/g, ' ')} `;

  return interests.filter((interest) => {
    const keywords = INTEREST_KEYWORDS[interest] ?? [interest.toLowerCase()];
    return keywords.some((word) => words.includes(` ${word.toLowerCase()} `));
  });
}

export interface RankedEvent {
  event: EventItem;
  matchedInterests: string[];
}

/**
 * Returns unregistered upcoming sessions ranked by interest overlap, then date.
 * Past sessions and the spotlight event (already featured) are excluded.
 */
export function rankRecommendedEvents(
  events: EventItem[],
  interests: string[],
  limit = 3,
  excludeId?: string | null,
  now: Date = new Date()
): RankedEvent[] {
  const unregistered = events.filter(
    (e) => !e.is_registered && e.id !== excludeId && isFutureEvent(e, now)
  );
  return unregistered
    .map((event) => ({
      event,
      matchedInterests: matchEventInterests(event, interests),
    }))
    .sort((a, b) => {
      if (b.matchedInterests.length !== a.matchedInterests.length) {
        return b.matchedInterests.length - a.matchedInterests.length;
      }
      return new Date(a.event.date_time).getTime() - new Date(b.event.date_time).getTime();
    })
    .slice(0, limit);
}

/**
 * Returns per-quarter confirmed vs. available monthly session totals (Jan–Nov).
 */
export function computeQuarterProgress(events: EventItem[]): QuarterProgressItem[] {
  const buckets: Record<QuarterKey, { total: number; confirmed: number }> = {
    Q1: { total: 0, confirmed: 0 },
    Q2: { total: 0, confirmed: 0 },
    Q3: { total: 0, confirmed: 0 },
    Q4: { total: 0, confirmed: 0 },
  };

  for (const event of events) {
    const q = getEventQuarter(event.date_time);
    buckets[q].total += 1;
    if (event.is_registered) {
      buckets[q].confirmed += 1;
    }
  }

  return QUARTER_META.map((meta) => ({
    ...meta,
    total: buckets[meta.id].total,
    confirmed: buckets[meta.id].confirmed,
  }));
}

export type JourneyMonthState = 'confirmed' | 'open' | 'past' | 'none';

export interface JourneyMonth {
  monthIndex: number; // 0 = Jan … 10 = Nov
  label: string; // Jan, Feb, …
  state: JourneyMonthState;
  quarter: QuarterKey;
  eventId: string | null;
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];

/**
 * Jan–Nov 2027 journey map derived from real events:
 * confirmed (any confirmed session that month) > open (future, unconfirmed)
 * > past (session passed unconfirmed) > none (no session published).
 */
export function buildJourneyMonths(events: EventItem[], now: Date = new Date()): JourneyMonth[] {
  return MONTH_LABELS.map((label, monthIndex) => {
    const quarter = (monthIndex < 3 ? 'Q1' : monthIndex < 6 ? 'Q2' : monthIndex < 9 ? 'Q3' : 'Q4') as QuarterKey;
    const monthEvents = events.filter((e) => {
      const d = new Date(e.date_time);
      return !Number.isNaN(d.getTime()) && d.getUTCMonth() === monthIndex;
    });
    if (monthEvents.length === 0) {
      return { monthIndex, label, state: 'none' as const, quarter, eventId: null };
    }
    const confirmed = monthEvents.find((e) => e.is_registered);
    if (confirmed) return { monthIndex, label, state: 'confirmed' as const, quarter, eventId: confirmed.id };
    const future = monthEvents.find((e) => isFutureEvent(e, now));
    if (future) return { monthIndex, label, state: 'open' as const, quarter, eventId: future.id };
    return { monthIndex, label, state: 'past' as const, quarter, eventId: monthEvents[0].id };
  });
}

export interface InterestMatchCount {
  interest: string;
  count: number;
}

/** Per-interest count of upcoming, unregistered sessions that match. */
export function getInterestMatchCounts(
  events: EventItem[],
  interests: string[],
  now: Date = new Date()
): InterestMatchCount[] {
  const open = events.filter((e) => !e.is_registered && isFutureEvent(e, now));
  return interests.map((interest) => ({
    interest,
    count: open.filter((e) => matchEventInterests(e, [interest]).length > 0).length,
  }));
}
