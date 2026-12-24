import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { signToken } from '@/lib/server/auth';
import { apiError, isValidEmail, readJsonBody } from '@/lib/server/http';
import { getStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

// Gated local reviewer flow that stands in for Supabase/Google OAuth during
// preview. Production deployments should replace this with a real OAuth PKCE
// flow and remove this endpoint.
export async function POST(request: Request) {
  const body = await readJsonBody(request) ?? {};
  const rawEmail =
    typeof body.email === 'string' && isValidEmail(body.email.trim().toLowerCase())
      ? body.email.trim().toLowerCase()
      : 'member.demo@vdc.vasudevai.in';

  try {
    const store = await getStore();
    let user = await store.findUserByEmail(rawEmail);
    if (!user) {
      user = await store.createUser({
        userId: crypto.randomUUID(),
        email: rawEmail,
        provider: 'google_demo',
      });
    }

    const profile = await store.getOrCreateProfile(user.user_id, user.email);
    const token = signToken({ sub: user.user_id, email: user.email });
    return NextResponse.json({ token, profile });
  } catch (err) {
    console.error('POST /api/auth/google-demo failed:', err);
    return apiError(500, 'An unexpected error occurred.', 'internal_error');
  }
}
