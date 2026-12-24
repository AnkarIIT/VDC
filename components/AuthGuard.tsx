'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/context/AuthContext';

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0F0F0E] text-sm text-[#8A8881]">
      Loading VDC Member Platform...
    </div>
  );
}

/**
 * Guard for member routes — mirrors the legacy SPA route guard:
 * - not signed in → /login
 * - onboarding incomplete → /onboarding
 * - onboarding complete but standing on /onboarding → /dashboard
 *
 * `shell` wraps the child in the member AppShell (sidebar layout); pass
 * `shell={false}` for bare pages such as onboarding.
 */
export function AuthGuard({ children, shell = true }: { children: ReactNode; shell?: boolean }) {
  const { profile, loading, isAuthenticated } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (profile && !profile.onboarding_completed) {
      if (pathname !== '/onboarding') router.replace('/onboarding');
      return;
    }
    if (pathname === '/onboarding') router.replace('/dashboard');
  }, [loading, isAuthenticated, profile, pathname, router]);

  if (loading) return <LoadingScreen />;
  if (!isAuthenticated) return null;
  if (profile && !profile.onboarding_completed && pathname !== '/onboarding') return null;
  if (profile && profile.onboarding_completed && pathname === '/onboarding') return null;

  return shell ? <AppShell>{children}</AppShell> : <>{children}</>;
}

/** Guard for /login and /register: signed-in users are redirected onward. */
export function GuestGuard({ children }: { children: ReactNode }) {
  const { profile, loading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || !isAuthenticated) return;
    router.replace(profile && !profile.onboarding_completed ? '/onboarding' : '/dashboard');
  }, [loading, isAuthenticated, profile, router]);

  if (loading) return <LoadingScreen />;
  if (isAuthenticated) return null;
  return <>{children}</>;
}
