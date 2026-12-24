'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { Calendar, CheckCircle2, Home, LogOut, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { isFutureEvent } from '@/lib/dashboard';
import { Link, useRouter } from '@/lib/router';

interface NavItem {
  label: string;
  to: string;
  icon: typeof Home;
  countKey?: 'open' | 'confirmed';
  match: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', to: '/dashboard', icon: Home, match: (p) => p === '/dashboard' },
  {
    label: 'Events',
    to: '/events',
    icon: Calendar,
    countKey: 'open',
    match: (p) => p === '/events' || p.startsWith('/events/'),
  },
  {
    label: 'My Events',
    to: '/my-events',
    icon: CheckCircle2,
    countKey: 'confirmed',
    match: (p) => p === '/my-events',
  },
  { label: 'Profile', to: '/profile', icon: User, match: (p) => p === '/profile' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname, navigate } = useRouter();
  const { logout, profile } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const [counts, setCounts] = useState<{ open: number; confirmed: number } | null>(null);

  // Sidebar badges come from real event data; failure just hides the counts.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const events = await api.getEvents();
        if (!active) return;
        setCounts({
          open: events.filter((e) => !e.is_registered && isFutureEvent(e)).length,
          confirmed: events.filter((e) => e.is_registered).length,
        });
      } catch {
        if (active) setCounts(null);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    setLoggingOut(true);
    logout();
    navigate('/', { replace: true });
    setLoggingOut(false);
  };

  const displayName = profile?.full_name || 'Member';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'V';

  return (
    <div className="min-h-screen flex bg-[#0F0F0E] text-[#F4F3EF]">
      {/* Desktop left rail (lg+) */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[#2A2926] sticky top-0 h-screen">
        <div className="px-5 pt-6 pb-5 border-b border-[#2A2926]">
          <Link
            to="/dashboard"
            className="text-[17px] font-bold tracking-[-0.03em] text-[#F4F3EF] hover:opacity-85 transition-opacity whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
          >
            VDC
          </Link>
          <Link
            to="/profile"
            className="mt-4 flex items-center gap-3 rounded-md px-2 py-2 -mx-2 hover:bg-[#141412] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
            aria-label={`Profile — ${displayName}`}
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2C8B8E] text-sm font-semibold text-[#F0FDFD]"
            >
              {initial}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-[#F4F3EF]">{displayName}</span>
              <span className="block truncate text-xs text-[#8A8881]">
                {profile?.institution || 'Vasudev Developer Community'}
              </span>
            </span>
          </Link>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-5">
          <p className="px-2 text-[11px] font-mono uppercase tracking-[0.1em] text-[#8A8881]">
            Community
          </p>
          <ul className="mt-2 space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              const Icon = item.icon;
              const count = item.countKey && counts ? counts[item.countKey] : null;
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[44px] items-center justify-between gap-2 rounded-md px-3 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E] ${
                      active
                        ? 'bg-[#1F1F1C] text-[#F4F3EF] font-medium'
                        : 'text-[#B9B7B0] hover:bg-[#141412] hover:text-[#F4F3EF]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2.1 : 1.6} aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {count !== null && (
                      <span className="font-mono text-xs tabular-nums text-[#8A8881] shrink-0">
                        {count}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-[#2A2926] px-3 py-4">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="tactile-btn inline-flex min-h-[44px] w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-sm text-[#F87171] hover:bg-[#141412] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
          >
            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact top bar below lg (sidebar takes over on large screens) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 border-b border-[#2A2926] bg-[#0F0F0E]/92 backdrop-blur-md">
          <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
            <Link
              to="/dashboard"
              className="text-[17px] font-bold tracking-[-0.03em] text-[#F4F3EF] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
            >
              VDC
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="tactile-btn inline-flex min-h-[38px] items-center gap-1.5 text-sm text-[#B9B7B0] hover:text-[#F4F3EF] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        </header>

        <main
          key={pathname}
          className="animate-page-enter flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-8 pb-28 lg:pt-10 lg:pb-14"
        >
          {children}
        </main>

        <footer className="hidden md:block border-t border-[#2A2926]">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 py-7 text-xs text-[#8A8881]">
            <span>Vasudev Developer Community · An initiative by Vasudev AI</span>
            <span>vdc.vasudevai.in</span>
          </div>
        </footer>

        {/* Mobile Bottom Tab Bar (below lg) */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#2A2926] bg-[#0F0F0E]/96 backdrop-blur-md pb-safe"
        >
          <div className="grid grid-cols-4 h-15">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors active:scale-95 ${
                    active ? 'text-[#F4F3EF] font-medium' : 'text-[#8A8881]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 inset-x-4 h-[1.5px] bg-[#2C8B8E] transition-transform duration-300 ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                  <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.1 : 1.6} aria-hidden="true" />
                  <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
