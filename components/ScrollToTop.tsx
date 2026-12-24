'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Replicates the legacy router's scroll-to-top behaviour on every
 * in-app navigation (the old History API router scrolled in navigate()).
 */
export function ScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}
