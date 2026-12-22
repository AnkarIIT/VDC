import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Calendar, MapPin } from 'lucide-react';
import { BafbInterestSection } from '../components/BafbInterestSection';
import { EventCard } from '../components/EventCard';
import { Reveal } from '../components/Motion';
import { ConfirmedBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  computeQuarterProgress,
  getRelativeCountdown,
  rankRecommendedEvents,
} from '../lib/dashboard';
import { formatEventDate, formatShortDate, getEventImage } from '../lib/media';
import { Link } from '../lib/router';
import type { Announcement, BafbInterest, EventItem } from '../types';

export function DashboardPage() {
  const { profile } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [bafbInterest, setBafbInterest] = useState<BafbInterest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [evData, annData, bafbData] = await Promise.all([
          api.getEvents(),
          api.getAnnouncements(),
          api.getBafbInterest(),
        ]);
        if (!active) return;
        setEvents(evData);
        setAnnouncements(annData);
        setBafbInterest(bafbData);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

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

  const nextConfirmed = useMemo(() => {
    const now = Date.now();
    const upcomingConfirmed = sortedEvents.filter(
      (e) => e.is_registered && new Date(e.date_time).getTime() >= now
    );
    if (upcomingConfirmed.length > 0) return upcomingConfirmed[0];
    return sortedEvents.find((e) => e.is_registered) ?? null;
  }, [sortedEvents]);

  const spotlightEvent = nextConfirmed ?? sortedEvents[0] ?? null;
  const isConfirmedSpotlight = Boolean(nextConfirmed);

  const quarterProgress = useMemo(() => computeQuarterProgress(events), [events]);
  const totalRatio = events.length > 0 ? confirmedCount / events.length : 0;

  const recommended = useMemo(
    () => rankRecommendedEvents(sortedEvents, profile?.interests ?? [], 3),
    [sortedEvents, profile?.interests]
  );

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* 1. Unboxed Member Greeting & Linked Counters */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-8 border-b border-[#2A2926] pb-9">
        <div className="min-w-0 animate-hero-rise" style={{ animationDelay: '30ms' }}>
          <p className="font-mono text-xs text-[#6BC2C5]">
            VDC Member · {profile?.institution || 'Vasudev Developer Community'}
          </p>
          <h1 className="font-hero mt-2 text-3xl sm:text-4xl lg:text-[46px] font-semibold tracking-[-0.025em] leading-[1.08] text-[#F4F3EF]">
            {profile?.full_name || 'Member'}
          </h1>
          {profile?.interests && profile.interests.length > 0 && (
            <p className="mt-3 text-sm text-[#8A8881]">{profile.interests.join(' · ')}</p>
          )}
        </div>

        <div
          className="flex items-center gap-10 shrink-0 animate-hero-rise"
          style={{ animationDelay: '100ms' }}
        >
          <div>
            <p className="font-mono text-3xl font-medium tabular-nums text-[#F4F3EF]">
              {confirmedCount}
            </p>
            <Link
              to="/my-events"
              className="link-sweep mt-1 inline-block text-xs text-[#8A8881] hover:text-[#F4F3EF] transition-colors"
            >
              Confirmed events
            </Link>
          </div>
          <div className="h-10 w-px bg-[#2A2926]" aria-hidden="true" />
          <div>
            <p className="font-mono text-3xl font-medium tabular-nums text-[#F4F3EF]">
              {events.length}
            </p>
            <Link
              to="/events"
              className="link-sweep mt-1 inline-block text-xs text-[#8A8881] hover:text-[#F4F3EF] transition-colors"
            >
              2027 sessions
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div
          className="animate-panel-fade border-t border-b border-red-500/40 py-3 text-sm text-red-300"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* 2. Next Confirmed Session Spotlight & Quick Actions */}
      <section aria-labelledby="spotlight-heading" className="space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div className="flex items-center gap-3">
            <h2
              id="spotlight-heading"
              className="font-mono text-xs uppercase tracking-[0.08em] text-[#8A8881]"
            >
              {isConfirmedSpotlight ? 'Next confirmed session' : 'Next open session'}
            </h2>
            {spotlightEvent && (
              <span className="font-mono text-xs text-[#6BC2C5] tabular-nums">
                · {getRelativeCountdown(spotlightEvent.date_time)}
              </span>
            )}
          </div>
          {isConfirmedSpotlight && <ConfirmedBadge />}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 aspect-[16/10] rounded-sm skeleton-shimmer" />
            <div className="lg:col-span-7 space-y-4">
              <div className="h-4 w-32 rounded-sm skeleton-shimmer" />
              <div className="h-9 w-4/5 rounded-sm skeleton-shimmer" />
              <div className="h-14 w-full rounded-sm skeleton-shimmer" />
            </div>
          </div>
        ) : spotlightEvent ? (
          <div className="animate-hero-rise grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center" style={{ animationDelay: '130ms' }}>
            <Link
              to={`/events/${spotlightEvent.id}`}
              className="group lg:col-span-5 aspect-[16/10] overflow-hidden rounded-sm bg-[#181816] block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
            >
              <img
                src={getEventImage(spotlightEvent.image_key)}
                alt={spotlightEvent.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
              />
            </Link>

            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-2.5">
                <p className="font-mono text-xs text-[#8A8881] tabular-nums">
                  {spotlightEvent.month_label} · {spotlightEvent.mode}
                </p>
                <h3 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] leading-[1.15] text-[#F4F3EF]">
                  <Link
                    to={`/events/${spotlightEvent.id}`}
                    className="hover:text-[#6BC2C5] transition-colors"
                  >
                    {spotlightEvent.title}
                  </Link>
                </h3>
                <p className="max-w-2xl text-[15px] leading-relaxed text-[#B9B7B0]">
                  {spotlightEvent.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#A6A49E]">
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-[#6BC2C5]" aria-hidden="true" />
                  {formatEventDate(spotlightEvent.date_time)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#6BC2C5]" aria-hidden="true" />
                  {spotlightEvent.location}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to={`/events/${spotlightEvent.id}`}
                  className="tactile-btn group inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F4F3EF] px-5 py-2.5 text-sm font-medium text-[#0F0F0E] hover:bg-white whitespace-nowrap"
                >
                  <span>{isConfirmedSpotlight ? 'View Agenda' : 'Browse & Register'}</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>

                {isConfirmedSpotlight ? (
                  <Link
                    to="/my-events"
                    className="tactile-btn inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#2A2926] px-5 py-2.5 text-sm font-medium text-[#F4F3EF] hover:border-[#3C3A35] hover:bg-[#141412] whitespace-nowrap"
                  >
                    My Events
                  </Link>
                ) : (
                  <Link
                    to="/profile"
                    className="tactile-btn inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#2A2926] px-5 py-2.5 text-sm font-medium text-[#F4F3EF] hover:border-[#3C3A35] hover:bg-[#141412] whitespace-nowrap"
                  >
                    Edit Interests
                  </Link>
                )}

                <Link
                  to="/events"
                  className="group inline-flex min-h-[44px] items-center gap-1 px-2 text-sm text-[#B9B7B0] hover:text-[#6BC2C5] transition-colors whitespace-nowrap"
                >
                  <span className="link-sweep">All sessions</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {/* 3. Compact 2027 Phase Progress Rail (Jan–Nov monthly sessions only) */}
      <Reveal>
        <section
          aria-labelledby="phase-rail-heading"
          className="border-t border-b border-[#2A2926] py-9 space-y-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2
                id="phase-rail-heading"
                className="font-roadmap text-xl font-semibold tracking-[-0.015em] text-[#F4F3EF]"
              >
                2027 chapter progress
              </h2>
              <p className="mt-1 text-xs text-[#8A8881]">
                Monthly Jan–Nov sessions by quarter. Select any phase to open it on Events.
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#6BC2C5]">
              {confirmedCount} / {events.length} confirmed
            </span>
          </div>

          <div className="relative">
            {/* Desktop progress rail */}
            <div
              aria-hidden="true"
              className="hidden sm:block absolute left-0 right-0 top-[6px] h-px bg-[#2A2926]"
            />
            <div
              aria-hidden="true"
              className="hidden sm:block absolute left-0 right-0 top-[6px] h-[1.5px] origin-left bg-[#2C8B8E] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ transform: `scaleX(${Math.max(0.04, totalRatio)})` }}
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 sm:gap-8">
              {quarterProgress.map((q) => {
                const hasConfirmed = q.confirmed > 0;
                const isComplete = q.total > 0 && q.confirmed === q.total;
                return (
                  <Link
                    key={q.id}
                    to={`/events?quarter=${q.id}`}
                    className="group relative flex flex-col pt-3 sm:pt-7 pb-1 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
                  >
                    <span
                      aria-hidden="true"
                      className={`hidden sm:block absolute left-0 top-[1px] h-[11px] w-[11px] rounded-full border transition-all duration-250 ${
                        isComplete
                          ? 'border-[#86EFAC] bg-[#166534]'
                          : hasConfirmed
                            ? 'border-[#6BC2C5] bg-[#2C8B8E]'
                            : 'border-[#3C3A35] bg-[#0F0F0E] group-hover:border-[#6BC2C5]/70'
                      }`}
                    />
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                      <span className="text-[#8A8881] group-hover:text-[#6BC2C5] transition-colors">
                        {q.phase} · {q.id}
                      </span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-[#8A8881] opacity-0 -translate-x-0.5 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-[#6BC2C5]"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="font-roadmap mt-1.5 text-base font-medium text-[#F4F3EF] group-hover:text-[#6BC2C5] transition-colors">
                      {q.label}
                    </p>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-[#8A8881]">
                      {q.window} ·{' '}
                      <span className={hasConfirmed ? 'text-[#86EFAC]' : 'text-[#B9B7B0]'}>
                        {q.confirmed}/{q.total} confirmed
                      </span>
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </Reveal>

      {/* 4. Matched to Your Interests (Recommended Unregistered Sessions) */}
      <section aria-labelledby="recommended-heading" className="space-y-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#2A2926] pb-4">
          <div>
            <h2
              id="recommended-heading"
              className="text-2xl font-semibold tracking-[-0.02em] text-[#F4F3EF]"
            >
              Matched to your interests
            </h2>
            <p className="mt-1 text-xs text-[#8A8881]">
              Open monthly sessions ranked by your profile focus areas.
            </p>
          </div>
          <Link
            to="/events"
            className="group inline-flex items-center gap-1 text-sm text-[#B9B7B0] hover:text-[#6BC2C5] transition-colors whitespace-nowrap"
          >
            <span className="link-sweep">All events</span>
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="aspect-[16/10] rounded-sm skeleton-shimmer" />
            ))}
          </div>
        ) : recommended.length === 0 ? (
          <div className="py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2A2926]">
            <div>
              <p className="text-lg font-semibold text-[#F4F3EF]">
                Every published monthly session is confirmed
              </p>
              <p className="mt-1 text-sm text-[#8A8881]">
                View your confirmed seats and agendas anytime inside My Events.
              </p>
            </div>
            <Link
              to="/my-events"
              className="tactile-btn inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#F4F3EF] px-5 py-2 text-sm font-medium text-[#0F0F0E] hover:bg-white self-start sm:self-auto whitespace-nowrap"
            >
              <span>Open My Events</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
            {recommended.map(({ event, matchedInterests }, idx) => (
              <Reveal key={event.id} delay={idx * 75} distance="md" className="flex flex-col">
                <div className="mb-2.5 h-4 text-[11px] font-mono text-[#6BC2C5] truncate">
                  {matchedInterests.length > 0
                    ? `Matches: ${matchedInterests.slice(0, 2).join(' · ')}`
                    : 'Open 2027 session'}
                </div>
                <div className="flex-1">
                  <EventCard event={event} />
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* 5. Announcements — Clean Editorial Ledger */}
      <section aria-labelledby="announcements-heading" className="space-y-6">
        <Reveal distance="sm" className="border-b border-[#2A2926] pb-4">
          <h2
            id="announcements-heading"
            className="font-serif text-2xl sm:text-[26px] font-semibold tracking-[-0.015em] text-[#F4F3EF]"
          >
            Announcements
          </h2>
        </Reveal>

        {loading ? (
          <div className="space-y-4">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="h-16 rounded-sm skeleton-shimmer" />
            ))}
          </div>
        ) : (
          <div className="divide-y divide-[#2A2926] border-b border-[#2A2926]">
            {announcements.map((item, idx) => (
              <Reveal key={item.id} delay={idx * 60} distance="sm">
                <article className="group py-6 -mx-3 px-3 rounded-lg grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8 items-baseline transition-colors duration-200 hover:bg-[#141412]/80">
                  <div className="md:col-span-3 text-xs text-[#8A8881] font-mono tabular-nums transition-colors group-hover:text-[#6BC2C5]">
                    {formatShortDate(item.published_at)} · {item.tag}
                  </div>
                  <div className="md:col-span-9 space-y-1.5">
                    <h3 className="font-serif text-[19px] font-semibold leading-snug text-[#F4F3EF] transition-transform duration-200 group-hover:translate-x-0.5">
                      {item.title}
                    </h3>
                    <p className="max-w-2xl text-sm leading-relaxed text-[#B3B1AA]">{item.body}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* 6. BAFB 2027 Early Interest (Strictly Separate) */}
      <Reveal className="pt-4 border-t border-[#2A2926]">
        <section aria-label="Flagship early interest" className="pt-10">
          {!loading && (
            <BafbInterestSection interest={bafbInterest} onUpdated={setBafbInterest} />
          )}
        </section>
      </Reveal>
    </div>
  );
}
