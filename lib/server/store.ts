import { getJsonStore } from './json-store';
import { getPgStore } from './pg-store';
import type { StoreOps } from './types';

/** True when DATABASE_URL is configured → PostgreSQL storage mode. */
export function isPgMode(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

const globalRef = globalThis as unknown as { __vdcStore?: Promise<StoreOps> };

/**
 * Returns the active store implementation (singleton per process):
 * - PostgreSQL when DATABASE_URL is set (production / Render)
 * - JSON file store at data/vdc-store.json otherwise (local development)
 */
export function getStore(): Promise<StoreOps> {
  if (!globalRef.__vdcStore) {
    globalRef.__vdcStore = isPgMode() ? getPgStore() : Promise.resolve(getJsonStore());
  }
  return globalRef.__vdcStore;
}
