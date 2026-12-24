'use client';
import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Bookmark } from 'lucide-react';
import { api } from '@/lib/api';
import { MEDIA_ASSETS, formatShortDate } from '@/lib/media';
import { BAFB_TRACKS, type BafbInterest, type BafbTrack } from '@/lib/types';
import { EarlyInterestBadge } from './StatusBadge';

const BAFB_STAGES = [
  { label: 'Learn', duration: '14d' },
  { label: 'Prepare', duration: '6d' },
  { label: 'Build', duration: '2d' },
  { label: 'Showcase', duration: '1d' },
  { label: 'Grow', duration: '30d opt.' },
];

interface BafbInterestSectionProps {
  interest: BafbInterest | null;
  onUpdated: (record: BafbInterest) => void;
  compact?: boolean;
}

export function BafbInterestSection({
  interest,
  onUpdated,
  compact = false,
}: BafbInterestSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [track, setTrack] = useState<BafbTrack>(interest?.track ?? 'Builder');
  const [note, setNote] = useState(interest?.note ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const openEditor = () => {
    setTrack(interest?.track ?? 'Builder');
    setNote(interest?.note ?? '');
    setError(null);
    setSavedNotice(false);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSavedNotice(false);
    try {
      const saved = await api.submitBafbInterest({ track, note: note.trim() });
      onUpdated(saved);
      setFormOpen(false);
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your early interest.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="bafb-heading"
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
    >
      {!compact && (
        <div className="group lg:col-span-5 aspect-[16/10] lg:aspect-[4/3] overflow-hidden rounded-sm bg-[#181816]">
          <img
            src={MEDIA_ASSETS.flagship}
            alt="Orbital night-lights view of India representing Building AI for Bharat 2027"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-[center_36%] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
          />
        </div>
      )}

      <div className={`${compact ? 'lg:col-span-12' : 'lg:col-span-7'} space-y-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs text-[#6BC2C5]">December 2027 · Flagship</span>
          {interest ? <EarlyInterestBadge animate={savedNotice} /> : null}
        </div>

        <h2
          id="bafb-heading"
          className="font-flagship text-2xl sm:text-3xl font-normal tracking-[-0.015em] text-[#F4F3EF]"
        >
          Building AI for Bharat 2027
        </h2>

        <p className="font-serif max-w-2xl text-[16px] leading-[1.65] text-[#C8C6BF]">
          Early interest notifies you when applications and tracks open. It does not confirm event
          participation.
        </p>

        {!compact && !formOpen && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-b border-[#2A2926] py-3.5 text-xs">
            {BAFB_STAGES.map((stage) => (
              <div key={stage.label} className="flex items-baseline gap-1.5">
                <span className="font-flagship font-normal text-sm text-[#F4F3EF]">{stage.label}</span>
                <span className="font-mono text-[#8A8881] tabular-nums">{stage.duration}</span>
              </div>
            ))}
          </div>
        )}

        {interest && !formOpen && (
          <div className="animate-panel-fade border-t border-b border-[#2C8B8E]/45 py-4 text-sm text-[#F4F3EF]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-medium text-[#6BC2C5]">Track: {interest.track}</span>
              <span aria-hidden="true" className="text-[#8A8881]">·</span>
              <span className="font-mono text-xs text-[#8A8881]">
                Updated {formatShortDate(interest.updated_at)}
              </span>
            </div>
            {interest.note && (
              <p className="mt-2 text-sm text-[#B9B7B0] leading-relaxed">“{interest.note}”</p>
            )}
          </div>
        )}

        {savedNotice && !formOpen && (
          <p className="animate-panel-fade text-sm text-[#6BC2C5]" role="status">
            Early interest logged separately from your confirmed monthly events.
          </p>
        )}

        {formOpen ? (
          <form onSubmit={handleSubmit} className="animate-panel-fade space-y-5 pt-2">
            <div>
              <label className="block text-sm font-medium text-[#F4F3EF] mb-2.5">
                Preferred participation track
              </label>
              <div className="flex flex-wrap gap-2" role="group" aria-label="BAFB 2027 Track">
                {BAFB_TRACKS.map((option) => {
                  const active = track === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setTrack(option)}
                      className={`tactile-btn min-h-[40px] rounded-full px-4 py-2 text-sm font-medium border cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#2C8B8E] bg-[#0D2627] text-[#6BC2C5]'
                          : 'border-[#2A2926] bg-transparent text-[#B9B7B0] hover:border-[#3C3A35] hover:text-[#F4F3EF]'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="bafb-note"
                className="block text-sm font-medium text-[#F4F3EF] mb-1.5"
              >
                Optional focus note <span className="font-normal text-[#8A8881]">(max 600 chars)</span>
              </label>
              <textarea
                id="bafb-note"
                rows={3}
                maxLength={600}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What problem space or domain are you interested in exploring?"
                className="w-full rounded-lg border border-[#2A2926] bg-[#141412] px-3.5 py-2.5 text-sm text-[#F4F3EF] placeholder:text-[#6D6B65] transition-colors focus:border-[#2C8B8E] focus:outline-none"
              />
            </div>

            {error && (
              <p className="animate-panel-fade text-sm text-red-400" role="alert">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={submitting}
                className="tactile-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#2C8B8E] px-5 py-2.5 text-sm font-medium text-[#F4F3EF] hover:bg-[#3AA5A8] hover:text-[#0F0F0E] disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Saving...' : 'Submit Early Interest'}</span>
              </button>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-h-[44px] px-3 text-sm text-[#8A8881] hover:text-[#F4F3EF] transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="pt-2 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={openEditor}
              className="tactile-btn group inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#2C8B8E]/80 bg-transparent px-5 py-2.5 text-sm font-medium text-[#6BC2C5] hover:bg-[#0D2627] hover:border-[#3AA5A8] cursor-pointer whitespace-nowrap"
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
              <span>{interest ? 'Update Early Interest' : 'Express Early Interest'}</span>
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </button>
            <span className="text-xs text-[#8A8881]">
              Separate from My Events
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
