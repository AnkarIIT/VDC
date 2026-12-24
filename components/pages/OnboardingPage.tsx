'use client';
import { useState, type FormEvent } from 'react';
import { Check, LogOut } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useRouter } from '@/lib/router';
import { INTEREST_OPTIONS } from '@/lib/types';

export function OnboardingPage() {
  const { profile, setProfileState, logout } = useAuth();
  const { navigate } = useRouter();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [institution, setInstitution] = useState(profile?.institution ?? '');
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleInterest = (item: string) => {
    setError(null);
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (interests.length === 0) {
      setError('Select at least one area of interest to continue.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const updated = await api.updateProfile({
        full_name: fullName.trim(),
        institution: institution.trim(),
        interests,
        onboarding_completed: true,
      });
      setProfileState(updated);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F0F0E] text-[#F4F3EF] flex flex-col">
      <header className="h-16 border-b border-[#2A2926]">
        <div className="mx-auto flex h-full max-w-2xl items-center justify-between px-5 sm:px-6">
          <span className="text-[17px] font-bold tracking-[-0.03em] text-[#F4F3EF]">VDC</span>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/', { replace: true });
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm text-[#8A8881] hover:text-[#F4F3EF] transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-2xl px-5 sm:px-6 py-12 sm:py-16">
        <div className="animate-hero-rise" style={{ animationDelay: '40ms' }}>
          <p className="font-mono text-xs text-[#6BC2C5]">Member Onboarding</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#F4F3EF]">
            Complete your profile
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#B9B7B0]">
            We only ask for three details so you can register for monthly events across 2027 without
            re-entering them.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="animate-hero-rise mt-10 border-t border-[#2A2926] pt-8 space-y-7"
          style={{ animationDelay: '130ms' }}
        >
          <div>
            <label htmlFor="onboard-name" className="block text-sm font-medium text-[#F4F3EF] mb-1.5">
              Full name
            </label>
            <input
              id="onboard-name"
              type="text"
              required
              maxLength={120}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ananya Sharma"
              className="w-full min-h-[44px] rounded-lg border border-[#2A2926] bg-[#141412] px-3.5 py-2.5 text-sm text-[#F4F3EF] placeholder:text-[#6D6B65] transition-colors focus:border-[#2C8B8E] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="onboard-institution"
              className="block text-sm font-medium text-[#F4F3EF] mb-1.5"
            >
              Institution or organization
            </label>
            <input
              id="onboard-institution"
              type="text"
              required
              maxLength={160}
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="e.g. NIT Surathkal, Independent Builder"
              className="w-full min-h-[44px] rounded-lg border border-[#2A2926] bg-[#141412] px-3.5 py-2.5 text-sm text-[#F4F3EF] placeholder:text-[#6D6B65] transition-colors focus:border-[#2C8B8E] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-[#F4F3EF] mb-1">
              Community interests
            </span>
            <p className="text-xs text-[#8A8881] mb-3">
              Select one or more pillars you want to follow.
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Community interests">
              {INTEREST_OPTIONS.map((option) => {
                const active = interests.includes(option);
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleInterest(option)}
                    className={`tactile-btn inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium cursor-pointer ${
                      active
                        ? 'border-[#2C8B8E] bg-[#0D2627] text-[#6BC2C5]'
                        : 'border-[#2A2926] bg-transparent text-[#B9B7B0] hover:border-[#3C3A35] hover:text-[#F4F3EF]'
                    }`}
                  >
                    {active && (
                      <Check
                        className="h-3.5 w-3.5 shrink-0 animate-confirm-pop"
                        aria-hidden="true"
                      />
                    )}
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p
              className="animate-panel-fade border-t border-b border-red-500/40 py-2.5 text-sm text-red-300"
              role="alert"
            >
              {error}
            </p>
          )}

          <div className="border-t border-[#2A2926] pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <span className="text-xs font-mono text-[#8A8881] truncate">{profile?.email}</span>
            <button
              type="submit"
              disabled={submitting}
              className="tactile-btn min-h-[46px] rounded-full bg-[#F4F3EF] px-6 py-2.5 text-sm font-medium text-[#0F0F0E] hover:bg-white disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {submitting ? 'Saving...' : 'Enter Dashboard'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
