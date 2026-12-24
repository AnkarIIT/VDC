'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { Check, LogOut } from 'lucide-react';
import { BafbInterestSection } from '@/components/BafbInterestSection';
import { Reveal } from '@/components/Motion';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { useRouter } from '@/lib/router';
import { INTEREST_OPTIONS, type BafbInterest } from '@/lib/types';

export function ProfilePage() {
  const { profile, setProfileState, logout } = useAuth();
  const { navigate } = useRouter();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [institution, setInstitution] = useState(profile?.institution ?? '');
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [bafbInterest, setBafbInterest] = useState<BafbInterest | null>(null);
  const [loadingBafb, setLoadingBafb] = useState(true);

  useEffect(() => {
    setFullName(profile?.full_name ?? '');
    setInstitution(profile?.institution ?? '');
    setInterests(profile?.interests ?? []);
  }, [profile]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const record = await api.getBafbInterest();
        if (active) setBafbInterest(record);
      } catch {
        // Leave null silently on profile load if unavailable.
      } finally {
        if (active) setLoadingBafb(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggleInterest = (item: string) => {
    setSaved(false);
    setError(null);
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (interests.length === 0) {
      setError('Select at least one community interest.');
      return;
    }
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const updated = await api.updateProfile({
        full_name: fullName.trim(),
        institution: institution.trim(),
        interests,
        onboarding_completed: true,
      });
      setProfileState(updated);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-14 max-w-4xl">
      <div
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#2A2926] pb-7 animate-hero-rise"
        style={{ animationDelay: '30ms' }}
      >
        <div>
          <p className="font-mono text-xs text-[#6BC2C5]">Member Profile</p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F3EF]">
            Profile & Preferences
          </h1>
          <p className="mt-2 text-[15px] text-[#B9B7B0]">
            Keep your name, institution, and interests updated for 2027 events.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/', { replace: true });
          }}
          className="tactile-btn inline-flex min-h-[40px] items-center gap-2 self-start sm:self-auto text-sm text-[#B9B7B0] hover:text-[#F4F3EF] cursor-pointer whitespace-nowrap"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-7 animate-hero-rise"
        style={{ animationDelay: '100ms' }}
      >
        <div>
          <span className="block text-xs text-[#8A8881] mb-1">Account email</span>
          <p className="font-mono text-sm text-[#F4F3EF]">{profile?.email}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="profile-name" className="block text-sm font-medium text-[#F4F3EF] mb-1.5">
              Full name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              maxLength={120}
              value={fullName}
              onChange={(e) => {
                setSaved(false);
                setFullName(e.target.value);
              }}
              className="w-full min-h-[44px] rounded-lg border border-[#2A2926] bg-[#141412] px-3.5 py-2.5 text-sm text-[#F4F3EF] transition-colors focus:border-[#2C8B8E] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-institution"
              className="block text-sm font-medium text-[#F4F3EF] mb-1.5"
            >
              Institution or organization
            </label>
            <input
              id="profile-institution"
              type="text"
              required
              maxLength={160}
              value={institution}
              onChange={(e) => {
                setSaved(false);
                setInstitution(e.target.value);
              }}
              className="w-full min-h-[44px] rounded-lg border border-[#2A2926] bg-[#141412] px-3.5 py-2.5 text-sm text-[#F4F3EF] transition-colors focus:border-[#2C8B8E] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <span className="block text-sm font-medium text-[#F4F3EF] mb-2.5">
            Community interests
          </span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Community interests">
            {INTEREST_OPTIONS.map((option) => {
              const active = interests.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleInterest(option)}
                  className={`tactile-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium cursor-pointer ${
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

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="tactile-btn min-h-[44px] rounded-full bg-[#F4F3EF] px-5 py-2.5 text-sm font-medium text-[#0F0F0E] hover:bg-white disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save changes'}
          </button>
          {saved && (
            <span className="animate-confirm-pop text-sm text-[#86EFAC]" role="status">
              Profile updated.
            </span>
          )}
        </div>
      </form>

      <Reveal className="border-t border-[#2A2926] pt-12 space-y-6">
        {!loadingBafb && (
          <BafbInterestSection
            interest={bafbInterest}
            onUpdated={setBafbInterest}
            compact
          />
        )}
      </Reveal>
    </div>
  );
}
