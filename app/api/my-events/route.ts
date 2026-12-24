import { NextResponse } from 'next/server';
import { internalError, requireAuth } from '@/lib/server/http';
import { getStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

// Strictly returns confirmed monthly event registrations ONLY.
// BAFB 2027 early interest is a separate resource and never appears here.
export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if ('error' in auth) return auth.error;

  try {
    const store = await getStore();
    const items = await store.listMyEvents(auth.user.user_id);
    return NextResponse.json(items);
  } catch (err) {
    console.error('GET /api/my-events failed:', err);
    return internalError();
  }
}
