'use client';

import { useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import { buildContributionWeeks, type ContributionCell } from '@/lib/dashboard';
import type { BafbInterest, RegisteredEvent } from '@/lib/types';

const LEVEL_CLASSES = [
  'bg-[#1D1C1A] border border-[#2A2926]',
  'bg-[#0E3A3B]',
  'bg-[#155E58]',
  'bg-[#1E8A6E]',
  'bg-[#2F9E63]',
] as const;

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatCellDate(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(d);
}

function cellLabel(cell: ContributionCell): string {
  if (cell.future) return `${formatCellDate(cell.dateKey)} — no contributions yet`;
  if (cell.count === 0) return `${formatCellDate(cell.dateKey)} — no contributions`;
  const noun = cell.count === 1 ? 'contribution' : 'contributions';
  return `${formatCellDate(cell.dateKey)} — ${cell.count} ${noun}: ${cell.actions.join('; ')}`;
}

interface ContributionGraphProps {
  registrations: RegisteredEvent[];
  bafbInterest: BafbInterest | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

/**
 * Personal contribution graph (GitHub-style): registrations + BAFB interest
 * derived from existing API timestamps. Not a community leaderboard.
 */
export function ContributionGraph({
  registrations,
  bafbInterest,
  loading,
  error,
  onRetry,
}: ContributionGraphProps) {
  const { weeks, totalInWindow } = useMemo(
    () => buildContributionWeeks(registrations, bafbInterest, 26),
    [registrations, bafbInterest]
  );

  const monthLabels = weeks.map((week, idx) => {
    const month = Number(week[0].dateKey.slice(5, 7)) - 1;
    const prevMonth = idx > 0 ? Number(weeks[idx - 1][0].dateKey.slice(5, 7)) - 1 : -1;
    return month !== prevMonth ? MONTH_LABELS[month] : '';
  });

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A8881]">
          <span className="text-[#6BC2C5]">01 /</span> Your contributions
        </h2>
        {!loading && !error && (
          <p className="font-mono text-xs tabular-nums text-[#6BC2C5]">
            {totalInWindow} contribution{totalInWindow === 1 ? '' : 's'} in the last 26 weeks
          </p>
        )}
      </div>

      {loading ? (
        <div className="mt-5 h-[132px] rounded-sm skeleton-shimmer" aria-busy="true" />
      ) : error ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-red-300" role="alert">
          <span>Your contribution history could not be loaded.</span>
          <button
            type="button"
            onClick={onRetry}
            className="tactile-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-red-500/50 px-4 py-1.5 text-sm text-red-200 hover:bg-red-500/10 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto pb-1">
            <div
              className="flex gap-[3px] w-max"
              role="img"
              aria-label={`${totalInWindow} contributions in the last 26 weeks`}
            >
              {/* Weekday gutter (Mon / Wed / Fri) */}
              <div aria-hidden="true" className="flex flex-col gap-[3px] pt-[18px] pr-1.5">
                {['Mon', '', 'Wed', '', 'Fri', '', ''].map((label, i) => (
                  <span
                    key={i}
                    className="h-[11px] text-[9px] leading-[11px] text-[#8A8881]"
                  >
                    {label}
                  </span>
                ))}
              </div>
              {weeks.map((week, colIdx) => (
                <div key={colIdx} className="flex flex-col gap-[3px]">
                  <span
                    aria-hidden="true"
                    className="h-[15px] text-[10px] leading-[15px] text-[#8A8881] whitespace-nowrap"
                  >
                    {monthLabels[colIdx]}
                  </span>
                  {week.map((cell) => (
                    <span
                      key={cell.dateKey}
                      title={cellLabel(cell)}
                      aria-label={cellLabel(cell)}
                      role="img"
                      className={`block h-[11px] w-[11px] rounded-[2px] ${
                        cell.future ? 'border border-dashed border-[#23221F]' : LEVEL_CLASSES[cell.level]
                      }`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-[#8A8881]">
            <span>
              {totalInWindow === 0
                ? 'Register for a session or express BAFB interest — it will appear here.'
                : 'Hover a square to see that day’s contributions.'}
            </span>
            <span className="ml-auto inline-flex items-center gap-1.5" aria-hidden="true">
              Less
              {LEVEL_CLASSES.map((cls, i) => (
                <span key={i} className={`h-[11px] w-[11px] rounded-[2px] ${cls}`} />
              ))}
              More
            </span>
          </div>
        </>
      )}
    </div>
  );
}
