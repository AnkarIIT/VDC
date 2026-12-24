'use client';
import { useEffect, useState } from 'react';
import { ArrowRight, Calendar } from 'lucide-react';
import { Reveal } from '@/components/Motion';
import { ConfirmedBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { formatEventDate, formatShortDate, getEventImage } from '@/lib/media';
import { Link } from '@/lib/router';
import type { RegisteredEvent } from '@/lib/types';

export function MyEventsPage() {
  const [registrations, setRegistrations] = useState<RegisteredEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.getMyEvents();
        if (active) setRegistrations(data);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load your registrations.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-10">
      <div className="border-b border-[#2A2926] pb-7 animate-hero-rise" style={{ animationDelay: '30ms' }}>
        <p className="font-mono text-xs text-[#86EFAC]">Confirmed monthly registrations only</p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F3EF]">
          My Events
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] text-[#B9B7B0]">
          Every monthly Jan–Nov 2027 session where your seat is confirmed. Building AI for Bharat
          2027 early interest is never listed here.
        </p>
      </div>

      {error && (
        <div
          className="animate-panel-fade border-t border-b border-red-500/40 py-3 text-sm text-red-300"
          role="alert"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[0, 1].map((idx) => (
            <div key={idx} className="h-32 rounded-sm skeleton-shimmer" />
          ))}
        </div>
      ) : registrations.length === 0 ? (
        <div className="animate-panel-fade py-16 text-center border-b border-[#2A2926]">
          <Calendar className="mx-auto h-6 w-6 text-[#8A8881]" aria-hidden="true" />
          <h2 className="mt-4 text-xl font-semibold text-[#F4F3EF]">
            No confirmed monthly events yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#8A8881]">
            Browse the 2027 calendar and register once for any session you plan to attend.
          </p>
          <Link
            to="/events"
            className="tactile-btn group mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F4F3EF] px-5 py-2.5 text-sm font-medium text-[#0F0F0E] hover:bg-white"
          >
            <span>Browse Events</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-[#2A2926] border-b border-[#2A2926]">
          {registrations.map((item, idx) => (
            <Reveal key={item.registration_id} delay={idx * 65} distance="sm">
              <Link
                to={`/events/${item.event_id}`}
                className="group py-6 -mx-3 px-3 rounded-lg flex flex-col sm:flex-row gap-6 items-start transition-colors duration-200 hover:bg-[#141412]/80"
              >
                <div className="w-full sm:w-48 aspect-[16/10] bg-[#181816] rounded-sm shrink-0 overflow-hidden">
                  <img
                    src={getEventImage(item.image_key)}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 w-full">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono text-[#8A8881] tabular-nums">
                        {item.month_label} · {item.mode}
                      </span>
                      <ConfirmedBadge />
                    </div>
                    <h2 className="mt-2 text-xl font-semibold text-[#F4F3EF] group-hover:text-[#6BC2C5] transition-colors">
                      {item.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#A6A49E]">{item.summary}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs font-mono text-[#8A8881] tabular-nums">
                    <span>
                      {formatEventDate(item.date_time)} · {item.location}
                    </span>
                    <span>Registered {formatShortDate(item.registered_at)}</span>
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      )}

      <p className="text-xs leading-relaxed text-[#8A8881]">
        Building AI for Bharat 2027 early-interest status is tracked separately on the{' '}
        <Link to="/dashboard" className="underline underline-offset-4 text-[#F4F3EF] hover:text-[#6BC2C5] transition-colors">
          Dashboard
        </Link>{' '}
        and{' '}
        <Link to="/profile" className="underline underline-offset-4 text-[#F4F3EF] hover:text-[#6BC2C5] transition-colors">
          Profile
        </Link>{' '}
        pages.
      </p>
    </div>
  );
}
