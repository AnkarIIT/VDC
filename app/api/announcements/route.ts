import { NextResponse } from 'next/server';
import { internalError, requireAuth } from '@/lib/server/http';
import { getStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if ('error' in auth) return auth.error;

  try {
    const store = await getStore();
    const items = await store.listAnnouncements();
    return NextResponse.json(items);
  } catch (err) {
    console.error('GET /api/announcements failed:', err);
    return internalError();
  }
}
