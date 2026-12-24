import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { signToken } from '@/lib/server/auth';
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

  if (!isValidEmail(rawEmail)) {
    return apiError(400, 'Enter a valid email address.', 'invalid_email');
  }
  if (password.length < 8) {
    return apiError(400, 'Password must be at least 8 characters.', 'weak_password');
  }

  try {
    const store = await getStore();
    const existing = await store.findUserByEmail(rawEmail);
    if (existing) {
      return apiError(
        409,
        'An account with this email already exists. Please sign in.',
        'email_exists'
      );
    }

    const userId = crypto.randomUUID();
    await store.createUser({ userId, email: rawEmail, password, provider: 'email' });
    const profile = await store.getOrCreateProfile(userId, rawEmail);
    const token = signToken({ sub: userId, email: rawEmail });
    return NextResponse.json({ token, profile }, { status: 201 });
  } catch (err) {
    console.error('POST /api/auth/signup failed:', err);
    return apiError(500, 'An unexpected error occurred.', 'internal_error');
  }
}
