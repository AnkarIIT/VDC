'use client';
import { Bookmark, Check } from 'lucide-react';

/**
 * Distinct semantic indicators:
 * - Confirmed monthly event registration: solid forest green
 * - BAFB 2027 early interest: midnight teal outline
 */
export function ConfirmedBadge({
  compact = false,
  animate = false,
}: {
  compact?: boolean;
  animate?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm bg-[#166534] px-2 py-0.5 text-[11px] font-medium tracking-wide text-[#F0FDF4] whitespace-nowrap shrink-0 ${
        animate ? 'animate-confirm-pop' : ''
      }`}
    >
      <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
      {compact ? 'Confirmed' : 'Confirmed Registration'}
    </span>
  );
}

export function EarlyInterestBadge({ animate = false }: { animate?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border border-[#2C8B8E]/80 bg-[#0D2627]/55 px-2 py-0.5 text-[11px] font-medium tracking-wide text-[#6BC2C5] whitespace-nowrap shrink-0 ${
        animate ? 'animate-confirm-pop' : ''
      }`}
    >
      <Bookmark className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
      Early Interest Logged
    </span>
  );
}
