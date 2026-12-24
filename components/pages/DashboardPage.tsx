'use client';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Calendar, Check, Globe, MapPin, RefreshCw } from 'lucide-react';
import { BafbInterestSection } from '@/components/BafbInterestSection';
import { ContributionGraph } from '@/components/ContributionGraph';
import { FeaturedEventCard } from '@/components/FeaturedEventCard';
import { Reveal } from '@/components/Motion';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { getRelativeCountdown, isFutureEvent } from '@/lib/dashboard';
import { formatEventDate, formatLiveHost, formatShortDate, getSafeLiveUrl } from '@/lib/media';
import { Link } from '@/lib/router';
import type { Announcement, BafbInterest, EventItem, RegisteredEvent } from '@/lib/types';

const CARD = 'rounded-lg border border-[#2A2926] bg-[#141412]';
const EYEBROW = 'font-mono text-[11px] uppercase tracking-[0.08em] text-[#8A8881]';

function monthBadge(dateISO: string): { mon: string; year: string } {
  const d = new Date(dateISO);
  const mon = new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' }).format(d);
  const year = new Intl.DateTimeFormat('en-IN', { year: 'numeric', timeZone: 'Asia/Kolkata' }).format(d);
  return { mon, year };
}

export function DashboardPage() {
  const { profile } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [bafbInterest, setBafbInterest] = useState<BafbInterest | null>(null);
  const [registrations, setRegistrations] = useState<RegisteredEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [announcementsError, setAnnouncementsError] = useState(false);
  const [bafbError, setBafbError] = useState(false);
  const [myEventsError, setMyEventsError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setEventsError(null);
      setAnnouncementsError(false);
      setBafbError(false);
      setMyEventsError(false);
      // Per-section loading: one failing request must not blank the dashboard.
      const [ev, ann, bafb, mine] = await Promise.allSettled([
        api.getEvents(),
        api.getAnnouncements(),
        api.getBafbInterest(),
        api.getMyEvents(),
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
      if (mine.status === 'fulfilled') {
        setRegistrations(mine.value);
      } else {
        setMyEventsError(true);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [retryKey]);

  const upcomingEvents = useMemo(
    () =>
      [...events]
        .filter((e) => isFutureEvent(e))
        .sort((a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime())
        .slice(0, 4),
    [events]
  );
  // Featured (live_url) event renders as the rich preview card above the rows.
  const featuredEvent =
    upcomingEvents.find((e) => getSafeLiveUrl(e.live_url, e.date_time)) ?? null;
  const upcomingRows = featuredEvent
    ? upcomingEvents.filter((e) => e.id !== featuredEvent.id)
    : upcomingEvents;
  const confirmedCount = useMemo(() => events.filter((e) => e.is_registered).length, [events]);
  const openCount = useMemo(
    () => events.filter((e) => !e.is_registered && isFutureEvent(e)).length,
    [events]
  );
  const contributionError = myEventsError || bafbError;
  const retry = () => setRetryKey((k) => k + 1);

  return (
    <div className="space-y-5">
      {/* Page header */}
      <section className="flex flex-wrap items-end justify-between gap-3 animate-hero-rise">
        <div className="min-w-0">
          <p className="font-mono text-xs text-[#6BC2C5]">
            VDC Member · {profile?.institution || 'Vasudev Developer Community'}
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#F4F3EF]">
            Dashboard
          </h1>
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
            onClick={retry}
            className="tactile-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-red-500/50 px-4 py-1.5 text-sm text-red-200 hover:bg-red-500/10 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Blueprint grid: left ~68% (contributions, upcoming, BAFB), right ~32% (member, announcements).
          Mobile order: member → contributions → BAFB → upcoming → announcements. */}
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12">
        {/* Member Identity Card */}
        <section
          aria-label="Member identity"
          className={`${CARD} order-1 p-5 lg:order-none lg:col-span-4 lg:col-start-9 lg:row-start-1`}
        >
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2C8B8E] text-base font-semibold text-[#F0FDFD]"
            >
              {(profile?.full_name?.trim().charAt(0) || 'V').toUpperCase()}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold leading-tight text-[#F4F3EF]">
                {profile?.full_name || 'Member'}
              </h2>
              <p className="mt-0.5 truncate text-xs text-[#8A8881]">
                {profile?.institution || 'Vasudev Developer Community'}
              </p>
            </div>
          </div>

          <p className="mt-4 inline-flex items-center rounded-sm border border-[#2C8B8E]/70 bg-[#0D2627]/55 px-2 py-0.5 font-mono text-[11px] tracking-wide text-[#6BC2C5]">
            VDC MEMBER · 2027
          </p>

          {profile?.interests && profile.interests.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Interests">
              {profile.interests.map((interest) => (
                <li
                  key={interest}
                  className="inline-flex items-center rounded-full border border-[#2A2926] bg-[#0F0F0E] px-2.5 py-1 text-xs text-[#B9B7B0]"
                >
                  {interest}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[#8A8881]">No interests added yet.</p>
          )}

          <p className="mt-4 border-t border-[#23221F] pt-3 font-mono text-xs tabular-nums text-[#8A8881]">
            <span className="text-[#86EFAC]">{confirmedCount} confirmed</span>
            <span aria-hidden="true"> · </span>
            <span>{openCount} open sessions</span>
          </p>

          <Link
            to="/profile"
            className="tactile-btn mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#2A2926] px-4 py-2 text-sm font-medium text-[#F4F3EF] hover:border-[#3C3A35] hover:bg-[#0F0F0E] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
          >
            Edit Profile
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>

        {/* Contribution Bar */}
        <section
          aria-label="Your contributions"
          className={`${CARD} order-2 p-5 sm:p-6 lg:order-none lg:col-span-8 lg:col-start-1 lg:row-start-1`}
        >
          <ContributionGraph
            registrations={registrations}
            bafbInterest={bafbInterest}
            loading={loading}
            error={contributionError}
            onRetry={retry}
          />
        </section>

        {/* BAFB 2027 — high-visibility, strictly separate */}
        <section
          aria-label="Building AI for Bharat 2027 early interest"
          className="order-3 rounded-lg border border-[#F59E0B]/35 bg-[#171208] p-5 sm:p-6 lg:order-none lg:col-span-8 lg:col-start-1 lg:row-start-3"
        >
          <p className={`${EYEBROW} text-[#FBBF24]`}>
            <span aria-hidden="true">03 / </span>BAFB 2027 · December flagship
          </p>
          {bafbError && !loading ? (
            <div className="mt-4 text-sm text-red-300" role="alert">
              <p>Your BAFB 2027 early-interest status could not be loaded.</p>
              <button
                type="button"
                onClick={retry}
                className="link-sweep mt-2 inline-flex min-h-[40px] items-center text-red-200 cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : (
            !loading && (
              <div className="mt-4">
                <BafbInterestSection interest={bafbInterest} onUpdated={setBafbInterest} />
              </div>
            )
          )}
        </section>

        {/* Upcoming Monthly Events */}
        <section
          aria-labelledby="upcoming-heading"
          className={`${CARD} order-4 p-5 sm:p-6 lg:order-none lg:col-span-8 lg:col-start-1 lg:row-start-2`}
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="upcoming-heading" className={`${EYEBROW} text-sm font-semibold text-[#F4F3EF]`}>
              <span className="text-[#6BC2C5]">02 /</span> Upcoming monthly events
            </h2>
            {upcomingEvents[0] && (
              <span className="font-mono text-xs tabular-nums text-[#6BC2C5]">
                {getRelativeCountdown(upcomingEvents[0].date_time)}
              </span>
            )}
          </div>

          {loading ? (
            <div className="mt-5 space-y-4" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 rounded-sm skeleton-shimmer" />
              ))}
            </div>
          ) : upcomingEvents.length === 0 ? (
            <div className="mt-5 flex flex-col items-start gap-3 py-4">
              <Calendar className="h-6 w-6 text-[#8A8881]" aria-hidden="true" />
              <p className="text-sm text-[#B9B7B0]">No upcoming sessions are published yet.</p>
            </div>
          ) : (
            <>
              {featuredEvent && (
                <div className="mt-5">
                  <FeaturedEventCard event={featuredEvent} />
                </div>
              )}
              <ul className="mt-2 divide-y divide-[#23221F]">
              {upcomingRows.map((event) => {
                const liveUrl = getSafeLiveUrl(event.live_url, event.date_time);
                const badge = monthBadge(event.date_time);
                const titleClass =
                  'text-[17px] font-semibold leading-snug text-[#F4F3EF] hover:text-[#6BC2C5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]';
                return (
                  <li key={event.id} className="group flex gap-4 py-5">
                    <div
                      aria-hidden="true"
                      className="flex h-[62px] w-[64px] shrink-0 flex-col items-center justify-center rounded-md border border-[#2A2926] bg-[#0F0F0E]"
                    >
                      <span className="font-mono text-base font-medium uppercase leading-none text-[#F4F3EF]">
                        {badge.mon}
                      </span>
                      <span className="mt-1 font-mono text-[10px] tabular-nums leading-none text-[#8A8881]">
                        {badge.year}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3>
                        {liveUrl ? (
                          <a
                            href={liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${event.title} — visit live event website (opens in new tab)`}
                            className={titleClass}
                          >
                            {event.title}
                          </a>
                        ) : (
                          <Link to={`/events/${event.id}`} className={titleClass} aria-label={event.title}>
                            {event.title}
                          </Link>
                        )}
                      </h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-[#8A8881]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-[#6BC2C5]" aria-hidden="true" />
                          {formatEventDate(event.date_time)}
                        </span>
                        <span>{event.mode}</span>
                        <span className="hidden sm:inline-flex items-center gap-1 normal-case">
                          <MapPin className="h-3 w-3 text-[#6BC2C5]" aria-hidden="true" />
                          {event.location}
                        </span>
                        {liveUrl && (
                          <a
                            href={liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Visit live event website ${formatLiveHost(liveUrl)} (opens in new tab)`}
                            className="inline-flex items-center gap-1 font-medium text-[#6BC2C5] hover:text-[#93D8DA] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
                          >
                            <Globe className="h-3 w-3" aria-hidden="true" />
                            {formatLiveHost(liveUrl)}
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </p>
                      <p className="mt-1.5 line-clamp-2 max-w-2xl text-sm leading-relaxed text-[#B9B7B0]">
                        {event.summary}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        {event.is_registered ? (
                          <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#166534] px-2 py-0.5 text-[11px] font-medium tracking-wide text-[#F0FDF4] whitespace-nowrap">
                            <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                            Registered ✓
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-sm border border-[#3C3A35] px-2 py-0.5 text-[11px] font-medium tracking-wide text-[#B9B7B0] whitespace-nowrap">
                            Open
                          </span>
                        )}
                        <Link
                          to={`/events/${event.id}`}
                          aria-label={`View details for ${event.title}`}
                          className="inline-flex min-h-[36px] items-center gap-1 text-sm font-medium text-[#F4F3EF] hover:text-[#6BC2C5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
                        >
                          View Details
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
              </ul>
            </>
          )}

          <div className="mt-2 border-t border-[#23221F] pt-4">
            <Link
              to="/events"
              className="group inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-[#F4F3EF] hover:text-[#6BC2C5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
            >
              <span className="link-sweep">View All Events</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </section>

        {/* Announcements Feed */}
        <section
          aria-labelledby="announcements-heading"
          className={`${CARD} order-5 p-5 sm:p-6 lg:order-none lg:col-span-4 lg:col-start-9 lg:row-start-2`}
        >
          <h2 id="announcements-heading" className={`${EYEBROW} text-sm font-semibold text-[#F4F3EF]`}>
            <span className="text-[#6BC2C5]">04 /</span> Announcements
          </h2>

          {loading ? (
            <div className="mt-5 space-y-3" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-20 rounded-sm skeleton-shimmer" />
              ))}
            </div>
          ) : announcementsError ? (
            <p className="mt-4 text-sm text-red-300" role="alert">
              Announcements could not be loaded.{' '}
              <button
                type="button"
                onClick={retry}
                className="link-sweep text-red-200 cursor-pointer"
              >
                Retry
              </button>
            </p>
          ) : announcements.length === 0 ? (
            <p className="mt-4 text-sm text-[#8A8881]">
              No announcements yet. Community updates will appear here.
            </p>
          ) : (
            <div className="mt-2 divide-y divide-[#23221F]">
              {announcements.slice(0, 3).map((item, idx) => (
                <Reveal key={item.id} delay={idx * 60} distance="sm">
                  <article className="group py-4">
                    <p className="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums text-[#8A8881]">
                      <span className="rounded-sm border border-[#2C8B8E]/60 bg-[#0D2627]/45 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-[#6BC2C5]">
                        {item.tag}
                      </span>
                      {formatShortDate(item.published_at)}
                    </p>
                    <h3 className="mt-2 text-[15px] font-semibold leading-snug text-[#F4F3EF]">
                      {item.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#B3B1AA]">
                      {item.body}
                    </p>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
