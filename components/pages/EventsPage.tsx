'use client';
import { useEffect, useMemo, useState } from 'react';
import { EventCard } from '@/components/EventCard';
import { FeaturedEventCard } from '@/components/FeaturedEventCard';
import {
  EventsChapterFilter,
  getEventQuarter,
  type QuarterFilter,
} from '@/components/EventsChapterFilter';
import { Reveal } from '@/components/Motion';
import { api } from '@/lib/api';
import { getSafeLiveUrl } from '@/lib/media';
import { Link, useRouter } from '@/lib/router';
import type { EventItem } from '@/lib/types';

type ModeFilter = 'All' | 'Online' | 'In-Person' | 'Hybrid';
const MODE_FILTERS: ModeFilter[] = ['All', 'Online', 'In-Person', 'Hybrid'];
const VALID_QUARTERS: QuarterFilter[] = ['ALL', 'Q1', 'Q2', 'Q3', 'Q4'];

function parseQuarterParam(search: string): QuarterFilter {
  const params = new URLSearchParams(search);
  const raw = (params.get('quarter') ?? '').toUpperCase() as QuarterFilter;
  return VALID_QUARTERS.includes(raw) ? raw : 'ALL';
}

export function EventsPage() {
  const { search } = useRouter();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [quarterFilter, setQuarterFilter] = useState<QuarterFilter>(() =>
    parseQuarterParam(search)
  );

  useEffect(() => {
    setQuarterFilter(parseQuarterParam(search));
  }, [search]);
  const [modeFilter, setModeFilter] = useState<ModeFilter>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.getEvents();
        if (active) setEvents(data);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load events.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const quarterCounts = useMemo<Record<QuarterFilter, number>>(() => {
    const counts: Record<QuarterFilter, number> = {
      ALL: 0,
      Q1: 0,
      Q2: 0,
      Q3: 0,
      Q4: 0,
    };
    for (const event of events) {
      if (modeFilter !== 'All' && event.mode !== modeFilter) continue;
      counts.ALL += 1;
      counts[getEventQuarter(event.date_time)] += 1;
    }
    return counts;
  }, [events, modeFilter]);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      if (modeFilter !== 'All' && event.mode !== modeFilter) return false;
      if (quarterFilter !== 'ALL' && getEventQuarter(event.date_time) !== quarterFilter) {
        return false;
      }
      return true;
    });
  }, [events, modeFilter, quarterFilter]);

  // The featured (live_url) event gets the rich preview card above the grid
  // instead of appearing as a plain card in it.
  const featuredEvent =
    filteredEvents.find((e) => getSafeLiveUrl(e.live_url, e.date_time)) ?? null;
  const gridEvents = featuredEvent
    ? filteredEvents.filter((e) => e.id !== featuredEvent.id)
    : filteredEvents;

  const resetFilters = () => {
    setQuarterFilter('ALL');
    setModeFilter('All');
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#2A2926] pb-7">
        <div className="animate-hero-rise" style={{ animationDelay: '30ms' }}>
          <p className="font-mono text-xs text-[#6BC2C5]">January – November 2027</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F3EF]">
            Community Events
          </h1>
          <p className="mt-2 max-w-xl text-[15px] text-[#B9B7B0]">
            Explore monthly sessions by 2027 chapter quarter or format, then confirm your seat once.
          </p>
        </div>

        <div
          className="flex items-center gap-6 overflow-x-auto max-w-full animate-hero-rise"
          style={{ animationDelay: '100ms' }}
          role="group"
          aria-label="Filter events by mode"
        >
          {MODE_FILTERS.map((mode) => {
            const active = modeFilter === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => setModeFilter(mode)}
                className={`relative pb-2 text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[#F4F3EF] font-medium'
                    : 'text-[#8A8881] hover:text-[#F4F3EF]'
                }`}
              >
                {mode}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-[#2C8B8E] transition-transform duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive 2027 Chapter Timeline Filter */}
      {!loading && events.length > 0 && (
        <div className="animate-hero-rise" style={{ animationDelay: '140ms' }}>
          <EventsChapterFilter
            selectedQuarter={quarterFilter}
            onSelectQuarter={setQuarterFilter}
            counts={quarterCounts}
            visibleCount={filteredEvents.length}
            hasModeFilter={modeFilter !== 'All'}
            onResetAll={resetFilters}
          />
        </div>
      )}

      {error && (
        <div
          className="animate-panel-fade border-t border-b border-red-500/40 py-3 text-sm text-red-300"
          role="alert"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-8">
          <div className="h-24 rounded-sm skeleton-shimmer" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div key={idx} className="aspect-[16/10] rounded-sm skeleton-shimmer" />
            ))}
          </div>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div
          key={`empty-${quarterFilter}-${modeFilter}`}
          className="animate-panel-fade py-16 text-center border-b border-[#2A2926]"
        >
          <p className="text-lg font-semibold text-[#F4F3EF]">
            No matching sessions in this view
          </p>
          <p className="mt-1.5 text-sm text-[#8A8881]">
            {quarterFilter !== 'ALL' && modeFilter !== 'All'
              ? `No ${modeFilter.toLowerCase()} events scheduled for ${quarterFilter} 2027.`
              : 'Reset filters to browse the full January–November 2027 calendar.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {quarterFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setQuarterFilter('ALL')}
                className="tactile-btn min-h-[42px] rounded-full border border-[#2C8B8E]/80 px-4 py-2 text-sm text-[#6BC2C5] hover:bg-[#0D2627] cursor-pointer"
              >
                Show all quarters
              </button>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="tactile-btn min-h-[42px] rounded-full border border-[#2A2926] px-4 py-2 text-sm text-[#F4F3EF] hover:border-[#3C3A35] cursor-pointer"
            >
              Reset all filters
            </button>
          </div>
        </div>
      ) : (
        <div key={`${quarterFilter}-${modeFilter}`} className="animate-panel-fade">
          {featuredEvent && (
            <div className="mb-10">
              <FeaturedEventCard event={featuredEvent} />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
            {gridEvents.map((event, idx) => (
              <Reveal key={event.id} delay={idx * 65} distance="sm">
                <EventCard event={event} />
              </Reveal>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-[#8A8881] pt-2">
        Building AI for Bharat 2027 (December 2027) is tracked separately via early interest on the{' '}
        <Link to="/dashboard" className="underline underline-offset-4 text-[#F4F3EF] hover:text-[#6BC2C5] transition-colors">
          Dashboard
        </Link>
        .
      </p>
    </div>
  );
}
