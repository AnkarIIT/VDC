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
