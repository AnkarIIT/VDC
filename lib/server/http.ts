import { NextResponse } from 'next/server';
import { verifyToken } from './auth';

/** Parity with the old Express JSON body limit. */
export const MAX_BODY_BYTES = 100_000;

export interface AuthedUser {
  user_id: string;
  email: string;
}

export function apiError(status: number, error: string, code: string): NextResponse {
  return NextResponse.json({ error, code }, { status });
}

export function internalError(): NextResponse {
  return apiError(500, 'An unexpected error occurred.', 'internal_error');
}

/**
 * Wraps a route handler with the centralized error boundary (no leaked stack
 * traces), mirroring the old Express error middleware.
 */
export function jsonRoute<TContext>(
  fn: (request: Request, context: TContext) => Promise<NextResponse>
) {
  return async (request: Request, context: TContext): Promise<NextResponse> => {
    try {
      return await fn(request, context);
    } catch (err) {
      console.error('Unhandled API error:', err);
      return internalError();
    }
  };
}

/**
 * Bearer-token guard. Returns the authed user, or a 401 NextResponse the
 * caller should return as-is:
 *
 *   const auth = await requireAuth(request);
 *   if ('error' in auth) return auth.error;
 */
export async function requireAuth(
  request: Request
): Promise<{ user: AuthedUser } | { error: NextResponse }> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { error: apiError(401, 'Authentication required', 'unauthorized') };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    return { error: apiError(401, 'Invalid or expired session token', 'unauthorized') };
  }
  return { user: { user_id: payload.sub, email: payload.email } };
}

/** Parses a JSON body defensively; null when missing, oversized, or invalid. */
export async function readJsonBody(
  request: Request
): Promise<Record<string, unknown> | null> {
  const length = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) return null;
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
