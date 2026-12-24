import { NextResponse } from 'next/server';
import { apiError, internalError, requireAuth } from '@/lib/server/http';
import { getStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

// Idempotent registration — mirrors PostgreSQL
// UNIQUE (user_id, event_id) + ON CONFLICT DO NOTHING. Repeat submissions
// return the existing confirmed registration instead of duplicating rows.
export async function POST(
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

    const result = await store.registerForEvent(auth.user.user_id, auth.user.email, event.id);
    if (!result) {
      return apiError(404, 'Event not found.', 'not_found');
    }

    return NextResponse.json(
      {
        status: 'confirmed',
        already_registered: result.already_registered,
        registration_id: result.registration_id,
        event_id: event.id,
        registered_at: result.registered_at,
      },
      { status: result.already_registered ? 200 : 201 }
    );
  } catch (err) {
    console.error('POST /api/events/[id]/register failed:', err);
    return internalError();
  }
}
