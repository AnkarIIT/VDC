'use client';
export type TickState = 'done' | 'open' | 'past' | 'none';

/**
 * Segmented tick-bar like the reference dashboard's KPI cards: one segment
 * per unit, colored by state. Purely presentational — callers pass real data.
 */
export function ProgressTicks({
  ticks,
  label,
}: {
  ticks: TickState[];
  label: string;
}) {
  return (
    <div className="flex items-center gap-[3px]" role="img" aria-label={label}>
      {ticks.map((state, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`h-[5px] flex-1 rounded-full ${
            state === 'done'
              ? 'bg-[#2F9E63]'
              : state === 'open'
                ? 'bg-[#2C8B8E]'
                : state === 'past'
                  ? 'bg-[#3C3A35]'
                  : 'bg-[#23221F]'
          }`}
        />
      ))}
    </div>
  );
}
