import type { Announcement } from '@/lib/types';
import type { EventRecord } from './types';

export const ALLOWED_INTERESTS = [
  'Software Dev',
  'AI & ML',
  'Open Source',
  'Projects & Innovation',
  'Learning & Knowledge Sharing',
  'Community & Collaboration',
] as const;

export const ALLOWED_BAFB_TRACKS = ['Builder', 'Student', 'Researcher', 'Mentor'] as const;

// Live site of the currently featured event (January 2027 session). Move this
// to another event's seed row when the spotlight event changes.
export const FEATURED_EVENT_LIVE_URL = 'https://ignition.vasudevai.in/';
export const FEATURED_EVENT_SLUG = 'jan-2027-reliable-rust-apis';

export const DEMO_USER_ID = '99999999-9999-4999-8999-999999999901';
export const DEMO_EMAIL = 'demo.vasudevai.com';
export const DEMO_PASSWORD = 'vdc2027';

export const DEMO_PROFILE = {
  full_name: 'Aarav Mehta',
  institution: 'IIT Bombay',
  interests: ['Software Dev', 'AI & ML', 'Open Source'],
};

export const DEMO_REGISTRATIONS = [
  {
    id: '88888888-8888-4888-8888-888888888801',
    event_id: '22222222-2222-4222-8222-222222222201',
    registered_at: '2026-12-19T10:15:00Z',
  },
  {
    id: '88888888-8888-4888-8888-888888888802',
    event_id: '22222222-2222-4222-8222-222222222203',
    registered_at: '2026-12-20T14:30:00Z',
  },
];

export const DEMO_BAFB = {
  id: '77777777-7777-4777-8777-777777777701',
  track: 'Builder' as const,
  note: 'Interested in building lightweight multilingual evaluation tooling for campus developers.',
  created_at: '2026-12-18T16:45:00Z',
};

export const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    title: '2027 Monthly Event Calendar Published',
    body: 'Eleven focused sessions spanning systems engineering, applied AI, and open-source collaboration run from January through November 2027. Register once per session with your VDC member profile.',
    tag: 'Schedule',
    published_at: '2026-12-18T09:00:00Z',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    title: 'Campus Chapter Leads Call for Interest',
    body: 'We are expanding VDC study circles across Indian engineering colleges toward our 10,000-member goal. Share your institution during onboarding to stay connected with nearby builders.',
    tag: 'Community',
    published_at: '2026-12-12T11:30:00Z',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    title: 'Building AI for Bharat 2027: Early Interest Open',
    body: 'Our flagship December 2027 initiative is accepting early interest notices only. Applications, problem statements, and track assignments open in Q3 2027—early interest notifies you first without confirming a seat.',
    tag: 'BAFB 2027',
    published_at: '2026-12-05T14:00:00Z',
  },
];

export const SEED_EVENTS: EventRecord[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    slug: 'jan-2027-reliable-rust-apis',
    title: 'Production Rust & Async APIs for High-Scale Communities',
    month_label: 'January 2027',
    date_time: '2027-01-23T10:30:00Z',
    mode: 'Online',
    location: 'Live Stream · Link shared on confirmation',
    summary:
      'Hands-on walkthrough of Axum, SQLx, structured error handling, and idempotent PostgreSQL writes.',
    description:
      'Start the 2027 calendar with a practical architecture session built for backend engineers and curious students. We trace a real request lifecycle from JWT validation to connection-pooled PostgreSQL mutations, highlighting how to avoid silent duplication and runtime panics.',
    agenda: [
      '10:30 IST — Welcome & VDC 2027 engineering roadmap',
      '10:45 IST — Designing Axum handlers with zero unwrap()',
      '11:20 IST — Idempotent writes with PostgreSQL UNIQUE constraints',
      '11:55 IST — Open Q&A and starter repository walkthrough',
    ],
    capacity: 300,
    image_key: 'systems',
    live_url: FEATURED_EVENT_LIVE_URL,
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    slug: 'mar-2027-indic-llm-evals',
    title: 'Evaluating Small Language Models on Indic Tasks',
    month_label: 'March 2027',
    date_time: '2027-03-20T05:30:00Z',
    mode: 'Hybrid',
    location: 'Bengaluru Hub & Live Stream',
    summary:
      'Practical benchmarks for latency, quantization, and multilingual accuracy across regional Indian languages.',
    description:
      'Moving from demo prompts to trustworthy systems requires reproducible evaluations. This hybrid workshop brings together builders and researchers to construct lightweight evaluation harnesses for Hindi, Tamil, Marathi, and code-switched queries on commodity hardware.',
    agenda: [
      '11:00 IST — Why generic English benchmarks miss Indic failure modes',
      '11:30 IST — Live lab: building a 50-prompt deterministic eval suite',
      '12:15 IST — Quantization trade-offs for edge and mobile deployment',
      '12:45 IST — Lightning feedback from three community projects',
    ],
    capacity: 180,
    image_key: 'campus',
    live_url: null,
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    slug: 'may-2027-open-source-first-pr',
    title: 'Open Source Maintainer Clinic & First Contribution Sprint',
    month_label: 'May 2027',
    date_time: '2027-05-15T09:00:00Z',
    mode: 'In-Person',
    location: 'IIT Delhi Research Park · Seminar Hall B',
    summary:
      'Pair directly with Indian open-source maintainers to review issues, write crisp tests, and land meaningful PRs.',
    description:
      'Designed for students and early-career engineers making their first substantial contribution beyond documentation typos. Bring your laptop—maintainers from active developer-tool repositories will triage curated issues together in small working tables.',
    agenda: [
      '14:30 IST — Anatomy of a clean issue report and reviewable pull request',
      '15:00 IST — Table matching by stack (Rust, TypeScript, Python)',
      '15:20 IST — Guided contribution sprint with maintainer pairing',
      '17:00 IST — Pull request showcase and next-month follow-up',
    ],
    capacity: 120,
    image_key: 'opensource',
    live_url: null,
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    slug: 'aug-2027-local-first-web-apps',
    title: 'Local-First & Mobile-Resilient Web Engineering',
    month_label: 'August 2027',
    date_time: '2027-08-21T11:30:00Z',
    mode: 'Online',
    location: 'Live Stream · Link shared on confirmation',
    summary:
      'Building fast, low-bandwidth interfaces that remain responsive across tier-2 and tier-3 mobile networks.',
    description:
      'Millions of users in India experience software primarily on mid-range Android devices over variable connectivity. We explore bundle discipline, optimistic UI states, thumb-zone navigation ergonomics, and clean REST contracts that gracefully recover from dropped packets.',
    agenda: [
      '17:00 IST — Latency budgets for real-world Indian mobile networks',
      '17:30 IST — React + TypeScript state design for resilient forms',
      '18:05 IST — Accessibility and WCAG contrast checks on outdoor screens',
      '18:30 IST — Live teardown of member-submitted web apps',
    ],
    capacity: 250,
    image_key: 'systems',
    live_url: null,
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    slug: 'oct-2027-ai-systems-readiness',
    title: 'Systems Readiness Clinic: Preparing Projects for BAFB 2027',
    month_label: 'October 2027',
    date_time: '2027-10-16T06:00:00Z',
    mode: 'Hybrid',
    location: 'Hyderabad Co-Create Commons & Live Stream',
    summary:
      'Architecture reviews and scoping clinics for teams preparing problem statements ahead of December 2027.',
    description:
      'Ahead of our flagship December gathering, this October session focuses on scoping realistic prototypes, estimating inference costs, and documenting public datasets responsibly. Attending this clinic is a monthly event and does not automatically enroll teams in BAFB 2027.',
    agenda: [
      '11:30 IST — What separates a lasting tool from a weekend demo',
      '12:00 IST — Cost modeling and data privacy checklists',
      '12:40 IST — Mentor office hours & peer architecture critiques',
      '13:20 IST — Closing notes on Q4 BAFB 2027 application timeline',
    ],
    capacity: 220,
    image_key: 'flagship',
    live_url: null,
  },
];
