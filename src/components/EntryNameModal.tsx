import { useState, type FormEvent } from 'react';
import { LogIn, User } from 'lucide-react';
import { MARKER_COLOR_MAP, type ExplorerProfile, type MapItemColor } from '../types/map';

interface EntryNameModalProps {
  open: boolean;
  initialProfile: ExplorerProfile;
  isSignedIn: boolean;
  onSignIn: () => void;
  onEnter: (profile: ExplorerProfile) => void;
}

const COLORS: MapItemColor[] = ['amber', 'emerald', 'crimson', 'cobalt', 'violet'];

export function EntryNameModal({
  open,
  initialProfile,
  isSignedIn,
  onSignIn,
  onEnter,
}: EntryNameModalProps) {
  const [name, setName] = useState(initialProfile.displayName);
  const [color, setColor] = useState<MapItemColor>(initialProfile.color);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = name.trim().replace(/\s+/g, ' ');
    if (cleaned.length < 2 || cleaned.length > 24) {
      setError('Enter a display name between 2 and 24 characters.');
      return;
    }
    setError(null);
    onEnter({ displayName: cleaned, color, appearance: initialProfile.appearance });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D212A]/45 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#18211D]/15 bg-[#FAF8F3] p-6 text-[#18211D] shadow-[0_28px_70px_-18px_rgba(8,22,28,0.55)]">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#18211D]">
          Vanguard Map
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#4C5852]">
          Choose a display name and outfit color to explore the 2055 town. Customize hair, hat, cape, and vision gem anytime inside.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="explorer-name" className="mb-1.5 block text-xs font-medium text-[#3D4742]">
              Display name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7670]" />
              <input
                id="explorer-name"
                type="text"
                autoFocus
                maxLength={24}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. VanguardFox"
                className="w-full rounded-lg border border-[#18211D]/20 bg-white py-2.5 pl-9 pr-3 text-sm text-[#18211D] placeholder:text-[#848E89] focus:border-[#B86B1A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium text-[#3D4742]">Outfit color</span>
            <div className="flex items-center gap-2.5">
              {COLORS.map((opt) => {
                const info = MARKER_COLOR_MAP[opt];
                const selected = color === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setColor(opt)}
                    aria-label={info.label}
                    title={info.label}
                    className={`h-9 w-9 rounded-lg transition-transform ${
                      selected
                        ? 'scale-105 ring-2 ring-[#18211D] ring-offset-2 ring-offset-[#FAF8F3]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: info.hex }}
                  />
                );
              })}
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-[#FDEBEB] px-3 py-2 text-xs text-[#942828]">{error}</p>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-[#B86B1A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9E5912]"
          >
            Enter Vanguard Map
          </button>
        </form>

        {!isSignedIn && (
          <div className="mt-4 flex items-center justify-between border-t border-[#18211D]/10 pt-4 text-xs text-[#4C5852]">
            <span>Want to claim items &amp; appear online?</span>
            <button
              type="button"
              onClick={onSignIn}
              className="flex items-center gap-1.5 font-semibold text-[#18211D] hover:text-[#B86B1A]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign in</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
