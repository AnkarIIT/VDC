import { NextResponse } from 'next/server';
import { apiError, internalError, readJsonBody, requireAuth } from '@/lib/server/http';
import { ALLOWED_INTERESTS } from '@/lib/server/seed';
import { getStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request) {
  const auth = await requireAuth(request);
  if ('error' in auth) return auth.error;

  const body = await readJsonBody(request);
  if (!body) {
    return apiError(400, 'Request body must be valid JSON.', 'bad_request');
  }

  const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
  const institution = typeof body.institution === 'string' ? body.institution.trim() : '';
  const rawInterests: unknown[] = Array.isArray(body.interests) ? body.interests : [];
  const onboardingCompleted =
    typeof body.onboarding_completed === 'boolean' ? body.onboarding_completed : true;

  if (fullName.length < 1 || fullName.length > 120) {
    return apiError(400, 'Name must be between 1 and 120 characters.', 'bad_request');
  }
  if (institution.length < 1 || institution.length > 160) {
    return apiError(400, 'Institution must be between 1 and 160 characters.', 'bad_request');
  }

  const allowedSet = new Set<string>(ALLOWED_INTERESTS);
  const cleanInterests: string[] = [];
  for (const item of rawInterests) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!allowedSet.has(trimmed)) {
      return apiError(400, `Unsupported interest: ${trimmed}`, 'bad_request');
    }
    if (!cleanInterests.includes(trimmed)) {
      cleanInterests.push(trimmed);
    }
  }

  if (cleanInterests.length === 0) {
    return apiError(400, 'Select at least one community interest.', 'bad_request');
  }

  try {
    const store = await getStore();
    const profile = await store.updateProfile(auth.user.user_id, auth.user.email, {
      full_name: fullName,
      institution,
      interests: cleanInterests,
      onboarding_completed: onboardingCompleted,
    });
    return NextResponse.json(profile);
  } catch (err) {
    console.error('PUT /api/profile failed:', err);
    return internalError();
  }
}
