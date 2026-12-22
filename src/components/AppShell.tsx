import { useState, type ReactNode } from 'react';
import { Calendar, CheckCircle2, Home, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link, useRouter } from '../lib/router';

interface NavItem {
  label: string;
  to: string;
  icon: typeof Home;
  match: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: Home, match: (p) => p === '/dashboard' },
  {
    label: 'Events',
    to: '/events',
    icon: Calendar,
    match: (p) => p === '/events' || p.startsWith('/events/'),
  },
  { label: 'My Events', to: '/my-events', icon: CheckCircle2, match: (p) => p === '/my-events' },
  { label: 'Profile', to: '/profile', icon: User, match: (p) => p === '/profile' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname, navigate } = useRouter();
  const { logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = () => {
    setLoggingOut(true);
    logout();
    navigate('/', { replace: true });
    setLoggingOut(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0F0F0E] text-[#F4F3EF]">
      <header className="sticky top-0 z-30 h-14 md:h-16 border-b border-[#2A2926] bg-[#0F0F0E]/92 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
          <Link
            to="/dashboard"
            className="text-[17px] font-bold tracking-[-0.03em] text-[#F4F3EF] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
          >
            VDC
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1 text-sm transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-[#F4F3EF] font-medium' : 'text-[#8A8881] hover:text-[#F4F3EF]'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 -bottom-0.5 h-[1.5px] origin-left bg-[#2C8B8E] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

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
        className="animate-page-enter flex-1 mx-auto w-full max-w-6xl px-5 sm:px-8 pt-8 pb-28 md:py-14"
      >
        {children}
      </main>

      <footer className="hidden md:block border-t border-[#2A2926]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 sm:px-8 py-7 text-xs text-[#8A8881]">
          <span>Vasudev Developer Community · An initiative by Vasudev AI</span>
          <span>vdc.vasudevai.in</span>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#2A2926] bg-[#0F0F0E]/96 backdrop-blur-md pb-safe"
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
                  className={`absolute top-0 inset-x-4 h-[1.5px] bg-[#2C8B8E] transition-transform duration-250 ${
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
  );
}
