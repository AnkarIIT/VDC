'use client';
export type QuarterFilter = 'ALL' | 'Q1' | 'Q2' | 'Q3' | 'Q4';

export interface QuarterMeta {
  id: QuarterFilter;
  phase: string;
  label: string;
  window: string;
  summary: string;
  progress: number;
}

export const EVENT_QUARTERS: QuarterMeta[] = [
  {
    id: 'ALL',
    phase: 'Full Year',
    label: 'All 2027',
    window: 'Jan – Nov',
    summary: 'Complete monthly calendar leading up to December 2027.',
    progress: 1,
  },
  {
    id: 'Q1',
    phase: 'Phase I',
    label: 'Foundation',
    window: 'Jan – Mar',
    summary: 'Core architecture workshops, community kickoff, and early campus ties.',
    progress: 0.21,
  },
  {
    id: 'Q2',
    phase: 'Phase II',
    label: 'Expansion',
    window: 'Apr – Jun',
    summary: 'Open-source sprints, maintainer clinics, and peer collaboration across campuses.',
    progress: 0.41,
  },
  {
    id: 'Q3',
    phase: 'Phase III',
    label: 'Acceleration',
    window: 'Jul – Sep',
    summary: 'Resilient systems engineering and larger collaborative builder sessions.',
    progress: 0.61,
  },
  {
    id: 'Q4',
    phase: 'Phase IV',
    label: 'Execution',
    window: 'Oct – Nov',
    summary: 'Final pre-flagship clinics ahead of BAFB 2027 (tracked separately in December).',
    progress: 1,
  },
];

export function getEventQuarter(isoDate: string): Exclude<QuarterFilter, 'ALL'> {
  const month = new Date(isoDate).getUTCMonth(); // 0..11
  if (month <= 2) return 'Q1';
  if (month <= 5) return 'Q2';
  if (month <= 8) return 'Q3';
  return 'Q4';
}

interface EventsChapterFilterProps {
  selectedQuarter: QuarterFilter;
  onSelectQuarter: (quarter: QuarterFilter) => void;
  counts: Record<QuarterFilter, number>;
  visibleCount: number;
  hasModeFilter: boolean;
  onResetAll: () => void;
}

export function EventsChapterFilter({
  selectedQuarter,
  onSelectQuarter,
  counts,
  visibleCount,
  hasModeFilter,
  onResetAll,
}: EventsChapterFilterProps) {
  const activeMeta =
    EVENT_QUARTERS.find((item) => item.id === selectedQuarter) ?? EVENT_QUARTERS[0];
  const progressRatio = activeMeta.progress;

  return (
    <section aria-label="2027 chapter timeline filter" className="space-y-5">
      {/* Horizontal Timeline Rail */}
      <div className="relative">
        <div
          aria-hidden="true"
          className="hidden md:block absolute left-0 right-0 top-[7px] h-px bg-[#2A2926]"
        />
        <div
          aria-hidden="true"
          className="hidden md:block absolute left-0 right-0 top-[7px] h-[1.5px] origin-left bg-[#2C8B8E] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ transform: `scaleX(${progressRatio})` }}
        />

        <div
          role="tablist"
          aria-label="Filter events by 2027 chapter quarter"
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-5 md:gap-6"
        >
          {EVENT_QUARTERS.map((quarter) => {
            const isSelected = selectedQuarter === quarter.id;
            const isReached =
              selectedQuarter === 'ALL'
                ? true
                : quarter.id !== 'ALL' &&
                  quarter.progress <= activeMeta.progress;
            const count = counts[quarter.id] ?? 0;

            return (
              <button
                key={quarter.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectQuarter(quarter.id)}
                className={`group tactile-btn relative flex min-h-[44px] flex-col items-start text-left pt-3 md:pt-7 pb-3 px-2.5 md:px-0 rounded-xl md:rounded-none border md:border-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E] ${
                  isSelected
                    ? 'border-[#2C8B8E] bg-[#0D2627]/45 md:bg-transparent'
                    : 'border-[#2A2926] bg-transparent hover:border-[#3C3A35] md:hover:bg-transparent'
                }`}
              >
                {/* Desktop timeline node dot */}
                <span
                  aria-hidden="true"
                  className={`hidden md:block absolute left-0 top-[2px] h-[11px] w-[11px] rounded-full border transition-all duration-300 ${
                    isSelected
                      ? 'border-[#6BC2C5] bg-[#2C8B8E] scale-125'
                      : isReached
                        ? 'border-[#2C8B8E]/80 bg-[#0D2627]'
                        : 'border-[#3C3A35] bg-[#0F0F0E] group-hover:border-[#6BC2C5]/60'
                  }`}
                />

                <div className="flex w-full items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                  <span
                    className={`transition-colors ${
                      isSelected ? 'text-[#6BC2C5]' : 'text-[#8A8881] group-hover:text-[#B9B7B0]'
                    }`}
                  >
                    {quarter.id === 'ALL' ? 'JAN–NOV' : quarter.id}
                  </span>
                  <span
                    className={`transition-colors ${
                      isSelected ? 'text-[#F4F3EF]' : 'text-[#8A8881]'
                    }`}
                  >
                    {count}
                  </span>
                </div>

                <span
                  className={`mt-1.5 text-sm font-semibold tracking-[-0.01em] transition-colors ${
                    isSelected ? 'text-[#F4F3EF]' : 'text-[#B9B7B0] group-hover:text-[#F4F3EF]'
                  }`}
                >
                  {quarter.label}
                </span>

                <span className="mt-0.5 text-[11px] text-[#8A8881] font-mono tabular-nums">
                  {quarter.phase === 'Full Year' ? 'All quarters' : quarter.window}
                </span>

                <span
                  aria-hidden="true"
                  className={`hidden md:block mt-3 h-[1.5px] w-full origin-left bg-[#2C8B8E] transition-transform duration-300 ${
                    isSelected ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-30'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Chapter Context Strip */}
      <div
        key={selectedQuarter}
        className="animate-panel-fade flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-b border-[#2A2926] py-3.5 text-xs"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-[#6BC2C5]">
            {activeMeta.phase} · {activeMeta.window} 2027
          </span>
          <span aria-hidden="true" className="text-[#3C3A35]">/</span>
          <span className="text-[#B9B7B0]">{activeMeta.summary}</span>
        </div>

        <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums">
          <span className="text-[#8A8881]">
            Showing <span className="text-[#F4F3EF]">{visibleCount}</span>{' '}
            {visibleCount === 1 ? 'session' : 'sessions'}
          </span>
          {(selectedQuarter !== 'ALL' || hasModeFilter) && (
            <button
              type="button"
              onClick={onResetAll}
              className="link-sweep text-[#6BC2C5] hover:text-[#93D8DA] transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
