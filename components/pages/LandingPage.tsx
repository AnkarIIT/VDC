'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Bookmark, Check } from 'lucide-react';
import { ChapterTimeline } from '@/components/ChapterTimeline';
import {
  ParallaxMedia,
  Reveal,
  ScrollProgressRail,
  useActiveSection,
  useHeroScrollProgress,
} from '@/components/Motion';
import { useAuth } from '@/context/AuthContext';
import { api, type PublicPreviewResponse } from '@/lib/api';
import { MEDIA_ASSETS, formatEventDate, getEventImage } from '@/lib/media';
import { Link } from '@/lib/router';

// Mirrors INTEREST_OPTIONS in src/types.ts for seamless continuity into /onboarding.
const FOCUS_PILLARS = [
  {
    index: '01',
    title: 'Software Dev',
    description:
      'Production APIs, systems fundamentals, clean architecture, and reliable full-stack engineering.',
  },
  {
    index: '02',
    title: 'AI & ML',
    description:
      'Applied machine learning, small language models, evaluation harnesses, and Indic AI tooling.',
  },
  {
    index: '03',
    title: 'Open Source',
    description:
      'Maintainer clinics, issue triage, code review culture, and meaningful first pull requests.',
  },
  {
    index: '04',
    title: 'Projects & Innovation',
    description:
      'Hands-on prototypes built to solve real campus, civic, and developer workflow problems.',
  },
  {
    index: '05',
    title: 'Learning & Knowledge Sharing',
    description:
      'Peer-led study circles, architecture walkthroughs, technical writing, and open notes.',
  },
  {
    index: '06',
    title: 'Community & Collaboration',
    description:
      'Cross-campus chapters uniting students, engineers, and mentors across India toward 2027.',
  },
];

const PHILOSOPHY_PILLARS = [
  {
    index: '01',
    title: 'Learn together',
    description:
      'Conversations, honest mentorship, and knowledge shared without gatekeeping.',
    maxim: 'Knowledge, in the open',
  },
  {
    index: '02',
    title: 'Build together',
    description:
      'Real projects, open-source contribution, and ideas taken from sketch to shipped.',
    maxim: 'Proof over promises',
  },
  {
    index: '03',
    title: 'Grow together',
    description:
      'A network that grows through people and participation — not vanity metrics.',
    maxim: 'People, not numbers',
  },
];

// Grounded in Section 04 of the VDC Mission 2027 brief.
const BAFB_JOURNEY = [
  { label: 'Learn', duration: '14 days', detail: 'Structured practical AI education' },
  { label: 'Prepare', duration: '6 days', detail: 'Problem scoping & team setup' },
  { label: 'Build', duration: '2 days', detail: 'Intensive project development' },
  { label: 'Showcase', duration: '1 day', detail: 'Solution demos & recognition' },
  { label: 'Grow', duration: '30 days opt.', detail: 'Continued mentorship support' },
];

const NAV_SECTIONS = ['focus', 'philosophy', 'events', 'bafb'];

export function LandingPage() {
  const { isAuthenticated, profile } = useAuth();
  const [preview, setPreview] = useState<PublicPreviewResponse | null>(null);
  const activeSection = useActiveSection(NAV_SECTIONS);
  const heroRef = useRef<HTMLElement>(null);
  const heroProgress = useHeroScrollProgress(heroRef);

  // Smooth in-place dissolve: photo stays stationary and fades completely out on scroll.
  const photoFadeT = Math.min(1, heroProgress / 0.72);
  const heroPhotoOpacity = Number(((1 - Math.pow(photoFadeT, 1.35)) * 0.58).toFixed(3));

  // Text glides smoothly upward over the stationary fading backdrop.
  const heroTextY = Number((-heroProgress * 92).toFixed(1));
  const heroTextOpacity =
    heroProgress < 0.65
      ? 1
      : Number(Math.max(0.15, 1 - ((heroProgress - 0.65) / 0.35) * 0.85).toFixed(3));
  const cueOpacity = Number(Math.max(0, 1 - heroProgress / 0.28).toFixed(3));

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.getPublicPreview();
        if (active) setPreview(data);
      } catch {
        // Keep landing page complete even if preview request fails transiently.
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const dashboardHref =
    isAuthenticated && profile && !profile.onboarding_completed ? '/onboarding' : '/dashboard';

  return (
    <div className="min-h-screen bg-[#0F0F0E] text-[#F4F3EF] flex flex-col">
      {/* Clean Sticky Navigation with Scroll Progress Hairline & Scroll-Spy */}
      <header className="sticky top-0 z-30 h-16 border-b border-[#2A2926]/80 bg-[#0F0F0E]/88 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
          <Link
            to="/"
            className="text-[17px] font-bold tracking-[-0.03em] text-[#F4F3EF] hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
          >
            VDC
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-8 text-sm"
          >
            {[
              { id: 'focus', label: 'About' },
              { id: 'philosophy', label: 'Philosophy' },
              { id: 'events', label: 'Events' },
              { id: 'bafb', label: 'BAFB 2027' },
            ].map((item) => {
              const active = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={active ? 'true' : undefined}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-[#F4F3EF] font-medium' : 'text-[#A6A49E] hover:text-[#F4F3EF]'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 -bottom-0.5 h-[1.5px] origin-left bg-[#2C8B8E] transition-transform duration-300 ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-5 shrink-0">
            {isAuthenticated ? (
              <Link
                to={dashboardHref}
                className="tactile-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#F4F3EF] px-4 py-2 text-sm font-medium text-[#0F0F0E] hover:bg-white whitespace-nowrap shrink-0"
              >
                <span>Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="link-sweep text-sm font-medium text-[#B9B7B0] hover:text-[#F4F3EF] transition-colors whitespace-nowrap shrink-0"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="tactile-btn inline-flex min-h-[38px] items-center rounded-full bg-[#F4F3EF] px-4 py-2 text-sm font-medium text-[#0F0F0E] hover:bg-white whitespace-nowrap shrink-0"
                >
                  Join Community
                </Link>
              </>
            )}
          </div>
        </div>
        <ScrollProgressRail />
      </header>

      <main className="flex-1">
        {/* Fixed Stationary Hero Background (fades in place, zero movement on scroll) */}
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-16 h-[76vh] max-h-[820px] overflow-hidden pointer-events-none z-0 bg-[#0F0F0E]"
          style={{
            visibility: heroPhotoOpacity <= 0.005 ? 'hidden' : 'visible',
          }}
        >
          <img
            src={MEDIA_ASSETS.campus}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center will-change-[opacity]"
            style={{ opacity: heroPhotoOpacity }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F0F0E] via-[#0F0F0E]/58 to-[#0F0F0E]/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F0F0E]/88 via-[#0F0F0E]/35 to-transparent" />
        </div>

        {/* Hero Section (Transparent over fixed photo; text scrolls cleanly upward) */}
        <section
          ref={heroRef}
          className="relative z-10 min-h-[76vh] max-h-[820px] flex items-end overflow-hidden bg-transparent"
        >
          <div
            className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-8 pt-24 pb-12 sm:pb-18 will-change-[transform,opacity]"
            style={{
              transform: `translate3d(0, ${heroTextY}px, 0)`,
              opacity: heroTextOpacity,
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-8">
              <div className="max-w-3xl">
                <p
                  className="animate-hero-rise font-serif italic text-[17px] sm:text-lg text-[#6BC2C5]"
                  style={{ animationDelay: '60ms' }}
                >
                  विचारात् आविष्कारम् — From Ideas to Innovation
                </p>
                <h1
                  className="animate-hero-rise font-hero mt-4 text-4xl sm:text-5xl lg:text-[64px] font-semibold tracking-[-0.025em] leading-[1.06] text-[#F4F3EF]"
                  style={{ animationDelay: '150ms' }}
                >
                  Build with India’s next generation of developers.
                </h1>
                <p
                  className="animate-hero-rise mt-5 max-w-xl text-base sm:text-[17px] leading-relaxed text-[#D0CEC8]"
                  style={{ animationDelay: '240ms' }}
                >
                  Vasudev Developer Community is a Vasudev AI initiative bringing students, engineers,
                  and researchers together through monthly sessions across 2027.
                </p>
              </div>

              <div className="hidden sm:block shrink-0 pb-1" style={{ opacity: cueOpacity }}>
                <a
                  href="#focus"
                  aria-label="Scroll to community focus areas"
                  className="animate-hero-rise inline-flex flex-col items-center gap-2 text-xs text-[#A6A49E] hover:text-[#6BC2C5] transition-colors"
                  style={{ animationDelay: '360ms' }}
                >
                  <span className="font-mono tracking-wide">2027</span>
                  <ArrowDown className="h-4 w-4 animate-scroll-cue" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet 2027 Ledger Strip */}
        <section className="relative z-10 border-t border-b border-[#2A2926] bg-[#0F0F0E]">
          <div className="mx-auto max-w-6xl px-5 sm:px-8 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#2A2926]">
            <Reveal delay={0} distance="sm" className="py-7 sm:pr-8 group">
              <p className="font-mono text-3xl font-medium tabular-nums text-[#F4F3EF] transition-colors group-hover:text-[#6BC2C5]">
                10,000
              </p>
              <p className="mt-1.5 text-sm text-[#B9B7B0]">
                Community member goal by December 2027
              </p>
            </Reveal>
            <Reveal delay={90} distance="sm" className="py-7 sm:px-8 group">
              <p className="font-mono text-3xl font-medium tabular-nums text-[#F4F3EF] transition-colors group-hover:text-[#6BC2C5]">
                Jan – Nov
              </p>
              <p className="mt-1.5 text-sm text-[#B9B7B0]">
                Monthly workshops, meetups & open-source sprints
              </p>
            </Reveal>
            <Reveal delay={180} distance="sm" className="py-7 sm:pl-8">
              <p className="font-mono text-3xl font-medium tabular-nums text-[#6BC2C5]">Dec 2027</p>
              <p className="mt-1.5 text-sm text-[#B9B7B0]">
                Building AI for Bharat 2027 flagship initiative
              </p>
            </Reveal>
          </div>
        </section>

        {/* Asymmetric Focus Areas Section */}
        <section id="focus" className="relative z-10 bg-[#0F0F0E] scroll-mt-16 font-focus">
          <div className="mx-auto max-w-6xl px-5 sm:px-8 py-20 sm:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <Reveal className="lg:col-span-5 lg:sticky lg:top-28" distance="md">
              <p className="font-mono text-xs text-[#6BC2C5] mb-3">01 / Focus Areas</p>
              <h2 className="font-focus text-3xl sm:text-4xl font-semibold tracking-[-0.02em] leading-[1.15] text-[#F4F3EF]">
                Moving beyond consuming technology to actively creating it.
              </h2>
              <p className="mt-5 text-[15.5px] leading-[1.65] text-[#B9B7B0]">
                Six core disciplines anchor our 2027 calendar. Every member picks from these exact
                pillars during onboarding so upcoming sessions and study circles stay relevant.
              </p>
              {!isAuthenticated && (
                <Link
                  to="/register"
                  className="group mt-7 inline-flex items-center gap-2 text-sm font-medium text-[#6BC2C5] hover:text-[#93D8DA] transition-colors"
                >
                  <span className="link-sweep">Create your member profile</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              )}
            </Reveal>

            <div className="lg:col-span-7 border-t border-[#2A2926] divide-y divide-[#2A2926]">
              {FOCUS_PILLARS.map((pillar, idx) => (
                <Reveal key={pillar.title} delay={idx * 55} distance="sm">
                  <div className="group py-6 sm:py-7 -mx-3 px-3 rounded-lg grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-baseline transition-colors duration-200 hover:bg-[#141412]/80">
                    <span className="sm:col-span-1 font-mono text-xs text-[#8A8881] tabular-nums transition-colors duration-200 group-hover:text-[#6BC2C5]">
                      {pillar.index}
                    </span>
                    <h3 className="sm:col-span-5 font-focus text-lg font-medium tracking-[-0.01em] text-[#F4F3EF] transition-transform duration-200 group-hover:translate-x-0.5">
                      {pillar.title}
                    </h3>
                    <p className="sm:col-span-6 text-[14.5px] leading-[1.6] text-[#B3B1AA]">
                      {pillar.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
          </div>
        </section>

        {/* 02 / Our Philosophy — Editorial Statement Above 3-Column Pillars */}
        <section
          id="philosophy"
          className="relative z-10 border-t border-[#2A2926] bg-[#141412] scroll-mt-16 font-focus"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-8 py-20 sm:py-28 space-y-14 sm:space-y-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-end">
              <Reveal className="lg:col-span-7" distance="md">
                <p className="font-mono text-xs text-[#6BC2C5] mb-3">02 / Our Philosophy</p>
                <h2 className="font-focus text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-[-0.025em] leading-[1.12] text-[#F4F3EF]">
                  Technology becomes more powerful when people build together.
                </h2>
                <p className="mt-6 max-w-2xl text-[15.5px] leading-[1.7] text-[#B9B7B0]">
                  VDC is more than a social group or an online community. It is an effort to build
                  a connected ecosystem of people who are passionate about technology, creativity
                  and innovation — where beginners feel welcome, experienced builders share what
                  they know, and everyone gets the chance to contribute.
                </p>
              </Reveal>

              <Reveal
                delay={100}
                distance="sm"
                className="lg:col-span-5 lg:pl-8 lg:pb-1 space-y-1.5"
              >
                <p className="font-flagship italic text-2xl sm:text-[28px] leading-[1.28] tracking-[-0.015em] text-[#B9B7B0]">
                  Learn together.
                </p>
                <p className="font-flagship italic text-2xl sm:text-[28px] leading-[1.28] tracking-[-0.015em] text-[#D8D6CF]">
                  Build together.
                </p>
                <p className="font-flagship italic text-2xl sm:text-[28px] leading-[1.28] tracking-[-0.015em] text-[#6BC2C5]">
                  Grow together.
                </p>
              </Reveal>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border-t border-b border-[#2A2926] divide-y md:divide-y-0 md:divide-x divide-[#2A2926]">
              {PHILOSOPHY_PILLARS.map((pillar, idx) => (
                <Reveal key={pillar.index} delay={idx * 70} distance="sm" className="h-full">
                  <div className="group relative flex h-full flex-col justify-between gap-8 py-8 sm:py-10 px-4 sm:px-7 lg:px-8 transition-colors duration-200 hover:bg-[#191917]/65">
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-[1.5px] origin-left bg-[#2C8B8E] scale-x-0 transition-transform duration-300 group-hover:scale-x-100"
                    />
                    <div>
                      <span className="font-mono text-xs tabular-nums text-[#8A8881] transition-colors duration-200 group-hover:text-[#6BC2C5]">
                        {pillar.index}
                      </span>
                      <h3 className="font-focus mt-4 text-xl font-semibold tracking-[-0.015em] text-[#F4F3EF] transition-transform duration-200 group-hover:translate-x-0.5">
                        {pillar.title}
                      </h3>
                      <p className="mt-3 text-[15px] leading-[1.65] text-[#B3B1AA]">
                        {pillar.description}
                      </p>
                    </div>
                    <p className="font-mono text-xs tracking-wide text-[#8A8881] pt-2 transition-colors duration-200 group-hover:text-[#D0CEC8]">
                      {pillar.maxim}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Road to Building AI for Bharat 2027 — Interactive Chapter Timeline + Events */}
        <section id="events" className="relative z-10 border-t border-[#2A2926] bg-[#0F0F0E] scroll-mt-16 font-roadmap">
          <div className="mx-auto max-w-6xl px-5 sm:px-8 py-20 sm:py-28 space-y-16">
            <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div>
                <p className="font-mono text-xs text-[#6BC2C5] mb-3">03 / 2027 Roadmap</p>
                <h2 className="font-roadmap text-3xl sm:text-4xl font-semibold tracking-[-0.015em] text-[#F4F3EF]">
                  Road to Building AI for Bharat 2027
                </h2>
                <p className="mt-3 max-w-2xl font-sans text-[15px] leading-relaxed text-[#B9B7B0]">
                  Four phases guiding our community growth from January through November before the
                  December flagship gathering. Select any phase to inspect its milestone focus.
                </p>
              </div>
              <Link
                to={isAuthenticated ? '/events' : '/register'}
                className="group inline-flex items-center gap-1.5 text-sm font-medium text-[#F4F3EF] border-b border-[#F4F3EF]/35 hover:border-[#6BC2C5] hover:text-[#6BC2C5] pb-0.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore all events</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Reveal>

            {/* Interactive Animated Chapter Timeline */}
            <ChapterTimeline />

            {/* Upcoming Monthly Events Preview */}
            <div className="pt-4">
              <Reveal
                distance="sm"
                className="mb-8 flex items-baseline justify-between gap-4 border-b border-[#2A2926] pb-4"
              >
                <h3 className="font-roadmap text-xl font-semibold tracking-[-0.01em] text-[#F4F3EF]">
                  Upcoming monthly sessions
                </h3>
                <span className="font-sans text-xs text-[#8A8881]">
                  {isAuthenticated ? 'Click any session to register' : 'Sign in to confirm a seat'}
                </span>
              </Reveal>

              {preview?.events ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-10">
                  {preview.events.map((event, idx) => (
                    <Reveal key={event.id} delay={idx * 80} distance="md">
                      <Link
                        to={isAuthenticated ? `/events/${event.id}` : '/register'}
                        className="group flex h-full flex-col focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
                      >
                        <div className="aspect-[16/10] w-full overflow-hidden rounded-sm bg-[#1F1F1C]">
                          <img
                            src={getEventImage(event.image_key)}
                            alt={event.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                          />
                        </div>
                        <div className="pt-4 pb-5 border-b border-[#2A2926] group-hover:border-[#2C8B8E]/70 transition-colors flex flex-1 flex-col">
                          <span className="font-mono text-xs text-[#8A8881] tabular-nums">
                            {event.month_label} · {event.mode}
                          </span>
                          <h4 className="font-roadmap mt-2.5 text-[19px] font-medium leading-snug tracking-[-0.01em] text-[#F4F3EF] group-hover:text-[#6BC2C5] transition-colors">
                            {event.title}
                          </h4>
                          <p className="font-sans mt-2 flex-1 text-sm leading-relaxed text-[#A6A49E] line-clamp-2">
                            {event.summary}
                          </p>
                          <div className="mt-4 flex items-center justify-between text-xs text-[#8A8881]">
                            <span className="font-mono tabular-nums truncate">
                              {formatEventDate(event.date_time)}
                            </span>
                            <span className="inline-flex items-center gap-1 font-medium text-[#F4F3EF] shrink-0">
                              {isAuthenticated ? 'Details' : 'Register'}
                              <ArrowUpRight
                                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                aria-hidden="true"
                              />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </Reveal>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="aspect-[16/10] rounded-sm skeleton-shimmer" />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Building AI for Bharat 2027 — Full-Bleed Atmospheric Flagship */}
        <section id="bafb" className="relative z-10 border-t border-[#2A2926] bg-[#0F0F0E] scroll-mt-16">
          <div className="relative h-[360px] sm:h-[460px] w-full overflow-hidden bg-[#0F0F0E]">
            <ParallaxMedia
              src={MEDIA_ASSETS.flagship}
              alt="Orbital night-lights view of India glowing across its cities and highways representing Building AI for Bharat 2027"
              className="h-full w-full"
              imgClassName="object-[center_36%] opacity-90"
              strength={30}
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0F0F0E] via-[#0F0F0E]/30 to-[#0F0F0E]/20 pointer-events-none"
              aria-hidden="true"
            />
            <Reveal
              distance="sm"
              className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-5 sm:px-8 pb-8 sm:pb-12"
            >
              <p className="font-mono text-xs text-[#6BC2C5]">
                04 / December 2027 · Flagship Initiative
              </p>
              <h2 className="font-flagship mt-2 max-w-3xl text-3xl sm:text-5xl lg:text-[54px] font-normal tracking-[-0.02em] leading-[1.08] text-[#F4F3EF]">
                Building AI for Bharat 2027
              </h2>
            </Reveal>
          </div>

          <div className="mx-auto max-w-6xl px-5 sm:px-8 pt-10 pb-20 sm:pb-28 space-y-14">
            <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              <p className="lg:col-span-6 font-flagship italic text-2xl sm:text-[30px] leading-[1.32] tracking-[-0.01em] text-[#F4F3EF]">
                “India doesn’t just need more AI users. It needs more AI builders.”
              </p>
              <div className="lg:col-span-6 space-y-5">
                <p className="font-serif text-[16.5px] leading-[1.7] text-[#C8C6BF]">
                  Planned with free core participant access, Building AI for Bharat brings together
                  students, independent developers, mentors, and institutions around a focused
                  five-stage innovation journey.
                </p>
                <p className="text-sm leading-relaxed text-[#8A8881]">
                  Early interest notifies you when applications and tracks open. It does not confirm
                  event participation and is kept strictly separate from monthly event registrations.
                </p>
              </div>
            </Reveal>

            {/* Horizontal 5-stage journey rail with staggered reveal & hover hairline */}
            <div className="grid grid-cols-2 sm:grid-cols-5 border-t border-b border-[#2A2926] divide-y sm:divide-y-0 sm:divide-x divide-[#2A2926]">
              {BAFB_JOURNEY.map((stage, idx) => (
                <Reveal key={stage.label} delay={idx * 65} distance="sm" className={idx === BAFB_JOURNEY.length - 1 ? 'col-span-2 sm:col-span-1' : ''}>
                  <div className="group relative h-full py-6 px-4 sm:px-6 transition-colors duration-200 hover:bg-[#141412]/70">
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-[1.5px] origin-left bg-[#2C8B8E] scale-x-0 transition-transform duration-300 group-hover:scale-x-100"
                    />
                    <p className="font-mono text-xs text-[#6BC2C5] tabular-nums">{stage.duration}</p>
                    <p className="font-flagship mt-2 text-lg font-normal tracking-[-0.01em] text-[#F4F3EF] transition-transform duration-200 group-hover:translate-x-0.5">
                      {stage.label}
                    </p>
                    <p className="font-sans mt-1.5 text-xs leading-relaxed text-[#A6A49E]">{stage.detail}</p>
                  </div>
                </Reveal>
              ))}
            </div>

            {/* Clear legend + action */}
            <Reveal className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="flex flex-col sm:flex-row gap-6 sm:gap-10">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#166534] px-2 py-0.5 text-[11px] font-medium tracking-wide text-[#F0FDF4]">
                    <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                    Confirmed Registration
                  </span>
                  <p className="text-xs text-[#8A8881]">
                    Jan–Nov 2027 monthly events · Listed in My Events
                  </p>
                </div>
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#2C8B8E]/80 bg-[#0D2627]/55 px-2 py-0.5 text-[11px] font-medium tracking-wide text-[#6BC2C5]">
                    <Bookmark className="h-3 w-3" aria-hidden="true" />
                    Early Interest Logged
                  </span>
                  <p className="text-xs text-[#8A8881]">
                    BAFB 2027 updates only · Kept outside My Events
                  </p>
                </div>
              </div>

              <Link
                to={isAuthenticated ? dashboardHref : '/register'}
                className="tactile-btn group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#2C8B8E]/80 px-6 py-3 text-sm font-medium text-[#6BC2C5] hover:bg-[#0D2627] hover:border-[#3AA5A8] whitespace-nowrap shrink-0 self-start lg:self-auto"
              >
                <Bookmark className="h-4 w-4" aria-hidden="true" />
                <span>Express Early Interest</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Clean Institutional Footer */}
      <footer className="relative z-10 border-t border-[#2A2926] bg-[#0F0F0E]">
        <div className="mx-auto flex flex-col sm:flex-row max-w-6xl items-start sm:items-center justify-between gap-4 px-5 sm:px-8 py-8 text-xs text-[#8A8881]">
          <div className="space-y-1">
            <p className="text-[#B9B7B0] font-medium">
              Vasudev Developer Community · An initiative by Vasudev AI
            </p>
            <p>One Community. One Mission. A Year of Building.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 shrink-0">
            <a
              href="mailto:vdc@vasudevai.in"
              className="link-sweep hover:text-[#F4F3EF] transition-colors"
            >
              vdc@vasudevai.in
            </a>
            <a
              href="https://vdc.vasudevai.in"
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center gap-1 hover:text-[#F4F3EF] transition-colors"
            >
              <span className="link-sweep">vdc.vasudevai.in</span>
              <ArrowUpRight
                className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
