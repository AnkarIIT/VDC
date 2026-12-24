import { NextResponse } from 'next/server';
import { signToken, verifyPassword } from '@/lib/server/auth';
import { DEMO_EMAIL } from '@/lib/server/seed';
import { apiError, isValidEmail, readJsonBody } from '@/lib/server/http';
import { getStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const body = await readJsonBody(request);
  if (!body) {
    return apiError(400, 'Request body must be valid JSON.', 'bad_request');
  }
  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  // The demo account email is intentionally not a routable address.
  if ((!isValidEmail(rawEmail) && rawEmail !== DEMO_EMAIL) || password.length === 0) {
    return apiError(400, 'Email and password are required.', 'bad_request');
  }

  try {
    const store = await getStore();
    const user = await store.findUserByEmail(rawEmail);
    if (
      !user ||
      user.provider !== 'email' ||
      !verifyPassword(password, user.password_salt, user.password_hash)
    ) {
      return apiError(401, 'Invalid email or password.', 'invalid_credentials');
    }

    const profile = await store.getOrCreateProfile(user.user_id, user.email);
    const token = signToken({ sub: user.user_id, email: user.email });
    return NextResponse.json({ token, profile });
  } catch (err) {
    console.error('POST /api/auth/login failed:', err);
    return apiError(500, 'An unexpected error occurred.', 'internal_error');
  }
}
