import { useState } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import { CATEGORY_LABELS, RIDDLE_BANK } from '../data/riddles';
import type { CategoryFilter, DailyCompletionRecord, GameMode, PlayerProfile } from '../types/game';

interface TitleScreenProps {
  selectedMode: GameMode;
  selectedCategory: CategoryFilter;
  dailyDateKey: string;
  dailyCompleted: DailyCompletionRecord | null;
  profile: PlayerProfile | null;
  topPlayersCount: number;
  globalTopScore: number;
  onSelectMode: (mode: GameMode) => void;
  onSelectCategory: (cat: CategoryFilter) => void;
  onStartGame: () => void;
  onViewLeaderboard: () => void;
}

const MODE_OPTIONS: { id: GameMode; label: string; detail: string }[] = [
  {
    id: 'classic',
    label: 'Classic',
    detail: '10 progressive riddles · 3 lives · Streak & speed bonuses',
  },
  {
    id: 'daily',
    label: 'Daily',
    detail: '5 shared riddles for everyone today · 1 official score',
  },
  {
    id: 'sprint',
    label: 'Category',
    detail: '8 riddles from your chosen deck · Easy to Master',
  },
];

const SPRINT_CATEGORIES: CategoryFilter[] = ['all', 'wordplay', 'logic', 'nature', 'lateral'];

export function TitleScreen({
  selectedMode,
  selectedCategory,
  dailyDateKey,
  dailyCompleted,
  profile,
  topPlayersCount,
  globalTopScore,
  onSelectMode,
  onSelectCategory,
  onStartGame,
  onViewLeaderboard,
}: TitleScreenProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  const activeModeMeta = MODE_OPTIONS.find((m) => m.id === selectedMode) ?? MODE_OPTIONS[0];
  const ctaLabel =
    selectedMode === 'daily'
      ? dailyCompleted
        ? 'Play Daily Again'
        : 'Start Daily'
      : selectedMode === 'sprint'
        ? 'Start Deck'
        : 'Start Game';

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-16">
      {/* 2-Column Editorial Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        {/* Left: Copy + Mode Setup + Primary CTA */}
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-xs font-medium tracking-wide text-[#D4B475]">
            <span>{RIDDLE_BANK.length} Handcrafted Riddles</span>
            <span aria-hidden="true" className="mx-2 text-white/30">·</span>
            <span>Daily Seed {dailyDateKey}</span>
          </p>

          <h1
            className="mt-4 font-display text-[#F4F1EA] font-semibold tracking-tight leading-[1.08]"
            style={{ fontSize: 'clamp(2.35rem, 4.4vw, 3.85rem)', textWrap: 'balance' }}
          >
            Outwit classic riddles and claim the table.
          </h1>

          <p className="mt-5 text-base sm:text-[17px] leading-relaxed text-[#C9D3CE] max-w-xl">
            Solve progressive wordplay, logic, and lateral puzzles with smart typo tolerance and three hint tiers. Sign in anytime to post your scores to the live global leaderboard.
          </p>

          {/* Interactive Mode Selector */}
          <div className="mt-8">
            <div
              role="group"
              aria-label="Choose game mode"
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-black/25 border border-white/10"
            >
              {MODE_OPTIONS.map((opt) => {
                const active = selectedMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectMode(opt.id)}
                    className={`h-10 px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FAF8F3] text-[#18211D] shadow-sm'
                        : 'text-[#C9D3CE] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <p className="mt-3 text-sm text-[#B7C4BE]">{activeModeMeta.detail}</p>

            {selectedMode === 'sprint' && (
              <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Choose riddle deck">
                {SPRINT_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => onSelectCategory(cat)}
                      className={`h-9 px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                        active
                          ? 'bg-[#E0A12C]/20 border-[#E0A12C] text-[#F4D189]'
                          : 'bg-white/5 border-white/10 text-[#C9D3CE] hover:text-[#F4F1EA] hover:border-white/25'
                      }`}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  );
                })}
              </div>
            )}

            {selectedMode === 'daily' && dailyCompleted && (
              <p className="mt-3 text-xs text-[#D4B475] font-medium tabular-nums">
                Today&apos;s official score recorded: {dailyCompleted.score.toLocaleString()} pts ({dailyCompleted.solvedCount}/{dailyCompleted.totalRiddles} solved). Replays count as practice runs.
              </p>
            )}
          </div>

          {/* Primary Action + Quiet Secondary Link */}
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={onStartGame}
              className="h-12 px-7 rounded-xl bg-[#E0A12C] hover:bg-[#ECA936] text-[#121D19] font-semibold text-sm inline-flex items-center gap-2.5 transition-all duration-150 active:scale-[0.99] whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-black/25"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onViewLeaderboard}
              className="text-sm font-medium text-[#D8DFDC] hover:text-[#E0A12C] underline underline-offset-4 decoration-white/25 hover:decoration-[#E0A12C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Live Leaderboard
            </button>
          </div>
        </div>

        {/* Right: Heirloom Tabletop Emblem Visual */}
        <div className="lg:col-span-5 flex">
          <div className="w-full rounded-2xl overflow-hidden border border-[#E0A12C]/25 bg-[#071611] shadow-2xl shadow-black/45 flex items-center justify-center aspect-square lg:aspect-auto lg:min-h-[420px]">
            {!heroImgError ? (
              <img
                src="/src/assets/images/riddle_emblem_hero_1798328497255.jpg"
                alt="Brass skeleton key intersecting an engraved celestial compass on emerald velvet"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[360px] flex flex-col items-center justify-center p-10 bg-gradient-to-br from-[#0F2C23] to-[#06140F] text-center">
                <Compass className="w-16 h-16 text-[#E0A12C]" aria-hidden="true" />
                <span className="mt-4 font-display text-2xl text-[#F4F1EA]">Vanguard Map</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full-Width 4-Column Unboxed Stats Strip */}
      <section
        aria-label="Summary metrics"
        className="mt-14 pt-8 border-t border-white/12 grid grid-cols-2 md:grid-cols-4 gap-8"
      >
        <div>
          <p className="text-xs text-[#9FB0A9]">
            {profile ? 'Your Best Score' : 'Leaderboard High'}
          </p>
          <p className="mt-1.5 font-mono-nums text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
            {(profile ? profile.bestScore : globalTopScore).toLocaleString()}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#9FB0A9]">
            {profile ? 'Riddles Solved' : 'Ranked Players'}
          </p>
          <p className="mt-1.5 font-mono-nums text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
            {(profile ? profile.totalSolved : topPlayersCount).toLocaleString()}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#9FB0A9]">
            {profile ? 'Longest Streak' : 'Daily Riddles'}
          </p>
          <p className="mt-1.5 font-mono-nums text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
            {profile ? profile.bestStreak.toLocaleString() : '5'}
          </p>
        </div>

        <div>
          <p className="text-xs text-[#9FB0A9]">Today&apos;s Daily</p>
          <p className="mt-1.5 font-mono-nums text-2xl sm:text-3xl font-semibold text-[#E0A12C]">
            {dailyCompleted ? `${dailyCompleted.solvedCount}/5` : 'Open'}
          </p>
        </div>
      </section>
    </main>
  );
}
