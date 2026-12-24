import { NextResponse } from 'next/server';
import { internalError } from '@/lib/server/http';
import { getStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

// Public catalog preview for the landing page (no private member data).
export async function GET() {
  try {
    const store = await getStore();
    const preview = await store.listPublicPreview();
    return NextResponse.json(preview);
  } catch (err) {
    console.error('GET /api/public/preview failed:', err);
    return internalError();
  }
}
