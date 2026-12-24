'use client';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Calendar, Check, Globe, MapPin, Users } from 'lucide-react';
import { ConfirmedBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { formatEventDate, formatLiveHost, formatShortDate, getEventImage, getLivePreviewImage, getSafeLiveUrl } from '@/lib/media';
import { Link } from '@/lib/router';
import type { EventItem } from '@/lib/types';

export function EventDetailPage({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [registeredAt, setRegisteredAt] = useState<string | null>(null);
  const [justConfirmed, setJustConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setJustConfirmed(false);
    (async () => {
      try {
        const data = await api.getEvent(eventId);
        if (active) setEvent(data);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load event details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [eventId]);

  const handleRegister = async () => {
    if (!event || event.is_registered || registering) return;
    setRegistering(true);
    setError(null);
    try {
      const res = await api.registerEvent(event.id);
      setRegisteredAt(res.registered_at);
      setJustConfirmed(true);
      setEvent((prev) =>
        prev
          ? {
              ...prev,
              is_registered: true,
              registered_count: res.already_registered
                ? prev.registered_count
                : prev.registered_count + 1,
            }
          : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-5 w-32 rounded-sm skeleton-shimmer" />
        <div className="h-80 rounded-sm skeleton-shimmer" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="py-16 text-center animate-panel-fade">
        <h1 className="text-2xl font-semibold text-[#F4F3EF]">Event not found</h1>
        <p className="mt-2 text-sm text-[#8A8881]">
          {error ?? 'This event may have been removed or the link is invalid.'}
        </p>
        <Link
          to="/events"
          className="tactile-btn mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F4F3EF] px-5 py-2.5 text-sm font-medium text-[#0F0F0E] hover:bg-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Events
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <Link
        to="/events"
        className="group inline-flex min-h-[40px] items-center gap-1.5 text-sm text-[#8A8881] hover:text-[#F4F3EF] transition-colors"
      >
        <ArrowLeft
          className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5"
          aria-hidden="true"
        />
        <span>All events</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <article className="lg:col-span-8 space-y-10">
          <div className="overflow-hidden rounded-sm bg-[#181816] aspect-[16/9]">
            <img
              src={getEventImage(event.image_key)}
              alt={event.title}
              referrerPolicy="no-referrer"
              className="animate-hero-media h-full w-full object-cover"
            />
          </div>

          <div className="animate-hero-rise" style={{ animationDelay: '80ms' }}>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#8A8881]">
              <span className="font-mono tabular-nums text-[#6BC2C5]">
                {event.month_label} · {event.mode}
              </span>
              {event.is_registered && <ConfirmedBadge animate={justConfirmed} />}
            </div>

            <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F3EF] leading-tight">
              {event.title}
            </h1>

            <p className="mt-5 text-[16px] leading-relaxed text-[#B9B7B0] max-w-2xl">
              {event.description}
            </p>
          </div>

          <section
            className="border-t border-[#2A2926] pt-8 animate-hero-rise"
            style={{ animationDelay: '150ms' }}
          >
            <h2 className="text-xl font-semibold text-[#F4F3EF]">Session agenda</h2>
            <ol className="mt-5 divide-y divide-[#2A2926] border-t border-b border-[#2A2926]">
              {event.agenda.map((item, idx) => (
                <li
                  key={idx}
                  className="group flex gap-5 py-4 -mx-2 px-2 rounded-lg text-sm text-[#B9B7B0] transition-colors hover:bg-[#141412]/80"
                >
                  <span className="font-mono text-xs text-[#8A8881] tabular-nums pt-0.5 shrink-0 transition-colors group-hover:text-[#6BC2C5]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ol>
          </section>
        </article>

        <aside
          className="lg:col-span-4 lg:sticky lg:top-24 border-t lg:border-t-0 lg:border-l border-[#2A2926] pt-8 lg:pt-0 lg:pl-10 space-y-7 animate-hero-rise"
          style={{ animationDelay: '120ms' }}
        >
          <dl className="space-y-5 text-sm">
            <div className="flex items-start gap-3">
              <Calendar className="h-4 w-4 text-[#8A8881] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <dt className="text-xs text-[#8A8881]">Date & Time</dt>
                <dd className="mt-0.5 font-mono text-[13px] tabular-nums text-[#F4F3EF]">
                  {formatEventDate(event.date_time)}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-[#8A8881] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <dt className="text-xs text-[#8A8881]">Format & Location</dt>
                <dd className="mt-0.5 text-[#F4F3EF]">
                  {event.mode} · {event.location}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Users className="h-4 w-4 text-[#8A8881] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <dt className="text-xs text-[#8A8881]">Capacity</dt>
                <dd className="mt-0.5 font-mono text-[13px] tabular-nums text-[#F4F3EF]">
                  {event.capacity} seats · {event.registered_count} registered here
                </dd>
              </div>
            </div>
          </dl>

          {error && (
            <p
              className="animate-panel-fade border-t border-b border-red-500/40 py-2 text-xs text-red-300"
              role="alert"
            >
              {error}
            </p>
          )}

          {(() => {
            const liveUrl = getSafeLiveUrl(event.live_url, event.date_time);
            if (!liveUrl) return null;
            return (
              <div className="border border-[#2C8B8E]/50 bg-[#0D2627]/40 rounded-md p-4 space-y-2.5">
                <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#6BC2C5]">
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  Event live website
                </p>
                <img
                  src={getLivePreviewImage(liveUrl) ?? getEventImage(event.image_key)}
                  alt={`Preview of ${formatLiveHost(liveUrl)}`}
                  referrerPolicy="no-referrer"
                  className="h-28 w-full rounded-sm object-cover"
                />
                <p className="font-mono text-[13px] text-[#F4F3EF] truncate">
                  {formatLiveHost(liveUrl)}
                </p>
                <a
                  href={liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit the live event website at ${formatLiveHost(liveUrl)} (opens in new tab)`}
                  className="tactile-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#2C8B8E]/80 px-4 py-2 text-sm font-medium text-[#6BC2C5] hover:bg-[#0D2627] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
                >
                  <span>Visit live site</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            );
          })()}

          <div className="border-t border-[#2A2926] pt-6 space-y-3">
            {event.is_registered ? (
              <>
                <button
                  type="button"
                  disabled
                  className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#166534] px-5 py-3 text-sm font-medium text-[#F0FDF4] cursor-not-allowed ${
                    justConfirmed ? 'animate-confirm-pop' : ''
                  }`}
                >
                  <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                  <span>Confirmed ✓</span>
                </button>
                <p className="animate-panel-fade text-xs leading-relaxed text-[#8A8881]">
                  {registeredAt ? `Registered on ${formatShortDate(registeredAt)}. ` : ''}
                  Duplicate registration is disabled. View anytime in{' '}
                  <Link
                    to="/my-events"
                    className="underline underline-offset-4 text-[#F4F3EF] hover:text-[#6BC2C5] transition-colors"
                  >
                    My Events
                  </Link>
                  .
                </p>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleRegister}
                  disabled={registering}
                  className="tactile-btn w-full min-h-[48px] inline-flex items-center justify-center rounded-full bg-[#F4F3EF] px-5 py-3 text-sm font-medium text-[#0F0F0E] hover:bg-white disabled:opacity-60 cursor-pointer"
                >
                  {registering ? 'Confirming...' : 'Register'}
                </button>
                <p className="text-xs text-[#8A8881]">
                  One-click registration using your saved VDC member profile.
                </p>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
