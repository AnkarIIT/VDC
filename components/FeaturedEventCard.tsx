'use client';
import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Calendar, Globe, MapPin, Users } from 'lucide-react';
import { getRelativeCountdown } from '@/lib/dashboard';
import {
  formatEventDate,
  formatLiveHost,
  getEventImage,
  getLivePreviewImage,
  getSafeLiveUrl,
} from '@/lib/media';
import { Link } from '@/lib/router';
import type { EventItem } from '@/lib/types';
import { ConfirmedBadge } from './StatusBadge';

/**
 * Rich card for the featured (live_url) event: a browser-chrome framed live
 * preview of the event website (poster image underneath, sandboxed iframe
 * fading in over it, non-interactive) beside the full event details.
 * The preview frame is one external link; details/registration stay internal.
 */
export function FeaturedEventCard({ event }: { event: EventItem }) {
  const [frameLoaded, setFrameLoaded] = useState(false);
  const liveUrl = getSafeLiveUrl(event.live_url, event.date_time);
  if (!liveUrl) return null;

  const host = formatLiveHost(liveUrl);
  const poster = getLivePreviewImage(liveUrl) ?? getEventImage(event.image_key);
  const detailPath = `/events/${event.id}`;

  return (
    <article className="overflow-hidden rounded-lg border border-[#2C8B8E]/40 bg-[#141412] xl:grid xl:grid-cols-2">
      {/* Live website preview */}
      <div className="flex flex-col">
        <div className="flex items-center gap-2 border-b border-[#2A2926] bg-[#0F0F0E] px-3 py-2.5">
          <span aria-hidden="true" className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F87171]/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FBBF24]/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#4ADE80]/60" />
          </span>
          <span className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md bg-[#1C1B19] px-2.5 py-1 font-mono text-[11px] text-[#B9B7B0]">
            <Globe className="h-3 w-3 shrink-0 text-[#6BC2C5]" aria-hidden="true" />
            <span className="truncate">{host}</span>
            <ArrowUpRight className="ml-auto h-3 w-3 shrink-0 text-[#8A8881]" aria-hidden="true" />
          </span>
        </div>

        <a
          href={liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Visit the live event website at ${host} (opens in new tab)`}
          className="group relative block aspect-[16/10] overflow-hidden bg-[#0F0F0E] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2C8B8E]"
        >
          <img
            src={poster}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
          />
          <iframe
            src={liveUrl}
            title={`Live preview of ${host}`}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin"
            referrerPolicy="no-referrer"
            onLoad={() => setFrameLoaded(true)}
            className={`pointer-events-none absolute inset-0 h-full w-full border-0 transition-opacity duration-700 ${
              frameLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent"
          />
          <span className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[10px] tracking-wide text-white backdrop-blur-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
            </span>
            LIVE PREVIEW
          </span>
          <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F0F0E] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            Visit site
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </span>
        </a>
      </div>

      {/* Event details */}
      <div className="flex flex-col p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#FBBF24]">
            Featured event · Live website
          </p>
          {event.is_registered ? (
            <ConfirmedBadge compact />
          ) : (
            <span className="inline-flex items-center rounded-sm border border-[#3C3A35] px-2 py-0.5 text-[11px] font-medium tracking-wide text-[#B9B7B0] whitespace-nowrap">
              Open
            </span>
          )}
        </div>

        <h3 className="mt-3 text-2xl font-semibold leading-tight tracking-[-0.02em] text-[#F4F3EF]">
          <Link
            to={detailPath}
            className="hover:text-[#6BC2C5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
          >
            {event.title}
          </Link>
        </h3>
        <p className="mt-2 text-[15px] leading-relaxed text-[#D0CEC8]">{event.summary}</p>
        <p className="mt-2.5 line-clamp-4 text-sm leading-relaxed text-[#A6A49E]">
          {event.description}
        </p>

        <dl className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div className="flex items-start gap-2.5">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#6BC2C5]" aria-hidden="true" />
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8A8881]">Date &amp; time</dt>
              <dd className="mt-0.5 font-mono text-[13px] tabular-nums text-[#F4F3EF]">
                {formatEventDate(event.date_time)}
                <span className="text-[#6BC2C5]"> · {getRelativeCountdown(event.date_time)}</span>
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#6BC2C5]" aria-hidden="true" />
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8A8881]">Format &amp; location</dt>
              <dd className="mt-0.5 text-[13px] text-[#F4F3EF]">
                {event.mode} · {event.location}
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#6BC2C5]" aria-hidden="true" />
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8A8881]">Seats</dt>
              <dd className="mt-0.5 font-mono text-[13px] tabular-nums text-[#F4F3EF]">
                {event.registered_count} registered · {event.capacity} seats
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[#6BC2C5]" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8A8881]">Live website</dt>
              <dd className="mt-0.5 truncate font-mono text-[13px] text-[#6BC2C5]">{host}</dd>
            </div>
          </div>
        </dl>

        {event.agenda.length > 0 && (
          <div className="mt-5 border-t border-[#23221F] pt-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8A8881]">
              Agenda highlights
            </p>
            <ol className="mt-2 space-y-1.5">
              {event.agenda.slice(0, 3).map((item, idx) => (
                <li key={idx} className="flex gap-2.5 text-sm text-[#B9B7B0]">
                  <span className="shrink-0 font-mono text-xs tabular-nums text-[#6BC2C5]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="leading-snug">{item}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Visit the live event website at ${host} (opens in new tab)`}
            className="tactile-btn inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-[#F4F3EF] px-5 py-2.5 text-sm font-medium text-[#0F0F0E] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
          >
            <span>Visit Live Website</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <Link
            to={detailPath}
            className="tactile-btn inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#2A2926] px-5 py-2.5 text-sm font-medium text-[#F4F3EF] hover:border-[#3C3A35] hover:bg-[#0F0F0E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
          >
            <span>{event.is_registered ? 'View Agenda' : 'Details & Register'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
