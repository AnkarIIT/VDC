import { NextResponse } from 'next/server';
import { isPgMode } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'vdc-platform',
    storage: isPgMode() ? 'postgres' : 'json-file',
    note: 'VDC Member & Event Platform — Next.js full-stack (pages + API routes).',
  });
}
