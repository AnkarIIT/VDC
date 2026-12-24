import { NextResponse } from 'next/server';
import { apiError, internalError, requireAuth } from '@/lib/server/http';
import { getStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if ('error' in auth) return auth.error;

  try {
    const { id } = await context.params;
    const store = await getStore();
    const event = await store.findEvent(id, auth.user.user_id);
    if (!event) {
      return apiError(404, 'Event not found.', 'not_found');
    }
    return NextResponse.json(event);
  } catch (err) {
    console.error('GET /api/events/[id] failed:', err);
    return internalError();
  }
}
