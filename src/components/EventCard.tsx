import { ArrowUpRight } from 'lucide-react';
import { formatEventDate, getEventImage } from '../lib/media';
import { Link } from '../lib/router';
import type { EventItem } from '../types';
import { ConfirmedBadge } from './StatusBadge';

/**
 * Editorial borderless event card — photograph, clean metadata line, crisp headline,
 * and subtle bottom hairline. No heavy box wrapping.
 */
export function EventCard({ event }: { event: EventItem }) {
  return (
    <Link
      to={`/events/${event.id}`}
      className="group flex h-full flex-col focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E] active:scale-[0.99] transition-transform duration-150"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm bg-[#181816]">
        <img
          src={getEventImage(event.image_key)}
          alt={event.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
        />
      </div>

      <div className="flex flex-1 flex-col pt-4 pb-5 border-b border-[#2A2926] group-hover:border-[#2C8B8E]/70 transition-colors duration-200">
        <div className="flex items-center justify-between gap-2 text-xs text-[#8A8881]">
          <span className="font-mono tabular-nums">
            {event.month_label} · {event.mode}
          </span>
          {event.is_registered ? <ConfirmedBadge compact /> : null}
        </div>

        <h3 className="mt-2.5 text-[18px] font-semibold leading-snug tracking-[-0.015em] text-[#F4F3EF] group-hover:text-[#6BC2C5] transition-colors">
          {event.title}
        </h3>

        <p className="mt-2 flex-1 text-sm leading-relaxed text-[#B9B7B0] line-clamp-2">
          {event.summary}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 text-xs text-[#8A8881]">
          <span className="font-mono tabular-nums truncate">
            {formatEventDate(event.date_time)}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#F4F3EF] shrink-0">
            View
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
