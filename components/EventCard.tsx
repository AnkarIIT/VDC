'use client';
import { ArrowUpRight, Globe } from 'lucide-react';
import { formatEventDate, formatLiveHost, getEventImage, getSafeLiveUrl } from '@/lib/media';
import { Link } from '@/lib/router';
import type { EventItem } from '@/lib/types';
import { ConfirmedBadge } from './StatusBadge';

/**
 * Editorial borderless event card — photograph, clean metadata line, crisp headline,
 * and subtle bottom hairline. No heavy box wrapping.
 *
 * When the event has a published live website, the image/title open that site
 * in a new tab and a separate "Details" button keeps the internal
 * detail/register page reachable. Links are siblings (never nested anchors);
 * without a live URL the whole card behaves as before (internal link).
 */
export function EventCard({ event }: { event: EventItem }) {
  const liveUrl = getSafeLiveUrl(event.live_url, event.date_time);
  const detailPath = `/events/${event.id}`;
  const externalProps = {
    target: '_blank' as const,
    rel: 'noopener noreferrer',
  };

  const media = (
    <>
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm bg-[#181816]">
        <img
          src={getEventImage(event.image_key)}
          alt={event.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
        />
      </div>
    </>
  );

  const heading = (
    <h3 className="mt-2.5 text-[18px] font-semibold leading-snug tracking-[-0.015em] text-[#F4F3EF] group-hover:text-[#6BC2C5] transition-colors">
      {event.title}
    </h3>
  );

  return (
    <article className="group flex h-full flex-col">
      {liveUrl ? (
        <a
          href={liveUrl}
          {...externalProps}
          aria-label={`${event.title} — visit live event website (opens in new tab)`}
          className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
        >
          {media}
        </a>
      ) : (
        <Link
          to={detailPath}
          aria-label={event.title}
          className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
        >
          {media}
        </Link>
      )}

      <div className="flex flex-1 flex-col pt-4 pb-5 border-b border-[#2A2926] group-hover:border-[#2C8B8E]/70 transition-colors duration-200">
        <div className="flex items-center justify-between gap-2 text-xs text-[#8A8881]">
          <span className="font-mono tabular-nums">
            {event.month_label} · {event.mode}
          </span>
          {event.is_registered ? <ConfirmedBadge compact /> : null}
        </div>

        {liveUrl ? (
          <a
            href={liveUrl}
            {...externalProps}
            aria-label={`${event.title} — visit live event website (opens in new tab)`}
            className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
          >
            {heading}
          </a>
        ) : (
          <Link
            to={detailPath}
            aria-label={event.title}
            className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
          >
            {heading}
          </Link>
        )}

        <p className="mt-2 flex-1 text-sm leading-relaxed text-[#B9B7B0] line-clamp-2">
          {event.summary}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#8A8881]">
          <span className="font-mono tabular-nums truncate">
            {formatEventDate(event.date_time)}
          </span>
          {liveUrl ? (
            <span className="inline-flex items-center gap-2 shrink-0">
              <a
                href={liveUrl}
                {...externalProps}
                aria-label={`Visit live event website ${formatLiveHost(liveUrl)} (opens in new tab)`}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#2C8B8E]/80 bg-[#0D2627]/55 px-3 py-1.5 font-medium text-[#6BC2C5] hover:bg-[#0D2627] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="max-w-[150px] truncate">{formatLiveHost(liveUrl)}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <Link
                to={detailPath}
                aria-label={`Details and registration for ${event.title}`}
                className="inline-flex min-h-[44px] items-center gap-1 px-2 font-medium text-[#F4F3EF] hover:text-[#6BC2C5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
              >
                Details
              </Link>
            </span>
          ) : (
            <Link
              to={detailPath}
              aria-label={`View ${event.title}`}
              className="inline-flex min-h-[44px] items-center gap-1 font-medium text-[#F4F3EF] shrink-0 hover:text-[#6BC2C5] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2C8B8E]"
            >
              View
              <ArrowUpRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
