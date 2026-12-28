import { useState } from 'react';
import { Award, Check, RotateCcw, Trophy, X } from 'lucide-react';
import { CATEGORY_LABELS } from '../data/riddles';
import { formatDuration } from '../lib/validation';
import type { CompletedRunSummary } from '../types/game';

interface RunSummaryProps {
  summary: CompletedRunSummary;
  isSignedIn: boolean;
  saveStatus: 'idle' | 'saving' | 'saved' | 'already-daily' | 'error';
  saveError: string | null;
  onSignInAndPost: () => void;
  onPlayAgain: () => void;
  onViewLeaderboard: () => void;
}

export function RunSummary({
  summary,
  isSignedIn,
  saveStatus,
  saveError,
  onSignInAndPost,
  onPlayAgain,
  onViewLeaderboard,
}: RunSummaryProps) {
  const [imgError, setImgError] = useState(false);

  const accuracy =
    summary.totalRiddles > 0
      ? Math.round((summary.solvedCount / summary.totalRiddles) * 100)
      : 0;

  const modeHeading =
    summary.mode === 'daily'
      ? `Daily Challenge · ${summary.dateKey}`
      : summary.mode === 'sprint'
        ? `Category Deck · ${CATEGORY_LABELS[summary.category]}`
        : 'Classic Run Complete';

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
      <div className="card-paper rounded-2xl p-6 sm:p-10 animate-card-enter">
        {/* Top Result Split */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-8 border-b border-[#18211D]/12">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#0E2720] shrink-0 flex items-center justify-center">
              {!imgError ? (
                <img
                  src="/src/assets/images/trophy_crest_1798328499460.jpg"
                  alt="Antique brass puzzle medallion with hourglass"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Award className="w-9 h-9 text-[#E0A12C]" aria-hidden="true" />
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-[#5A6760]">{modeHeading}</p>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#18211D] tabular-nums">
                {summary.score.toLocaleString()} pts
              </h1>
              <p className="mt-1 text-sm text-[#4C5852]">
                {summary.solvedCount} of {summary.totalRiddles} solved ({accuracy}%)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="h-11 px-5 rounded-xl bg-[#E0A12C] hover:bg-[#ECA936] text-[#121D19] font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Play Again</span>
            </button>
            <button
              type="button"
              onClick={onViewLeaderboard}
              className="h-11 px-5 rounded-xl bg-[#18211D] hover:bg-[#24322C] text-[#FAF8F3] font-medium text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trophy className="w-4 h-4" aria-hidden="true" />
              <span>Leaderboard</span>
            </button>
          </div>
        </div>

        {/* 4-Column Run Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-7 border-b border-[#18211D]/12">
          <div>
            <p className="text-xs text-[#5A6760]">Best Streak</p>
            <p className="mt-1 font-mono-nums text-2xl font-semibold text-[#18211D]">
              {summary.bestStreak}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6760]">Total Time</p>
            <p className="mt-1 font-mono-nums text-2xl font-semibold text-[#18211D]">
              {formatDuration(summary.timeMs)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6760]">Hints Used</p>
            <p className="mt-1 font-mono-nums text-2xl font-semibold text-[#18211D]">
              {summary.hintsUsed}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6760]">Online Status</p>
            <p className="mt-1 text-sm font-semibold text-[#18211D]">
              {!isSignedIn
                ? 'Not posted'
                : saveStatus === 'saving'
                  ? 'Saving score...'
                  : saveStatus === 'saved'
                    ? 'Posted online'
                    : saveStatus === 'already-daily'
                      ? 'Practice run'
                      : saveStatus === 'error'
                        ? 'Save failed'
                        : 'Pending'}
            </p>
          </div>
        </div>

        {/* Sign-In CTA if Guest Completed a Run */}
        {!isSignedIn && (
          <div className="py-5 border-b border-[#18211D]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-[#3F4B45]">
              Sign in with Google to save this run and claim your rank on the live global leaderboard.
            </p>
            <button
              type="button"
              onClick={onSignInAndPost}
              className="h-10 px-4 rounded-lg bg-[#0F7B55] hover:bg-[#0D6A49] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In to Post Score
            </button>
          </div>
        )}

        {saveStatus === 'already-daily' && (
          <p className="py-4 text-sm text-[#5A6760] border-b border-[#18211D]/12">
            Your official Daily Challenge score for today is already locked on the Daily board. This replay still added to your run history and lifetime solved count.
          </p>
        )}

        {saveStatus === 'error' && saveError && (
          <p className="py-4 text-sm text-[#B1352F] border-b border-[#18211D]/12">
            {saveError}
          </p>
        )}

        {/* Per-Riddle Review List */}
        <div className="mt-7">
          <h2 className="text-sm font-semibold text-[#18211D]">Round Breakdown</h2>
          <div className="mt-3 divide-y divide-[#18211D]/10">
            {summary.rounds.map((round, index) => (
              <div
                key={`${round.riddle.id}-${index}`}
                className="py-3.5 flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#5A6760]">
                    <span>{index + 1}. {CATEGORY_LABELS[round.riddle.category]}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="font-medium text-[#18211D]">{round.riddle.answer}</span>
                  </p>
                  <p className="mt-1 text-sm text-[#3F4B45] line-clamp-2">
                    {round.riddle.prompt}
                  </p>
                </div>

                <div className="shrink-0 text-right tabular-nums">
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      round.solved ? 'text-[#0F7B55]' : 'text-[#B1352F]'
                    }`}
                  >
                    {round.solved ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>+{round.pointsEarned}</span>
                      </>
                    ) : (
                      <>
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>0</span>
                      </>
                    )}
                  </span>
                  <p className="mt-0.5 text-[11px] text-[#6B7670] font-mono-nums">
                    {formatDuration(round.elapsedMs)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
