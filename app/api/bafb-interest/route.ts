import { NextResponse } from 'next/server';
import { apiError, internalError, readJsonBody, requireAuth } from '@/lib/server/http';
import { ALLOWED_BAFB_TRACKS } from '@/lib/server/seed';
import { getStore } from '@/lib/server/store';
import type { BafbTrack } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if ('error' in auth) return auth.error;

  try {
    const store = await getStore();
    const record = await store.getBafbInterest(auth.user.user_id);
    return NextResponse.json(record);
  } catch (err) {
    console.error('GET /api/bafb-interest failed:', err);
    return internalError();
  }
}

// Separate resource & storage collection for BAFB 2027 Early Interest.
export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if ('error' in auth) return auth.error;

  const body = await readJsonBody(request);
  if (!body) {
    return apiError(400, 'Request body must be valid JSON.', 'bad_request');
  }
  const rawTrack = typeof body.track === 'string' ? body.track.trim() : '';
  const note = typeof body.note === 'string' ? body.note.trim() : '';

  if (!(ALLOWED_BAFB_TRACKS as readonly string[]).includes(rawTrack)) {
    return apiError(
      400,
      `Track must be one of: ${ALLOWED_BAFB_TRACKS.join(', ')}`,
      'bad_request'
    );
  }
  if (note.length > 600) {
    return apiError(400, 'Note must be 600 characters or fewer.', 'bad_request');
  }

  try {
    const store = await getStore();
    const existing = await store.getBafbInterest(auth.user.user_id);
    const record = await store.upsertBafbInterest(
      auth.user.user_id,
      auth.user.email,
      rawTrack as BafbTrack,
      note
    );
    return NextResponse.json(record, { status: existing ? 200 : 201 });
  } catch (err) {
    console.error('POST /api/bafb-interest failed:', err);
    return internalError();
  }
}
