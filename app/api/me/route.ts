import { NextResponse } from 'next/server';
import { internalError, requireAuth } from '@/lib/server/http';
import { getStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if ('error' in auth) return auth.error;

  try {
    const store = await getStore();
    const profile = await store.getOrCreateProfile(auth.user.user_id, auth.user.email);
    return NextResponse.json(profile);
  } catch (err) {
    console.error('GET /api/me failed:', err);
    return internalError();
  }
}
