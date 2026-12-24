'use client';

import NextLink from 'next/link';
import { usePathname, useRouter as useNextRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, type MouseEvent, type ReactNode } from 'react';

/**
 * Compatibility shim over the Next.js App Router navigation APIs.
 *
 * Preserves the legacy SPA router surface (`useRouter()` →
 * `{ pathname, search, navigate }`, `<Link to=…>`) so pages and components
 * migrated from the old Vite single-page app work unchanged.
 *
 * NOTE: `useSearchParams()` requires a <Suspense> boundary above any page
 * that calls `useRouter()` — the app pages wrap their content accordingly.
 */
export function useRouter() {
  const router = useNextRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  const navigate = useCallback(
    (to: string, options?: { replace?: boolean }) => {
      if (options?.replace) {
        router.replace(to);
      } else {
        router.push(to);
      }
    },
    [router]
  );

  return useMemo(
    () => ({ pathname, search: search ? `?${search}` : '', navigate }),
    [pathname, search, navigate]
  );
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
  return (
    <NextLink
      href={to}
      className={className}
      aria-current={ariaCurrent}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        // Modifier-key / middle-click: let the browser handle the link natively.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
          return;
        }
        onClick?.();
      }}
    >
      {children}
    </NextLink>
  );
}
