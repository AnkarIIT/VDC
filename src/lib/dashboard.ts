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

/**
 * Returns a calm relative countdown label comparing the event timestamp to today.
 */
export function getRelativeCountdown(isoDate: string): string {
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime())) return 'Upcoming';

  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  if (diffMs < 0) return 'Session passed';

  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

/**
 * Matches a member's saved interests deterministically against an event's text.
 */
export function matchEventInterests(event: EventItem, interests: string[]): string[] {
  if (!interests || interests.length === 0) return [];
  const haystack = [
    event.title,
    event.summary,
    event.description,
    event.mode,
    ...event.agenda,
  ]
    .join(' ')
    .toLowerCase();

  return interests.filter((interest) => {
    const keywords = INTEREST_KEYWORDS[interest] ?? [interest.toLowerCase()];
    return keywords.some((word) => haystack.includes(word));
  });
}

export interface RankedEvent {
  event: EventItem;
  matchedInterests: string[];
}

/**
 * Returns unregistered upcoming sessions ranked by interest overlap, then date.
 */
export function rankRecommendedEvents(
  events: EventItem[],
  interests: string[],
  limit = 3
): RankedEvent[] {
  const unregistered = events.filter((e) => !e.is_registered);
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
