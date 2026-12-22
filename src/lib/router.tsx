import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

interface RouterContextValue {
  pathname: string;
  search: string;
  navigate: (to: string, options?: { replace?: boolean }) => void;
}

const RouterContext = createContext<RouterContextValue | undefined>(undefined);

function splitLocation(raw: string): { pathname: string; search: string } {
  const normalized = raw.startsWith('/') ? raw : `/${raw}`;
  const queryIdx = normalized.indexOf('?');
  const rawPath = queryIdx >= 0 ? normalized.slice(0, queryIdx) : normalized;
  const search = queryIdx >= 0 ? normalized.slice(queryIdx) : '';
  const pathname = rawPath.length > 1 && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath || '/';
  return { pathname, search };
}

function getCurrentLocation(): { pathname: string; search: string } {
  return splitLocation(`${window.location.pathname || '/'}${window.location.search || ''}`);
}

export function RouterProvider({ children }: { children: ReactNode }) {
  const [loc, setLoc] = useState<{ pathname: string; search: string }>(getCurrentLocation);

  useEffect(() => {
    const handlePopState = () => setLoc(getCurrentLocation());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    const next = splitLocation(to);
    const full = `${next.pathname}${next.search}`;
    const currentFull = `${window.location.pathname}${window.location.search}`;
    if (options?.replace) {
      window.history.replaceState({}, '', full);
    } else if (currentFull !== full) {
      window.history.pushState({}, '', full);
    }
    setLoc(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return (
    <RouterContext.Provider value={{ pathname: loc.pathname, search: loc.search, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used within RouterProvider');
  }
  return ctx;
}

export function Link({
  to,
  className,
  children,
  onClick,
  'aria-current': ariaCurrent,
}: {
  to: string;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
  'aria-current'?: 'page' | undefined;
}) {
  const { navigate } = useRouter();
  return (
    <a
      href={to}
      className={className}
      aria-current={ariaCurrent}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        onClick?.();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}
