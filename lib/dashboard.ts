import type { BafbInterest, EventItem, RegisteredEvent } from './types';

export function istDayKey(date: Date): string {
  // YYYY-MM-DD in Asia/Kolkata, so "today"/"tomorrow" follow the IST calendar.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function istDayNumber(key: string): number {
  return Date.parse(`${key}T00:00:00Z`) / (24 * 60 * 60 * 1000);
}

function dayKeyFromNumber(dayNumber: number): string {
  return new Date(dayNumber * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** Whole calendar days (IST) from today until the target date; null if invalid/past. */
export function getDaysUntil(isoDate: string, now: Date = new Date()): number | null {
  const target = new Date(isoDate);
  if (Number.isNaN(target.getTime()) || target.getTime() < now.getTime()) return null;
  return Math.round(istDayNumber(istDayKey(target)) - istDayNumber(istDayKey(now)));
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

export interface ContributionCell {
  dateKey: string; // YYYY-MM-DD (IST)
  count: number;
  actions: string[];
  level: 0 | 1 | 2 | 3 | 4;
  future: boolean;
}

export interface ContributionWeeks {
  /** weeks[col][row], row 0 = Monday … 6 = Sunday */
  weeks: ContributionCell[][];
  totalInWindow: number;
}

/**
 * GitHub-style contribution grid derived from data the API already returns:
 * event registrations (registered_at) and BAFB early interest (created_at).
 * BAFB updates and profile edits are deliberately not counted.
 */
export function buildContributionWeeks(
  registrations: RegisteredEvent[],
  bafbInterest: BafbInterest | null,
  weeksCount = 26,
  now: Date = new Date()
): ContributionWeeks {
  const byDay = new Map<string, string[]>();
  const add = (iso: string | undefined, label: string) => {
    if (!iso) return;
    const when = new Date(iso);
    if (Number.isNaN(when.getTime())) return;
    const key = istDayKey(when);
    const list = byDay.get(key) ?? [];
    list.push(label);
    byDay.set(key, list);
  };

  for (const reg of registrations) {
    add(reg.registered_at, `Registered for ${reg.month_label} session`);
  }
  if (bafbInterest) {
    add(bafbInterest.created_at, 'Expressed BAFB 2027 interest');
  }

  const todayNum = istDayNumber(istDayKey(now));
  const todayDow = new Date(todayNum * 24 * 60 * 60 * 1000).getUTCDay(); // 0 Sun … 6 Sat
  const mondayOffset = (todayDow + 6) % 7; // days since Monday of this week
  const startNum = todayNum - mondayOffset - (weeksCount - 1) * 7;

  let totalInWindow = 0;
  const weeks: ContributionCell[][] = [];
  for (let col = 0; col < weeksCount; col += 1) {
    const week: ContributionCell[] = [];
    for (let row = 0; row < 7; row += 1) {
      const dayNum = startNum + col * 7 + row;
      const dateKey = dayKeyFromNumber(dayNum);
      const actions = byDay.get(dateKey) ?? [];
      const count = actions.length;
      if (dayNum <= todayNum) totalInWindow += count;
      week.push({
        dateKey,
        count,
        actions,
        level: Math.min(count, 4) as ContributionCell['level'],
        future: dayNum > todayNum,
      });
    }
    weeks.push(week);
  }

  return { weeks, totalInWindow };
}
