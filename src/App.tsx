/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { AppShell } from './components/AppShell';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RouterProvider, useRouter } from './lib/router';
import { DashboardPage } from './pages/DashboardPage';
import { EventDetailPage } from './pages/EventDetailPage';
import { EventsPage } from './pages/EventsPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MyEventsPage } from './pages/MyEventsPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ProfilePage } from './pages/ProfilePage';

function isAuthRoute(pathname: string): boolean {
  return pathname === '/login' || pathname === '/register' || pathname === '/auth';
}

function AppRoutes() {
  const { profile, loading, isAuthenticated } = useAuth();
  const { pathname, navigate } = useRouter();

  useEffect(() => {
    if (loading) return;

    // "/" is always the public editorial landing page.
    if (pathname === '/') {
      return;
    }

    // Auth routes redirect signed-in users straight to dashboard or onboarding.
    if (isAuthRoute(pathname)) {
      if (isAuthenticated) {
        const dest = profile && !profile.onboarding_completed ? '/onboarding' : '/dashboard';
        navigate(dest, { replace: true });
      }
      return;
    }

    // All remaining routes are protected.
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
      return;
    }

    if (profile && !profile.onboarding_completed) {
      if (pathname !== '/onboarding') {
        navigate('/onboarding', { replace: true });
      }
      return;
    }

    if (pathname === '/onboarding') {
      navigate('/dashboard', { replace: true });
    }
  }, [loading, isAuthenticated, profile, pathname, navigate]);

  if (pathname === '/') {
    return <LandingPage />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0F0F0E] text-sm text-[#8A8881]">
        Loading VDC Member Platform...
      </div>
    );
  }

  if (isAuthRoute(pathname)) {
    const initialMode = pathname === '/register' ? 'signup' : 'login';
    return <LoginPage initialMode={initialMode} />;
  }

  if (!isAuthenticated) {
    return <LoginPage initialMode="login" />;
  }

  if (profile && !profile.onboarding_completed) {
    return <OnboardingPage />;
  }

  const eventMatch = pathname.match(/^\/events\/([^/]+)$/);

  return (
    <AppShell>
      {pathname === '/dashboard' && <DashboardPage />}
      {pathname === '/events' && <EventsPage />}
      {eventMatch && <EventDetailPage eventId={decodeURIComponent(eventMatch[1])} />}
      {pathname === '/my-events' && <MyEventsPage />}
      {pathname === '/profile' && <ProfilePage />}
      {pathname !== '/dashboard' &&
        pathname !== '/events' &&
        !eventMatch &&
        pathname !== '/my-events' &&
        pathname !== '/profile' && <DashboardPage />}
    </AppShell>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </RouterProvider>
  );
}
