import { useState, type FormEvent } from 'react';
import { LogOut, X } from 'lucide-react';
import { AVATAR_COLOR_STYLES, AVATAR_COLORS, validateDisplayName } from '../lib/validation';
import type { AvatarColor, PlayerProfile } from '../types/game';
import { AvatarMonogram } from './AvatarMonogram';

interface ProfileModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onSave: (displayName: string, avatarColor: AvatarColor) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function ProfileModal({ profile, onClose, onSave, onSignOut }: ProfileModalProps) {
  const [name, setName] = useState(profile.displayName);
  const [color, setColor] = useState<AvatarColor>(profile.avatarColor);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateDisplayName(name);
    if (!check.valid) {
      setError(check.message || 'Please enter a valid display name.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave(check.value, color);
      onClose();
    } catch {
      setError('Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md card-paper rounded-2xl p-6 sm:p-8 animate-card-enter">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <AvatarMonogram name={name || profile.displayName} color={color} size="lg" />
            <div>
              <h2 id="profile-modal-title" className="font-display text-2xl font-semibold text-[#18211D]">
                Player Profile
              </h2>
              <p className="text-xs text-[#5A6760]">
                Public name shown on leaderboards
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile modal"
            className="w-9 h-9 rounded-lg hover:bg-[#18211D]/8 text-[#4C5852] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Lifetime Stats Strip */}
        <div className="mt-6 py-4 border-y border-[#18211D]/12 grid grid-cols-3 gap-4 text-center tabular-nums">
          <div>
            <p className="text-[11px] text-[#5A6760]">Best Score</p>
            <p className="mt-0.5 font-mono-nums text-base font-semibold text-[#18211D]">
              {profile.bestScore.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#5A6760]">Solved</p>
            <p className="mt-0.5 font-mono-nums text-base font-semibold text-[#18211D]">
              {profile.totalSolved.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#5A6760]">Games</p>
            <p className="mt-0.5 font-mono-nums text-base font-semibold text-[#18211D]">
              {profile.gamesPlayed.toLocaleString()}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="display-name-input" className="block text-xs font-medium text-[#3F4B45]">
              Display Name
            </label>
            <input
              id="display-name-input"
              type="text"
              maxLength={32}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              className="mt-1.5 w-full h-11 px-3.5 rounded-lg bg-white border border-[#18211D]/20 text-[#18211D] text-sm focus:border-[#A87314] focus:outline-none focus:ring-2 focus:ring-[#E0A12C]/40"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#3F4B45]">Emblem Color</span>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              {AVATAR_COLORS.map((key) => {
                const style = AVATAR_COLOR_STYLES[key];
                const selected = color === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setColor(key)}
                    aria-label={style.label}
                    aria-pressed={selected}
                    className={`w-9 h-9 rounded-full ${style.bg} transition-transform cursor-pointer ${
                      selected
                        ? 'ring-2 ring-offset-2 ring-offset-[#FAF8F3] ring-[#18211D] scale-105'
                        : 'hover:scale-105 opacity-85'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {error && <p className="text-xs font-medium text-[#B1352F]">{error}</p>}

          <div className="pt-2 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="h-10 px-3.5 rounded-lg text-[#5A6760] hover:text-[#B1352F] hover:bg-[#B1352F]/8 text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 rounded-lg bg-[#18211D] hover:bg-[#24322C] disabled:opacity-60 text-[#FAF8F3] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
