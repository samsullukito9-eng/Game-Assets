import type { User } from 'firebase/auth';
import { getInitials, AVATAR_COLOR_STYLES } from '../lib/validation';
import type { GameScreen, PlayerProfile } from '../types/game';

interface HeaderProps {
  screen: GameScreen;
  user: User | null;
  profile: PlayerProfile | null;
  authLoading: boolean;
  onNavigate: (screen: GameScreen) => void;
  onStartDaily: () => void;
  onSignIn: () => void;
  onOpenProfile: () => void;
}

export function Header({
  screen,
  user,
  profile,
  authLoading,
  onNavigate,
  onStartDaily,
  onSignIn,
  onOpenProfile,
}: HeaderProps) {
  const avatarStyle = profile ? AVATAR_COLOR_STYLES[profile.avatarColor] : AVATAR_COLOR_STYLES.amber;
  const displayName = profile?.displayName || user?.displayName || 'Player';

  return (
    <header className="relative z-20 w-full border-b border-white/10 bg-[#091B15]/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('TITLE_MENU')}
          className="font-display text-xl font-semibold tracking-tight text-[#F4F1EA] hover:text-[#E0A12C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Vanguard Map
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary"
          className="flex items-center gap-5 sm:gap-8 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onNavigate('TITLE_MENU')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              screen === 'TITLE_MENU' || screen === 'PLAYING' || screen === 'GAME_OVER'
                ? 'border-[#E0A12C] text-[#F4F1EA]'
                : 'border-transparent text-[#C7CFCB] hover:text-[#F4F1EA]'
            }`}
          >
            Play
          </button>
          <button
            type="button"
            onClick={onStartDaily}
            className="py-1 border-b-2 border-transparent text-[#C7CFCB] hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Daily
          </button>
          <button
            type="button"
            onClick={() => onNavigate('LEADERBOARD')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              screen === 'LEADERBOARD'
                ? 'border-[#E0A12C] text-[#F4F1EA]'
                : 'border-transparent text-[#C7CFCB] hover:text-[#F4F1EA]'
            }`}
          >
            Leaderboard
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onOpenProfile}
              className="h-10 px-3 rounded-lg bg-white/8 hover:bg-white/14 text-[#F4F1EA] text-sm font-medium inline-flex items-center gap-2.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[160px]"
            >
              <span
                className={`w-6 h-6 rounded-full ${avatarStyle.bg} ${avatarStyle.text} text-[10px] font-mono font-semibold inline-flex items-center justify-center shrink-0`}
              >
                {getInitials(displayName)}
              </span>
              <span className="truncate hidden sm:inline">{displayName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authLoading}
              className="h-10 px-4 rounded-lg bg-[#E0A12C] hover:bg-[#ECA936] disabled:opacity-60 text-[#121D19] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {authLoading ? 'Loading' : 'Sign In'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
