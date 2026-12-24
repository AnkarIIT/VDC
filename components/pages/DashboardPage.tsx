'use client';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Bookmark, Calendar, Globe, MapPin, RefreshCw } from 'lucide-react';
import { BafbInterestSection } from '@/components/BafbInterestSection';
import { Reveal } from '@/components/Motion';
import { ProgressTicks, type TickState } from '@/components/ProgressTicks';
import { ConfirmedBadge } from '@/components/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  buildJourneyMonths,
  computeQuarterProgress,
  getDaysUntil,
  getInterestMatchCounts,
  getRelativeCountdown,
  isFutureEvent,
  matchEventInterests,
  pickSpotlightEvent,
  rankRecommendedEvents,
} from '@/lib/dashboard';
import { formatEventDate, formatLiveHost, formatShortDate, getEventImage, getSafeLiveUrl } from '@/lib/media';
import { Link } from '@/lib/router';
import type { Announcement, BafbInterest, EventItem } from '@/lib/types';

const CARD = 'rounded-lg border border-[#2A2926] bg-[#141412]';

function KpiCard({
  label,
  value,
  unit,
  ticks,
  tickLabel,
  children,
}: {
  label: string;
  value: string;
  unit?: string;
  ticks: TickState[];
  tickLabel: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`${CARD} p-5 flex flex-col gap-3`}>
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A8881] truncate">
        {label}
      </p>
      <p className="font-mono text-[28px] leading-none font-medium tabular-nums text-[#F4F3EF]">
        {value}
        {unit && <span className="ml-1.5 text-sm text-[#8A8881]">{unit}</span>}
      </p>
      <ProgressTicks ticks={ticks} label={tickLabel} />
      {children}
    </div>
  );
}

export function DashboardPage() {
  const { profile } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [bafbInterest, setBafbInterest] = useState<BafbInterest | null>(null);
  const [loading, setLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [announcementsError, setAnnouncementsError] = useState(false);
  const [bafbError, setBafbError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setEventsError(null);
      setAnnouncementsError(false);
      setBafbError(false);
      // Per-section loading: one failing request must not blank the dashboard.
      const [ev, ann, bafb] = await Promise.allSettled([
        api.getEvents(),
        api.getAnnouncements(),
        api.getBafbInterest(),
      ]);
      if (!active) return;
      if (ev.status === 'fulfilled') {
        setEvents(ev.value);
      } else {
        setEventsError(ev.reason instanceof Error ? ev.reason.message : 'Unable to load your sessions.');
      }
      if (ann.status === 'fulfilled') {
        setAnnouncements(ann.value);
      } else {
        setAnnouncementsError(true);
      }
      if (bafb.status === 'fulfilled') {
        setBafbInterest(bafb.value);
      } else {
        setBafbError(true);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [retryKey]);

  const sortedEvents = useMemo(
    () =>
      [...events].sort(
        (a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime()
      ),
    [events]
  );

  const confirmedCount = useMemo(
    () => events.filter((e) => e.is_registered).length,
    [events]
  );

  const spotlightEvent = useMemo(() => pickSpotlightEvent(sortedEvents), [sortedEvents]);
  const isConfirmedSpotlight = Boolean(spotlightEvent?.is_registered);
  const spotlightLiveUrl = spotlightEvent
    ? getSafeLiveUrl(spotlightEvent.live_url, spotlightEvent.date_time)
    : null;
  const spotlightDays = spotlightEvent ? getDaysUntil(spotlightEvent.date_time) : null;

  const quarterProgress = useMemo(() => computeQuarterProgress(events), [events]);
  const journeyPct = events.length > 0 ? Math.round((confirmedCount / events.length) * 100) : 0;

  const recommended = useMemo(
    () => rankRecommendedEvents(sortedEvents, profile?.interests ?? [], 2, spotlightEvent?.id ?? null),
    [sortedEvents, profile?.interests, spotlightEvent]
  );
  const interestCounts = useMemo(
    () => getInterestMatchCounts(sortedEvents, profile?.interests ?? []),
    [sortedEvents, profile?.interests]
  );
  const matchedOpenSessions = useMemo(
    () =>
      sortedEvents.filter(
        (e) =>
          !e.is_registered &&
          isFutureEvent(e) &&
          matchEventInterests(e, profile?.interests ?? []).length > 0
      ).length,
    [sortedEvents, profile?.interests]
  );

  const journeyMonths = useMemo(() => buildJourneyMonths(sortedEvents), [sortedEvents]);
  const maxQuarterTotal = Math.max(1, ...quarterProgress.map((q) => q.total));
  const maxInterest = Math.max(1, ...interestCounts.map((c) => c.count));

  const eventTicks: TickState[] = sortedEvents.map((e) =>
    e.is_registered ? 'done' : isFutureEvent(e) ? 'open' : 'past'
  );
  const quarterTicks: TickState[] = quarterProgress.map((q) =>
    q.total > 0 && q.confirmed === q.total ? 'done' : q.confirmed > 0 ? 'open' : 'none'
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0 animate-hero-rise" style={{ animationDelay: '30ms' }}>
          <p className="font-mono text-xs text-[#6BC2C5]">
            VDC Member · {profile?.institution || 'Vasudev Developer Community'}
          </p>
          <h1 className="font-hero mt-2 text-3xl sm:text-4xl font-semibold tracking-[-0.025em] leading-[1.08] text-[#F4F3EF]">
            {profile?.full_name || 'Member'}
          </h1>
          {profile?.interests && profile.interests.length > 0 && (
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#8A8881]">
              {profile.interests.join(' · ')}
            </p>
          )}
        </div>
        <span className="inline-flex shrink-0 items-center rounded-full border border-[#2A2926] px-3 py-1.5 font-mono text-xs tabular-nums text-[#B9B7B0]">
          2027 · Jan–Nov
        </span>
      </section>

      {eventsError && (
        <div
          className="animate-panel-fade flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/40 bg-[#141412] px-4 py-3 text-sm text-red-300"
          role="alert"
        >
          <span>{eventsError}</span>
          <button
            type="button"
            onClick={() => setRetryKey((k) => k + 1)}
            className="tactile-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-red-500/50 px-4 py-1.5 text-sm text-red-200 hover:bg-red-500/10 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* KPI row */}
      {loading ? (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`${CARD} h-[132px] skeleton-shimmer`} />
          ))}
        </div>
      ) : (
        <section aria-label="Your 2027 progress" className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard
            label="Confirmed sessions"
            value={`${confirmedCount} / ${events.length}`}
            ticks={eventTicks}
            tickLabel={`${confirmedCount} of ${events.length} sessions confirmed`}
          >
            <Link
              to="/my-events"
              className="link-sweep inline-flex min-h-[36px] items-center gap-1 text-xs text-[#8A8881] hover:text-[#6BC2C5] transition-colors"
            >
              View My Events
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </KpiCard>

          <KpiCard
            label="2027 journey"
            value={`${journeyPct}%`}
            ticks={quarterTicks}
            tickLabel={`Journey progress across quarters: ${journeyPct}%`}
          >
            <span className="inline-flex min-h-[36px] items-center text-xs text-[#8A8881]">
              by quarter · {quarterProgress.filter((q) => q.total > 0 && q.confirmed === q.total).length} complete
            </span>
          </KpiCard>

          <KpiCard
            label="Next session"
            value={spotlightDays === null ? '—' : String(spotlightDays)}
            unit={spotlightDays === null ? undefined : spotlightDays === 0 ? 'today' : spotlightDays === 1 ? 'day' : 'days'}
            ticks={eventTicks}
            tickLabel={spotlightEvent ? `Next session in ${spotlightDays} days` : 'No upcoming session'}
          >
            {spotlightEvent ? (
              <Link
                to={`/events/${spotlightEvent.id}`}
                className="link-sweep inline-flex min-h-[36px] items-center gap-1 text-xs text-[#8A8881] hover:text-[#6BC2C5] transition-colors"
              >
                <span className="truncate max-w-[180px]">{spotlightEvent.title}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </Link>
            ) : (
              <span className="inline-flex min-h-[36px] items-center text-xs text-[#8A8881]">
                No upcoming sessions
              </span>
            )}
          </KpiCard>

          <KpiCard
            label="Open matches"
            value={String(matchedOpenSessions)}
            unit="sessions"
            ticks={quarterTicks}
            tickLabel="Upcoming sessions matching your interests"
          >
            <Link
              to="/events"
              className="link-sweep inline-flex min-h-[36px] items-center gap-1 text-xs text-[#8A8881] hover:text-[#6BC2C5] transition-colors"
            >
              Browse events
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </KpiCard>
        </section>
      )}

      {/* Journey map + Next session */}
      <section aria-label="2027 journey and next session" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Reveal className="lg:col-span-8" distance="sm">
          <div className={`${CARD} h-full p-5 sm:p-6`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-[#F4F3EF]">2027 Journey Map</h2>
              <span className="font-mono text-xs tabular-nums text-[#6BC2C5]">
                {confirmedCount} of {events.length} sessions confirmed
              </span>
            </div>

            {loading ? (
              <div className="mt-5 h-56 rounded-sm skeleton-shimmer" aria-busy="true" />
            ) : (
              <>
                <div className="mt-5 grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-6 gap-2">
                  {journeyMonths.map((m) => {
                    const cell = (
                      <>
                        <span className="font-mono text-xs tabular-nums">{m.label}</span>
                        <span className="text-[10px] leading-none">
                          {m.state === 'confirmed'
                            ? 'Confirmed'
                            : m.state === 'open'
                              ? 'Open'
                              : m.state === 'past'
                                ? 'Passed'
                                : 'No session'}
                        </span>
                      </>
                    );
                    const cls =
                      m.state === 'confirmed'
                        ? 'border-[#2F9E63]/70 bg-[#14532D]/45 text-[#BBF7D0] hover:bg-[#14532D]/70'
                        : m.state === 'open'
                          ? 'border-[#2C8B8E]/70 bg-[#0D2627]/45 text-[#6BC2C5] hover:bg-[#0D2627]/70'
                          : m.state === 'past'
                            ? 'border-[#2A2926] bg-[#181816] text-[#6D6B65]'
                            : 'border-dashed border-[#23221F] text-[#5B5952]';
                    const base = `flex min-h-[64px] flex-col justify-between rounded-md border p-3 transition-colors ${cls}`;
                    return m.eventId ? (
                      <Link
                        key={m.monthIndex}
                        to={`/events?quarter=${m.quarter}`}
                        aria-label={`${m.label} 2027 — ${m.state}. View ${m.quarter} sessions`}
                        className={`${base} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]`}
                      >
                        {cell}
                      </Link>
                    ) : (
                      <div key={m.monthIndex} className={base} aria-label={`${m.label} 2027 — no session published`}>
                        {cell}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-[#8A8881]">
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="h-2 w-2 rounded-sm bg-[#2F9E63]" /> Confirmed
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="h-2 w-2 rounded-sm bg-[#2C8B8E]" /> Open
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="h-2 w-2 rounded-sm bg-[#3C3A35]" /> Passed
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="h-2 w-2 rounded-sm border border-dashed border-[#3C3A35]" /> No session yet
                  </span>
                  <span className="ml-auto hidden sm:inline">Select a month to open its quarter</span>
                </div>
              </>
            )}
          </div>
        </Reveal>

        <Reveal className="lg:col-span-4" distance="sm" delay={75}>
          <div className={`${CARD} h-full p-5 sm:p-6 flex flex-col`} aria-labelledby="spotlight-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="spotlight-heading" className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A8881]">
                {isConfirmedSpotlight ? 'Next confirmed session' : 'Next open session'}
              </h2>
              {spotlightEvent && isConfirmedSpotlight && <ConfirmedBadge compact />}
            </div>

            {loading ? (
              <div className="mt-4 space-y-3" aria-busy="true">
                <div className="aspect-[16/9] rounded-sm skeleton-shimmer" />
                <div className="h-4 w-24 rounded-sm skeleton-shimmer" />
                <div className="h-6 w-4/5 rounded-sm skeleton-shimmer" />
              </div>
            ) : spotlightEvent ? (
              <div className="mt-4 flex flex-1 flex-col">
                {spotlightLiveUrl ? (
                  <a
                    href={spotlightLiveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${spotlightEvent.title} — visit live event website (opens in new tab)`}
                    className="block aspect-[16/9] overflow-hidden rounded-sm bg-[#181816] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
                  >
                    <img
                      src={getEventImage(spotlightEvent.image_key)}
                      alt={spotlightEvent.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.03]"
                    />
                  </a>
                ) : (
                  <Link
                    to={`/events/${spotlightEvent.id}`}
                    aria-label={spotlightEvent.title}
                    className="block aspect-[16/9] overflow-hidden rounded-sm bg-[#181816] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
                  >
                    <img
                      src={getEventImage(spotlightEvent.image_key)}
                      alt={spotlightEvent.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.03]"
                    />
                  </Link>
                )}

                <p className="mt-4 font-mono text-[11px] tabular-nums text-[#8A8881]">
                  {spotlightEvent.month_label} · {spotlightEvent.mode} ·{' '}
                  <span className="text-[#6BC2C5]">{getRelativeCountdown(spotlightEvent.date_time)}</span>
                </p>
                <h3 className="mt-1.5 text-lg font-semibold leading-snug text-[#F4F3EF]">
                  {spotlightLiveUrl ? (
                    <a
                      href={spotlightLiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${spotlightEvent.title} — visit live event website (opens in new tab)`}
                      className="hover:text-[#6BC2C5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
                    >
                      {spotlightEvent.title}
                    </a>
                  ) : (
                    <Link
                      to={`/events/${spotlightEvent.id}`}
                      className="hover:text-[#6BC2C5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
                    >
                      {spotlightEvent.title}
                    </Link>
                  )}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#B9B7B0]">
                  {spotlightEvent.summary}
                </p>

                <div className="mt-3 space-y-1.5 text-xs text-[#A6A49E]">
                  <p className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-[#6BC2C5]" aria-hidden="true" />
                    {formatEventDate(spotlightEvent.date_time)}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6BC2C5]" aria-hidden="true" />
                    <span className="truncate">{spotlightEvent.location}</span>
                  </p>
                  {spotlightLiveUrl && (
                    <p className="flex items-center gap-1.5 font-mono text-[11px] text-[#6BC2C5]">
                      <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{formatLiveHost(spotlightLiveUrl)}</span>
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 pt-1">
                  {spotlightLiveUrl ? (
                    <a
                      href={spotlightLiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Visit the live event website at ${formatLiveHost(spotlightLiveUrl)} (opens in new tab)`}
                      className="tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#F4F3EF] px-4 py-2 text-sm font-medium text-[#0F0F0E] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
                    >
                      <span>Visit live site</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      to={`/events/${spotlightEvent.id}`}
                      className="tactile-btn inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F4F3EF] px-4 py-2 text-sm font-medium text-[#0F0F0E] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
                    >
                      <span>{isConfirmedSpotlight ? 'View Agenda' : 'Browse & Register'}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                  <Link
                    to={`/events/${spotlightEvent.id}`}
                    className="tactile-btn inline-flex min-h-[44px] items-center rounded-full border border-[#2A2926] px-4 py-2 text-sm font-medium text-[#F4F3EF] hover:border-[#3C3A35] hover:bg-[#141412] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
                  >
                    {spotlightLiveUrl
                      ? isConfirmedSpotlight
                        ? 'View Agenda'
                        : 'Details & Register'
                      : isConfirmedSpotlight
                        ? 'My Events'
                        : 'Edit Interests'}
                  </Link>
                  {!spotlightLiveUrl && isConfirmedSpotlight && (
                    <Link
                      to="/my-events"
                      className="inline-flex min-h-[44px] items-center px-2 text-sm text-[#B9B7B0] hover:text-[#6BC2C5] transition-colors"
                    >
                      <span className="link-sweep">My Events</span>
                    </Link>
                  )}
                  {!spotlightLiveUrl && !isConfirmedSpotlight && (
                    <Link
                      to="/profile"
                      className="inline-flex min-h-[44px] items-center px-2 text-sm text-[#B9B7B0] hover:text-[#6BC2C5] transition-colors"
                    >
                      <span className="link-sweep">Edit Interests</span>
                    </Link>
                  )}
                </div>

                {recommended.length > 0 && (
                  <div className="mt-5 border-t border-[#2A2926] pt-4">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A8881]">
                      Also matched for you
                    </p>
                    <ul className="mt-2 divide-y divide-[#23221F]">
                      {recommended.map(({ event }) => (
                        <li key={event.id}>
                          <Link
                            to={`/events/${event.id}`}
                            className="group flex min-h-[44px] items-center justify-between gap-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium text-[#F4F3EF] group-hover:text-[#6BC2C5] transition-colors">
                                {event.title}
                              </span>
                              <span className="block font-mono text-[11px] tabular-nums text-[#8A8881]">
                                {formatShortDate(event.date_time)} · {event.mode}
                              </span>
                            </span>
                            <ArrowUpRight
                              className="h-4 w-4 shrink-0 text-[#8A8881] transition-all group-hover:text-[#6BC2C5] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                              aria-hidden="true"
                            />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 flex flex-1 flex-col items-start justify-center gap-3 py-8">
                <Calendar className="h-6 w-6 text-[#8A8881]" aria-hidden="true" />
                <p className="text-sm text-[#B9B7B0]">No upcoming sessions are published yet.</p>
                <Link
                  to="/events"
                  className="tactile-btn inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F4F3EF] px-4 py-2 text-sm font-medium text-[#0F0F0E] hover:bg-white"
                >
                  <span>Browse Events</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </Reveal>
      </section>

      {/* Quarter bars + Interest bars */}
      <section aria-label="Quarter and interest breakdown" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Reveal distance="sm">
          <div className={`${CARD} h-full p-5 sm:p-6`}>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-[#F4F3EF]">Sessions by quarter</h2>
              <span className="font-mono text-[11px] tabular-nums text-[#8A8881]">
                <span aria-hidden="true" className="mr-1 inline-block h-2 w-2 rounded-sm bg-[#2C8B8E]" />
                confirmed / total
              </span>
            </div>
            {loading ? (
              <div className="mt-5 h-44 rounded-sm skeleton-shimmer" aria-busy="true" />
            ) : (
              <div className="mt-6 flex items-end justify-around gap-4 px-1">
                {quarterProgress.map((q) => (
                  <div key={q.id} className="flex flex-1 flex-col items-center gap-2">
                    <span className="font-mono text-xs tabular-nums text-[#F4F3EF]">
                      {q.confirmed}/{q.total}
                    </span>
                    <div className="flex h-32 w-full items-end justify-center" aria-hidden="true">
                      <div
                        className="flex w-11 flex-col justify-end overflow-hidden rounded-t-sm bg-[#23221F] sm:w-14"
                        style={{ height: `${Math.max(4, (q.total / maxQuarterTotal) * 100)}%` }}
                      >
                        <div
                          className="w-full bg-[#2C8B8E] transition-all duration-700"
                          style={{ height: q.total > 0 ? `${(q.confirmed / q.total) * 100}%` : '0%' }}
                        />
                      </div>
                    </div>
                    <span className="text-center">
                      <span className="block font-mono text-[11px] tabular-nums text-[#B9B7B0]">{q.id}</span>
                      <span className="block text-[10px] leading-tight text-[#8A8881]">{q.window}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-4 text-xs text-[#8A8881]">
              Monthly Jan–Nov 2027 sessions by chapter quarter.{' '}
              <Link to="/events" className="link-sweep text-[#B9B7B0] hover:text-[#6BC2C5] transition-colors">
                Open calendar
              </Link>
            </p>
          </div>
        </Reveal>

        <Reveal distance="sm" delay={75}>
          <div className={`${CARD} h-full p-5 sm:p-6`}>
            <h2 className="text-base font-semibold text-[#F4F3EF]">Matched to your interests</h2>
            {loading ? (
              <div className="mt-5 space-y-3" aria-busy="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-6 rounded-sm skeleton-shimmer" />
                ))}
              </div>
            ) : interestCounts.length === 0 ? (
              <p className="mt-4 text-sm text-[#8A8881]">
                No interests saved yet.{' '}
                <Link to="/profile" className="link-sweep text-[#6BC2C5] hover:text-[#93D8DA] transition-colors">
                  Update interests
                </Link>
              </p>
            ) : (
              <ul className="mt-5 space-y-3.5">
                {interestCounts.map(({ interest, count }) => (
                  <li key={interest} className="flex items-center gap-3">
                    <span className="w-36 shrink-0 truncate text-sm text-[#B9B7B0]" title={interest}>
                      {interest}
                    </span>
                    <span
                      className="h-2 flex-1 overflow-hidden rounded-full bg-[#23221F]"
                      role="img"
                      aria-label={`${count} upcoming sessions match ${interest}`}
                    >
                      <span
                        className="block h-full rounded-full bg-[#2C8B8E] transition-all duration-700"
                        style={{ width: `${(count / maxInterest) * 100}%` }}
                      />
                    </span>
                    <span className="w-8 shrink-0 text-right font-mono text-xs tabular-nums text-[#F4F3EF]">
                      {count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs text-[#8A8881]">
              Upcoming open sessions matching each of your profile focus areas.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Quick actions */}
      <section aria-label="Quick actions" className={`${CARD} flex flex-wrap items-center gap-2 p-3`}>
        <Link
          to="/events"
          className="tactile-btn inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#2A2926] px-4 py-2 text-sm font-medium text-[#F4F3EF] hover:border-[#3C3A35] hover:bg-[#0F0F0E] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
        >
          <span>Browse Events</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/my-events"
          className="tactile-btn inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#2A2926] px-4 py-2 text-sm font-medium text-[#F4F3EF] hover:border-[#3C3A35] hover:bg-[#0F0F0E] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
        >
          <span>My Events</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/profile"
          className="tactile-btn inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#2A2926] px-4 py-2 text-sm font-medium text-[#F4F3EF] hover:border-[#3C3A35] hover:bg-[#0F0F0E] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
        >
          <span>Update Interests</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <a
          href="#bafb-interest"
          className="tactile-btn ml-auto inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F4F3EF] px-4 py-2 text-sm font-medium text-[#0F0F0E] hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
        >
          <Bookmark className="h-4 w-4" aria-hidden="true" />
          <span>Express BAFB Interest</span>
        </a>
      </section>

      {/* Announcements */}
      <section aria-labelledby="announcements-heading" className={`${CARD} p-5 sm:p-6`}>
        <div className="flex items-baseline justify-between gap-3 border-b border-[#2A2926] pb-4">
          <h2 id="announcements-heading" className="text-base font-semibold text-[#F4F3EF]">
            Announcements
          </h2>
          {!loading && !announcementsError && announcements.length > 0 && (
            <span className="font-mono text-[11px] tabular-nums text-[#8A8881]">
              {announcements.length}
            </span>
          )}
        </div>
        {loading ? (
          <div className="mt-5 space-y-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 rounded-sm skeleton-shimmer" />
            ))}
          </div>
        ) : announcementsError ? (
          <p className="mt-4 text-sm text-red-300" role="alert">
            Announcements could not be loaded.{' '}
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="link-sweep text-red-200 cursor-pointer"
            >
              Retry
            </button>
          </p>
        ) : announcements.length === 0 ? (
          <p className="mt-4 text-sm text-[#8A8881]">No announcements yet. Community updates will appear here.</p>
        ) : (
          <div className="divide-y divide-[#23221F]">
            {announcements.map((item, idx) => (
              <Reveal key={item.id} delay={idx * 60} distance="sm">
                <article className="group grid grid-cols-1 gap-2 py-5 md:grid-cols-12 md:gap-6 items-baseline">
                  <div className="font-mono text-xs tabular-nums text-[#8A8881] transition-colors group-hover:text-[#6BC2C5] md:col-span-3">
                    {formatShortDate(item.published_at)} · {item.tag}
                  </div>
                  <div className="md:col-span-9">
                    <h3 className="text-[16px] font-semibold leading-snug text-[#F4F3EF]">{item.title}</h3>
                    <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#B3B1AA]">{item.body}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* BAFB 2027 Early Interest (Strictly Separate) */}
      <section id="bafb-interest" aria-label="Flagship early interest" className="scroll-mt-24 pt-2">
        {bafbError && !loading ? (
          <div className={`${CARD} p-5 text-sm text-red-300`} role="alert">
            Your BAFB 2027 early-interest status could not be loaded.{' '}
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="link-sweep text-red-200 cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          !loading && <BafbInterestSection interest={bafbInterest} onUpdated={setBafbInterest} />
        )}
      </section>
    </div>
  );
}
