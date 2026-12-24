'use client';
import { useEffect, useRef, useState } from 'react';
import { Reveal } from './Motion';

export interface RoadmapChapter {
  phase: string;
  name: string;
  window: string;
  milestone: string;
  milestoneNumeric: number;
  summary: string;
  highlights: string[];
}

// Grounded strictly in Section 06 of the public-facing VDC Mission 2027 brief.
const CHAPTERS: RoadmapChapter[] = [
  {
    phase: 'Phase I',
    name: 'Foundation',
    window: 'Jan – Mar 2027',
    milestone: '1,000',
    milestoneNumeric: 1000,
    summary:
      'Establish the community rhythm with three initial monthly gatherings, open documentation, and early campus relationships.',
    highlights: [
      'Three monthly hands-on developer sessions',
      'First campus and builder chapter ties',
      'Flagship program research begins',
    ],
  },
  {
    phase: 'Phase II',
    name: 'Expansion',
    window: 'Apr – Jun 2027',
    milestone: '3,000',
    milestoneNumeric: 3000,
    summary:
      'Scale peer-led learning across campuses, grow contributor mentorship circles, and deepen open-source participation.',
    highlights: [
      'Campus representative networks active',
      'Three additional monthly technical workshops',
      'Mentorship and partner ecosystem expands',
    ],
  },
  {
    phase: 'Phase III',
    name: 'Acceleration',
    window: 'Jul – Sep 2027',
    milestone: '6,000',
    milestoneNumeric: 6000,
    summary:
      'Step up to larger collaborative builds, validate operational readiness, and open tracks for the flagship gathering.',
    highlights: [
      'Multi-college collaborative sprints',
      'Industry review and mentor readiness',
      'Flagship communication rollout prepared',
    ],
  },
  {
    phase: 'Phase IV',
    name: 'Execution',
    window: 'Oct – Dec 2027',
    milestone: '10,000',
    milestoneNumeric: 10000,
    summary:
      'Mobilize the full ecosystem through the final two monthly pre-events leading into Building AI for Bharat 2027 in December.',
    highlights: [
      'Final two monthly pre-flagship sessions',
      'Building AI for Bharat 2027 in December',
      'Community showcase and 2028 direction',
    ],
  },
];

export function ChapterTimeline() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [entered, setEntered] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setEntered(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const active = CHAPTERS[activeIndex];
  const progressRatio = entered ? (activeIndex + 1) / CHAPTERS.length : 0;
  const memberRatio = entered ? active.milestoneNumeric / 10000 : 0;

  return (
    <div ref={containerRef} className="space-y-10">
      {/* Interactive Chapter Rail with Animated Midnight-Teal Progress Track */}
      <div className="relative">
        {/* Background hairline track (desktop horizontal) */}
        <div
          aria-hidden="true"
          className="hidden lg:block absolute left-0 right-0 top-[7px] h-px bg-[#2A2926]"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block absolute left-0 right-0 top-[7px] h-[1.5px] origin-left bg-[#2C8B8E] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ transform: `scaleX(${progressRatio})` }}
        />

        <div
          role="tablist"
          aria-label="VDC 2027 strategic phases"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8"
        >
          {CHAPTERS.map((chapter, idx) => {
            const isSelected = idx === activeIndex;
            const isReached = idx <= activeIndex;

            return (
              <Reveal key={chapter.phase} delay={idx * 70} distance="sm">
                <button
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`chapter-panel-${idx}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`group relative w-full text-left pt-5 lg:pt-7 pb-4 border-t lg:border-t-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E] ${
                    isSelected
                      ? 'border-[#2C8B8E]'
                      : isReached
                        ? 'border-[#2C8B8E]/50'
                        : 'border-[#2A2926] hover:border-[#3C3A35]'
                  }`}
                >
                  {/* Desktop rail marker dot */}
                  <span
                    aria-hidden="true"
                    className={`hidden lg:block absolute left-0 top-[2px] h-[11px] w-[11px] rounded-full border transition-all duration-300 ${
                      isSelected
                        ? 'border-[#6BC2C5] bg-[#2C8B8E] scale-125'
                        : isReached
                          ? 'border-[#2C8B8E] bg-[#0D2627]'
                          : 'border-[#3C3A35] bg-[#0F0F0E] group-hover:border-[#6BC2C5]/60'
                    }`}
                  />

                  <div className="flex items-center justify-between text-xs font-mono">
                    <span
                      className={`transition-colors ${
                        isSelected ? 'text-[#6BC2C5]' : 'text-[#8A8881] group-hover:text-[#B9B7B0]'
                      }`}
                    >
                      {chapter.phase}
                    </span>
                    <span className="text-[#8A8881]">{chapter.window.replace(' 2027', '')}</span>
                  </div>

                  <p
                    className={`mt-3 font-mono text-3xl font-medium tabular-nums transition-colors duration-300 ${
                      isSelected ? 'text-[#F4F3EF]' : 'text-[#B9B7B0] group-hover:text-[#F4F3EF]'
                    }`}
                  >
                    {chapter.milestone}
                  </p>

                  <p
                    className={`mt-1 font-roadmap text-[15px] font-medium transition-colors duration-300 ${
                      isSelected ? 'text-[#6BC2C5]' : 'text-[#8A8881] group-hover:text-[#F4F3EF]'
                    }`}
                  >
                    {chapter.name}
                  </p>

                  {/* Subtle active bottom hairline for instant scannability */}
                  <span
                    aria-hidden="true"
                    className={`block mt-4 h-[1.5px] w-full origin-left bg-[#2C8B8E] transition-transform duration-300 ${
                      isSelected ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-25'
                    }`}
                  />
                </button>
              </Reveal>
            );
          })}
        </div>
      </div>

      {/* Animated Active Chapter Detail Band (unboxed, hairline-framed) */}
      <div
        id={`chapter-panel-${activeIndex}`}
        role="tabpanel"
        key={active.phase}
        className="animate-panel-fade border-t border-b border-[#2A2926] py-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center gap-3 font-mono text-xs text-[#6BC2C5]">
            <span>{active.phase}</span>
            <span aria-hidden="true" className="text-[#3C3A35]">/</span>
            <span className="text-[#8A8881]">{active.window}</span>
          </div>
          <h3 className="font-roadmap text-2xl font-semibold tracking-[-0.015em] text-[#F4F3EF]">
            {active.name}
          </h3>
          <div className="pt-2 space-y-2 max-w-xs">
            <div className="flex items-baseline justify-between text-xs font-mono tabular-nums">
              <span className="text-[#8A8881]">Milestone target</span>
              <span className="text-[#F4F3EF]">{active.milestone} / 10,000</span>
            </div>
            <div className="h-1 w-full bg-[#2A2926] rounded-full overflow-hidden">
              <div
                className="h-full origin-left bg-[#2C8B8E] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ transform: `scaleX(${memberRatio})` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <p className="font-sans text-[15px] leading-relaxed text-[#B9B7B0] max-w-2xl">{active.summary}</p>
          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3 pt-1">
            {active.highlights.map((item, idx) => (
              <li key={idx} className="text-xs leading-relaxed text-[#D0CEC8] flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#2C8B8E] shrink-0"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
