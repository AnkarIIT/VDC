import { apiError, jsonRoute } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

// Unknown /api/* routes return a clean JSON 404 (parity with the old
// Express catch-all) instead of an HTML not-found page.
function notFound() {
  return apiError(404, 'API endpoint not found', 'not_found');
}

type CatchAllContext = { params: Promise<{ path: string[] }> };

export const GET = jsonRoute<CatchAllContext>(async () => notFound());
export const POST = jsonRoute<CatchAllContext>(async () => notFound());
export const PUT = jsonRoute<CatchAllContext>(async () => notFound());
export const PATCH = jsonRoute<CatchAllContext>(async () => notFound());
export const DELETE = jsonRoute<CatchAllContext>(async () => notFound());
