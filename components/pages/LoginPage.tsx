'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { getRememberedName, useAuth } from '@/context/AuthContext';
import { LOGIN_HERO_IMAGE, REGISTER_HERO_IMAGE } from '@/lib/media';
import { Link, useRouter } from '@/lib/router';
import { DEMO_PREVIEW_ACCOUNT } from '@/lib/types';

function extractDisplayName(rawEmail: string): string {
  const trimmed = rawEmail.trim();
  if (!trimmed) return '';
  const local = trimmed.split('@')[0] ?? '';
  const firstPart = local.split(/[._+\-\s]+/).find((seg) => /[a-zA-Z]/.test(seg)) ?? '';
  const cleaned = firstPart.replace(/[^a-zA-Z]/g, '').slice(0, 18);
  if (cleaned.length < 2) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

export function LoginPage({ initialMode = 'login' }: { initialMode?: 'login' | 'signup' }) {
  const { login, signup, loginWithGoogleDemo } = useAuth();
  const { navigate } = useRouter();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const normalizedEmail = email.trim().toLowerCase();
  const knownName =
    getRememberedName(normalizedEmail) ||
    (normalizedEmail === DEMO_PREVIEW_ACCOUNT.email ? DEMO_PREVIEW_ACCOUNT.displayName : '');
  const greetingName = knownName || extractDisplayName(email);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const switchMode = (next: 'login' | 'signup') => {
    setMode(next);
    setError(null);
    navigate(next === 'signup' ? '/register' : '/login', { replace: true });
  };

  const routeAfterAuth = (onboardingCompleted: boolean) => {
    navigate(onboardingCompleted ? '/dashboard' : '/onboarding', { replace: true });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const profile =
        mode === 'signup'
          ? await signup(email.trim(), password)
          : await login(email.trim(), password);
      routeAfterAuth(profile.onboarding_completed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleDemo = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const profile = await loginWithGoogleDemo(email.trim() || undefined);
      routeAfterAuth(profile.onboarding_completed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in with Google demo auth.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoAccount = async () => {
    setSubmitting(true);
    setError(null);
    setEmail(DEMO_PREVIEW_ACCOUNT.email);
    setPassword(DEMO_PREVIEW_ACCOUNT.password);
    try {
      const profile = await login(DEMO_PREVIEW_ACCOUNT.email, DEMO_PREVIEW_ACCOUNT.password);
      routeAfterAuth(profile.onboarding_completed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in with the demo account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F0F0E] text-[#F4F3EF] grid grid-cols-1 lg:grid-cols-12 items-stretch">
      <div className="relative lg:col-span-6 min-h-[260px] lg:min-h-screen bg-[#141412] border-b lg:border-b-0 lg:border-r border-[#2A2926] overflow-hidden flex flex-col justify-between p-6 sm:p-10 lg:p-12">
        <div className="absolute inset-0 pointer-events-none">
          <img
            src={LOGIN_HERO_IMAGE}
            alt="Software developer focused on code at blue hour in a minimalist Indian studio"
            referrerPolicy="no-referrer"
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              mode === 'login' ? 'opacity-80' : 'opacity-0'
            }`}
          />
          <img
            src={REGISTER_HERO_IMAGE}
            alt="Open architectural gate leading into a warmly lit courtyard at blue hour welcoming new VDC members"
            referrerPolicy="no-referrer"
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              mode === 'signup' ? 'opacity-85' : 'opacity-0'
            }`}
          />
        </div>
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0F0F0E] via-[#0F0F0E]/55 to-[#0F0F0E]/25 pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between animate-hero-rise">
          <Link
            to="/"
            className="text-lg font-bold tracking-[-0.03em] text-[#F4F3EF] hover:opacity-80 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2C8B8E]"
          >
            VDC
          </Link>
          <span className="font-mono text-xs text-[#A6A49E]">vdc.vasudevai.in</span>
        </div>

        <div className="relative z-10 max-w-lg mt-12 lg:mt-0">
          <p
            className="animate-hero-rise font-serif italic text-[16px] text-[#6BC2C5]"
            style={{ animationDelay: '70ms' }}
          >
            विचारात् आविष्कारम् — From Ideas to Innovation
          </p>
          <h1
            className="animate-hero-rise font-flagship mt-3 text-3xl sm:text-4xl lg:text-[48px] font-normal tracking-[-0.02em] leading-[1.12] text-[#F4F3EF]"
            style={{ animationDelay: '150ms' }}
          >
            {mode === 'login' ? 'Welcome back' : 'Welcome to VDC'}
            {greetingName ? (
              <>
                <span className="text-[#F4F3EF]">, </span>
                <span className="inline-block text-[#6BC2C5] animate-panel-fade">
                  {greetingName}
                </span>
                <span className="text-[#F4F3EF]">.</span>
              </>
            ) : (
              '.'
            )}
          </h1>
          <p
            className="animate-hero-rise mt-4 text-sm sm:text-[15px] leading-relaxed text-[#B9B7B0]"
            style={{ animationDelay: '230ms' }}
          >
            <span key={mode} className="inline-block animate-panel-fade">
              {mode === 'login'
                ? 'We’ve been waiting for you. Your seat is saved, your upcoming 2027 sessions are lined up, and everything is ready right where you left off.'
                : 'Glad you found your way in. Step into a family of builders learning together across every 2027 gathering—your seat at the table starts here.'}
            </span>
          </p>
        </div>
      </div>

      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-md animate-page-enter">
          {/* Sliding Active Underline Tab Switch */}
          <div className="relative grid grid-cols-2 border-b border-[#2A2926]" role="tablist">
            <span
              aria-hidden="true"
              className={`absolute bottom-[-1px] left-0 h-[2px] w-1/2 bg-[#2C8B8E] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                mode === 'signup' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`pb-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap text-center ${
                mode === 'login' ? 'text-[#F4F3EF]' : 'text-[#8A8881] hover:text-[#F4F3EF]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`pb-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap text-center ${
                mode === 'signup' ? 'text-[#F4F3EF]' : 'text-[#8A8881] hover:text-[#F4F3EF]'
              }`}
            >
              Create account
            </button>
          </div>

          <div key={mode} className="animate-panel-fade">
            <h2 className="mt-8 text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#F4F3EF]">
              {mode === 'login' ? 'Sign in to your account' : 'Join the community'}
            </h2>
            <p className="mt-2 text-sm text-[#8A8881]">
              {mode === 'login'
                ? 'Sign in to view your upcoming monthly events and member profile.'
                : 'Create one account to complete onboarding and register for VDC events.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-[#F4F3EF] mb-1.5">
                Email address
              </label>
              <input
                id="auth-email"
                type={mode === 'login' ? 'text' : 'email'}
                inputMode="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@institution.edu.in"
                className="w-full min-h-[44px] rounded-lg border border-[#2A2926] bg-[#141412] px-3.5 py-2.5 text-sm text-[#F4F3EF] placeholder:text-[#6D6B65] transition-colors focus:border-[#2C8B8E] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-[#F4F3EF] mb-1.5">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={mode === 'signup' ? 8 : 1}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Minimum 8 characters' : 'Enter your password'}
                className="w-full min-h-[44px] rounded-lg border border-[#2A2926] bg-[#141412] px-3.5 py-2.5 text-sm text-[#F4F3EF] placeholder:text-[#6D6B65] transition-colors focus:border-[#2C8B8E] focus:outline-none"
              />
            </div>

            {error && (
              <p
                className="animate-panel-fade border-t border-b border-red-500/40 py-2.5 text-sm text-red-300"
                role="alert"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="tactile-btn w-full min-h-[46px] rounded-full bg-[#F4F3EF] px-5 py-2.5 text-sm font-medium text-[#0F0F0E] hover:bg-white disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign in with Email'
                  : 'Create Member Account'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#2A2926]" />
            <span className="text-xs text-[#8A8881]">or</span>
            <div className="h-px flex-1 bg-[#2A2926]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleDemo}
            disabled={submitting}
            className="tactile-btn w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 rounded-full border border-[#2A2926] bg-transparent px-5 py-2.5 text-sm font-medium text-[#F4F3EF] hover:bg-[#181816] hover:border-[#3C3A35] disabled:opacity-60 cursor-pointer"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          {mode === 'login' && (
            <div className="mt-7 border-t border-[#2A2926] pt-6 space-y-3 animate-panel-fade">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-medium text-[#B9B7B0]">Prototype demo account</span>
                <span className="font-mono text-[11px] text-[#6BC2C5]">Pre-loaded member</span>
              </div>
              <button
                type="button"
                onClick={handleDemoAccount}
                disabled={submitting}
                className="tactile-btn group w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border border-[#2C8B8E]/80 bg-[#0D2627]/45 px-5 py-2.5 text-sm font-medium text-[#6BC2C5] hover:bg-[#0D2627] hover:border-[#3AA5A8] disabled:opacity-60 cursor-pointer"
              >
                <span>Preview with Demo Account</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono text-[#8A8881]">
                <span>{DEMO_PREVIEW_ACCOUNT.email}</span>
                <span>{DEMO_PREVIEW_ACCOUNT.password}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
