import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Ephemeral CSPRNG fallback strictly for local preview testing when env var is omitted.
const JWT_SECRET =
  process.env.VDC_JWT_SECRET && process.env.VDC_JWT_SECRET.trim().length > 0
    ? process.env.VDC_JWT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'vdc-store.json');

const ALLOWED_INTERESTS = [
  'Software Dev',
  'AI & ML',
  'Open Source',
  'Projects & Innovation',
  'Learning & Knowledge Sharing',
  'Community & Collaboration',
] as const;

const ALLOWED_BAFB_TRACKS = ['Builder', 'Student', 'Researcher', 'Mentor'] as const;

interface StoredUser {
  user_id: string;
  email: string;
  password_hash: string;
  password_salt: string;
  provider: 'email' | 'google_demo';
  created_at: string;
}

interface Profile {
  user_id: string;
  email: string;
  full_name: string;
  institution: string;
  interests: string[];
  onboarding_completed: boolean;
  updated_at: string;
}

interface Announcement {
  id: string;
  title: string;
  body: string;
  tag: string;
  published_at: string;
}

interface EventRecord {
  id: string;
  slug: string;
  title: string;
  month_label: string;
  date_time: string;
  mode: 'Online' | 'In-Person' | 'Hybrid';
  location: string;
  summary: string;
  description: string;
  agenda: string[];
  capacity: number;
  image_key: 'campus' | 'systems' | 'opensource' | 'flagship';
  /** Working live website for the featured (next/spotlight) event, else null. */
  live_url: string | null;
}

// Live site of the currently featured event (January 2027 session). Move this
// to another event's seed row when the spotlight event changes.
const FEATURED_EVENT_LIVE_URL = 'https://ignition.vasudevai.in/';
const FEATURED_EVENT_SLUG = 'jan-2027-reliable-rust-apis';

interface EventRegistration {
  id: string;
  user_id: string;
  event_id: string;
  registered_at: string;
}

interface BafbEarlyInterest {
  id: string;
  user_id: string;
  track: 'Builder' | 'Student' | 'Researcher' | 'Mentor';
  note: string;
  created_at: string;
  updated_at: string;
}

interface StoreState {
  users: StoredUser[];
  profiles: Profile[];
  announcements: Announcement[];
  events: EventRecord[];
  // Structurally separate collections mirroring PostgreSQL schema in backend/migrations/001_init.sql
  event_registrations: EventRegistration[];
  bafb_early_interest: BafbEarlyInterest[];
}

const SEED_ANNOUNCEMENTS: Announcement[] = [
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

const SEED_EVENTS: EventRecord[] = [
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

function createDefaultStore(): StoreState {
  return {
    users: [],
    profiles: [],
    announcements: SEED_ANNOUNCEMENTS,
    events: SEED_EVENTS,
    event_registrations: [],
    bafb_early_interest: [],
  };
}

function loadStore(): StoreState {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreState>;
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        profiles: Array.isArray(parsed.profiles) ? parsed.profiles : [],
        announcements:
          Array.isArray(parsed.announcements) && parsed.announcements.length > 0
            ? parsed.announcements
            : SEED_ANNOUNCEMENTS,
        events:
          Array.isArray(parsed.events) && parsed.events.length > 0
            ? parsed.events
            : SEED_EVENTS,
        event_registrations: Array.isArray(parsed.event_registrations)
          ? parsed.event_registrations
          : [],
        bafb_early_interest: Array.isArray(parsed.bafb_early_interest)
          ? parsed.bafb_early_interest
          : [],
      };
    }
  } catch (err) {
    console.warn('Could not load existing store file, initializing clean seed:', err);
  }
  return createDefaultStore();
}

function saveStore(state: StoreState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist local store:', err);
  }
}

const store = loadStore();

// Backfill for stores persisted before live_url existed: normalize the field
// on every event and ensure the featured event carries its live URL.
(function backfillLiveUrls() {
  let changed = false;
  for (const event of store.events) {
    if (event.live_url === undefined) {
      event.live_url = event.slug === FEATURED_EVENT_SLUG ? FEATURED_EVENT_LIVE_URL : null;
      changed = true;
    }
    if (event.slug === FEATURED_EVENT_SLUG && !event.live_url) {
      event.live_url = FEATURED_EVENT_LIVE_URL;
      changed = true;
    }
  }
  if (changed) saveStore(store);
})();

// Crypto helpers
function hashPassword(password: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

const DEMO_USER_ID = '99999999-9999-4999-8999-999999999901';
const DEMO_EMAIL = 'demo.vasudevai.com';
const DEMO_PASSWORD = 'vdc2027';

function ensureDemoAccount(): void {
  const existing = store.users.find(
    (u) => u.user_id === DEMO_USER_ID || u.email.toLowerCase() === DEMO_EMAIL
  );
  const now = new Date().toISOString();
  const { hash, salt } = hashPassword(DEMO_PASSWORD);

  if (existing) {
    if (existing.email !== DEMO_EMAIL || !verifyPassword(DEMO_PASSWORD, existing.password_salt, existing.password_hash)) {
      existing.email = DEMO_EMAIL;
      existing.password_hash = hash;
      existing.password_salt = salt;
      const existingProfile = store.profiles.find((p) => p.user_id === existing.user_id);
      if (existingProfile) {
        existingProfile.email = DEMO_EMAIL;
        existingProfile.updated_at = now;
      }
      saveStore(store);
    }
    return;
  }

  store.users.push({
    user_id: DEMO_USER_ID,
    email: DEMO_EMAIL,
    password_hash: hash,
    password_salt: salt,
    provider: 'email',
    created_at: now,
  });

  if (!store.profiles.some((p) => p.user_id === DEMO_USER_ID)) {
    store.profiles.push({
      user_id: DEMO_USER_ID,
      email: DEMO_EMAIL,
      full_name: 'Aarav Mehta',
      institution: 'IIT Bombay',
      interests: ['Software Dev', 'AI & ML', 'Open Source'],
      onboarding_completed: true,
      updated_at: now,
    });
  }

  // Two confirmed monthly events (leaving March, August & October open to test live registration).
  const seededRegs = [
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
  for (const reg of seededRegs) {
    const alreadyExists = store.event_registrations.some(
      (r) => r.user_id === DEMO_USER_ID && r.event_id === reg.event_id
    );
    if (!alreadyExists) {
      store.event_registrations.push({
        id: reg.id,
        user_id: DEMO_USER_ID,
        event_id: reg.event_id,
        registered_at: reg.registered_at,
      });
    }
  }

  // Separate BAFB 2027 early-interest entry (never shown inside My Events).
  if (!store.bafb_early_interest.some((b) => b.user_id === DEMO_USER_ID)) {
    store.bafb_early_interest.push({
      id: '77777777-7777-4777-8777-777777777701',
      user_id: DEMO_USER_ID,
      track: 'Builder',
      note: 'Interested in building lightweight multilingual evaluation tooling for campus developers.',
      created_at: '2026-12-18T16:45:00Z',
      updated_at: '2026-12-18T16:45:00Z',
    });
  }

  saveStore(store);
}

ensureDemoAccount();

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function signToken(payload: { sub: string; email: string }): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(
    JSON.stringify({
      sub: payload.sub,
      email: payload.email,
      aud: 'authenticated',
      iat: now,
      exp: now + 60 * 60 * 24 * 7,
    })
  );
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest();
  return `${header}.${body}.${base64UrlEncode(sig)}`;
}

function verifyToken(token: string): { sub: string; email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest()
  );
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as {
      sub?: string;
      email?: string;
      exp?: number;
    };
    if (!decoded.sub || !decoded.email || !decoded.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return { sub: decoded.sub, email: decoded.email };
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  user?: { user_id: string; email: string };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required', code: 'unauthorized' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session token', code: 'unauthorized' });
    return;
  }
  req.user = { user_id: payload.sub, email: payload.email };
  next();
}

function getOrCreateProfile(userId: string, email: string): Profile {
  let profile = store.profiles.find((p) => p.user_id === userId);
  if (!profile) {
    profile = {
      user_id: userId,
      email,
      full_name: '',
      institution: '',
      interests: [],
      onboarding_completed: false,
      updated_at: new Date().toISOString(),
    };
    store.profiles.push(profile);
    saveStore(store);
  }
  return profile;
}

function decorateEvent(event: EventRecord, userId: string) {
  const registrations = store.event_registrations.filter((r) => r.event_id === event.id);
  const isRegistered = registrations.some((r) => r.user_id === userId);
  // Include a deterministic community baseline so seats look realistic without faking user counts
  return {
    ...event,
    registered_count: registrations.length,
    is_registered: isRegistered,
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // Basic security headers + strict same-origin / preview CORS
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    const origin = req.headers.origin;
    const allowedOrigins = new Set([
      `http://localhost:${PORT}`,
      'http://localhost:5173',
      'https://vdc.vasudevai.in',
      process.env.APP_URL || '',
    ]);
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Accept');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // -------------------------------------------------------------------------
  // Public Health Endpoint
  // -------------------------------------------------------------------------
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'vdc-preview-api',
      dev_auth_mode: true,
      note: 'Standalone local preview mirroring backend/src (Rust/Axum) REST contract.',
    });
  });

  // Public catalog preview for the landing page (no private member data exposed)
  app.get('/api/public/preview', (_req, res) => {
    const events = [...store.events]
      .sort((a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime())
      .slice(0, 3)
      .map((event) => ({
        id: event.id,
        slug: event.slug,
        title: event.title,
        month_label: event.month_label,
        date_time: event.date_time,
        mode: event.mode,
        location: event.location,
        summary: event.summary,
        image_key: event.image_key,
      }));
    const announcements = [...store.announcements]
      .sort((a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime())
      .slice(0, 3);
    res.json({ events, announcements });
  });

  // -------------------------------------------------------------------------
  // Local Dev Auth Endpoints (mirrors Supabase Email/Password + Google OAuth)
  // -------------------------------------------------------------------------
  app.post('/api/auth/signup', (req, res) => {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(rawEmail)) {
      res.status(400).json({ error: 'Enter a valid email address.', code: 'invalid_email' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({
        error: 'Password must be at least 8 characters.',
        code: 'weak_password',
      });
      return;
    }

    const existing = store.users.find((u) => u.email === rawEmail);
    if (existing) {
      res.status(409).json({
        error: 'An account with this email already exists. Please sign in.',
        code: 'email_exists',
      });
      return;
    }

    const userId = crypto.randomUUID();
    const { hash, salt } = hashPassword(password);
    const now = new Date().toISOString();
    store.users.push({
      user_id: userId,
      email: rawEmail,
      password_hash: hash,
      password_salt: salt,
      provider: 'email',
      created_at: now,
    });
    const profile = getOrCreateProfile(userId, rawEmail);
    saveStore(store);

    const token = signToken({ sub: userId, email: rawEmail });
    res.status(201).json({ token, profile });
  });

  app.post('/api/auth/login', (req, res) => {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if ((!isValidEmail(rawEmail) && rawEmail !== DEMO_EMAIL) || password.length === 0) {
      res.status(400).json({ error: 'Email and password are required.', code: 'bad_request' });
      return;
    }

    const user = store.users.find((u) => u.email === rawEmail);
    if (!user || user.provider !== 'email' || !verifyPassword(password, user.password_salt, user.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.', code: 'invalid_credentials' });
      return;
    }

    const profile = getOrCreateProfile(user.user_id, user.email);
    const token = signToken({ sub: user.user_id, email: user.email });
    res.json({ token, profile });
  });

  app.post('/api/auth/google-demo', (req, res) => {
    const rawEmail =
      typeof req.body?.email === 'string' && isValidEmail(req.body.email.trim().toLowerCase())
        ? req.body.email.trim().toLowerCase()
        : 'member.demo@vdc.vasudevai.in';

    let user = store.users.find((u) => u.email === rawEmail);
    if (!user) {
      user = {
        user_id: crypto.randomUUID(),
        email: rawEmail,
        password_hash: '',
        password_salt: '',
        provider: 'google_demo',
        created_at: new Date().toISOString(),
      };
      store.users.push(user);
    }

    const profile = getOrCreateProfile(user.user_id, user.email);
    saveStore(store);

    const token = signToken({ sub: user.user_id, email: user.email });
    res.json({ token, profile });
  });

  // -------------------------------------------------------------------------
  // Protected Member & Event Endpoints
  // -------------------------------------------------------------------------
  app.get('/api/me', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const profile = getOrCreateProfile(user.user_id, user.email);
    res.json(profile);
  });

  app.put('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const fullName = typeof req.body?.full_name === 'string' ? req.body.full_name.trim() : '';
    const institution = typeof req.body?.institution === 'string' ? req.body.institution.trim() : '';
    const rawInterests: unknown[] = Array.isArray(req.body?.interests) ? req.body.interests : [];
    const onboardingCompleted =
      typeof req.body?.onboarding_completed === 'boolean' ? req.body.onboarding_completed : true;

    if (fullName.length < 1 || fullName.length > 120) {
      res.status(400).json({ error: 'Name must be between 1 and 120 characters.', code: 'bad_request' });
      return;
    }
    if (institution.length < 1 || institution.length > 160) {
      res
        .status(400)
        .json({ error: 'Institution must be between 1 and 160 characters.', code: 'bad_request' });
      return;
    }

    const allowedSet = new Set<string>(ALLOWED_INTERESTS);
    const cleanInterests: string[] = [];
    for (const item of rawInterests) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      if (!allowedSet.has(trimmed)) {
        res.status(400).json({ error: `Unsupported interest: ${trimmed}`, code: 'bad_request' });
        return;
      }
      if (!cleanInterests.includes(trimmed)) {
        cleanInterests.push(trimmed);
      }
    }

    if (cleanInterests.length === 0) {
      res
        .status(400)
        .json({ error: 'Select at least one community interest.', code: 'bad_request' });
      return;
    }

    const profile = getOrCreateProfile(user.user_id, user.email);
    profile.full_name = fullName;
    profile.institution = institution;
    profile.interests = cleanInterests;
    profile.onboarding_completed = onboardingCompleted;
    profile.updated_at = new Date().toISOString();
    saveStore(store);

    res.json(profile);
  });

  app.get('/api/announcements', requireAuth, (_req: AuthedRequest, res) => {
    const sorted = [...store.announcements].sort(
      (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
    );
    res.json(sorted);
  });

  app.get('/api/events', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const sorted = [...store.events]
      .sort((a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime())
      .map((event) => decorateEvent(event, user.user_id));
    res.json(sorted);
  });

  app.get('/api/events/:id', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const event = store.events.find((e) => e.id === req.params.id || e.slug === req.params.id);
    if (!event) {
      res.status(404).json({ error: 'Event not found.', code: 'not_found' });
      return;
    }
    res.json(decorateEvent(event, user.user_id));
  });

  // Idempotent registration mirroring Postgres UNIQUE (user_id, event_id) + ON CONFLICT DO NOTHING
  app.post('/api/events/:id/register', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const event = store.events.find((e) => e.id === req.params.id || e.slug === req.params.id);
    if (!event) {
      res.status(404).json({ error: 'Event not found.', code: 'not_found' });
      return;
    }

    getOrCreateProfile(user.user_id, user.email);

    const existing = store.event_registrations.find(
      (r) => r.user_id === user.user_id && r.event_id === event.id
    );
    if (existing) {
      res.json({
        status: 'confirmed',
        already_registered: true,
        registration_id: existing.id,
        event_id: event.id,
        registered_at: existing.registered_at,
      });
      return;
    }

    const registration: EventRegistration = {
      id: crypto.randomUUID(),
      user_id: user.user_id,
      event_id: event.id,
      registered_at: new Date().toISOString(),
    };
    store.event_registrations.push(registration);
    saveStore(store);

    res.status(201).json({
      status: 'confirmed',
      already_registered: false,
      registration_id: registration.id,
      event_id: event.id,
      registered_at: registration.registered_at,
    });
  });

  // Strictly returns confirmed monthly event registrations ONLY (never BAFB early interest).
  app.get('/api/my-events', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const items = store.event_registrations
      .filter((r) => r.user_id === user.user_id)
      .map((r) => {
        const event = store.events.find((e) => e.id === r.event_id);
        if (!event) return null;
        return {
          registration_id: r.id,
          event_id: event.id,
          slug: event.slug,
          title: event.title,
          month_label: event.month_label,
          date_time: event.date_time,
          mode: event.mode,
          location: event.location,
          summary: event.summary,
          image_key: event.image_key,
          registered_at: r.registered_at,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => new Date(a.date_time).getTime() - new Date(b.date_time).getTime());

    res.json(items);
  });

  // Separate resource & storage collection for BAFB 2027 Early Interest.
  app.get('/api/bafb-interest', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const record = store.bafb_early_interest.find((b) => b.user_id === user.user_id) ?? null;
    res.json(record);
  });

  app.post('/api/bafb-interest', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const rawTrack = typeof req.body?.track === 'string' ? req.body.track.trim() : '';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

    if (!(ALLOWED_BAFB_TRACKS as readonly string[]).includes(rawTrack)) {
      res.status(400).json({
        error: `Track must be one of: ${ALLOWED_BAFB_TRACKS.join(', ')}`,
        code: 'bad_request',
      });
      return;
    }
    if (note.length > 600) {
      res.status(400).json({
        error: 'Note must be 600 characters or fewer.',
        code: 'bad_request',
      });
      return;
    }

    getOrCreateProfile(user.user_id, user.email);
    const now = new Date().toISOString();
    const existing = store.bafb_early_interest.find((b) => b.user_id === user.user_id);

    if (existing) {
      existing.track = rawTrack as BafbEarlyInterest['track'];
      existing.note = note;
      existing.updated_at = now;
      saveStore(store);
      res.json(existing);
      return;
    }

    const record: BafbEarlyInterest = {
      id: crypto.randomUUID(),
      user_id: user.user_id,
      track: rawTrack as BafbEarlyInterest['track'],
      note,
      created_at: now,
      updated_at: now,
    };
    store.bafb_early_interest.push(record);
    saveStore(store);
    res.status(201).json(record);
  });

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found', code: 'not_found' });
  });

  // Attach Vite dev middleware or static dist serving
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 injects /@vite/client even when hmr/ws are false in middlewareMode,
    // which triggers a failing WebSocket connection inside the preview iframe.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled in preview middleware mode */'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Centralized error handler (no leaked stack traces)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled request error:', err.message);
    res.status(500).json({ error: 'An unexpected error occurred.', code: 'internal_error' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VDC Member & Event Platform listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VDC server:', err);
  process.exit(1);
});
