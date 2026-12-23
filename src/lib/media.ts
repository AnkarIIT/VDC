import type { EventImageKey } from '../types';

export const MEDIA_ASSETS: Record<EventImageKey, string> = {
  campus: '/src/assets/images/vdc_hero_campus_1797920695540.jpg',
  systems: '/src/assets/images/vdc_event_systems_1797920697538.jpg',
  opensource: '/src/assets/images/vdc_event_opensource_1797920697533.jpg',
  flagship: '/src/assets/images/india_night_lights_clean_1797949135412.jpg',
};

export const LOGIN_HERO_IMAGE = '/src/assets/images/vdc_login_studio_1797949352422.jpg';
export const REGISTER_HERO_IMAGE = '/src/assets/images/vdc_register_gate_1797950581853.jpg';

export function getEventImage(key?: EventImageKey): string {
  if (!key) return MEDIA_ASSETS.systems;
  return MEDIA_ASSETS[key] ?? MEDIA_ASSETS.systems;
}

/**
 * Returns a normalized live-event URL only when it is a valid https URL and
 * the event is still in the future. Anything else (http, relative, malformed,
 * past event) is treated as "no live site" so callers fall back to the
 * internal detail page.
 */
export function getSafeLiveUrl(
  liveUrl: string | null | undefined,
  dateTimeISO?: string,
  now: Date = new Date()
): string | null {
  if (!liveUrl) return null;
  if (dateTimeISO) {
    const when = new Date(dateTimeISO);
    if (!Number.isNaN(when.getTime()) && when.getTime() < now.getTime()) return null;
  }
  try {
    const parsed = new URL(liveUrl);
    if (parsed.protocol !== 'https:' || !parsed.hostname) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

/** Hostname for display chips, e.g. "ignition.vasudevai.in". */
export function formatLiveHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export function formatEventDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(date) + ' IST';
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}
