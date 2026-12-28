import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CATEGORY_LABELS } from '../data/riddles';
import { formatDuration } from '../lib/validation';
import { fetchTopRuns } from '../services/leaderboardService';
import type {
  CategoryFilter,
  DailyCompletionRecord,
  GameRunRecord,
  PlayerProfile,
} from '../types/game';
import { AvatarMonogram } from './AvatarMonogram';

type LeaderboardTab = 'global' | 'daily' | 'runs';

interface LeaderboardViewProps {
  currentUid: string | null;
  dailyDateKey: string;
  globalPlayers: PlayerProfile[];
  globalLoading: boolean;
  globalError: string | null;
  dailyEntries: DailyCompletionRecord[];
  dailyLoading: boolean;
  dailyError: string | null;
  onStartClassic: () => void;
  onStartDaily: () => void;
}

const RUN_CATEGORIES: CategoryFilter[] = ['all', 'wordplay', 'logic', 'nature', 'lateral'];

export function LeaderboardView({
  currentUid,
  dailyDateKey,
  globalPlayers,
  globalLoading,
  globalError,
  dailyEntries,
  dailyLoading,
  dailyError,
  onStartClassic,
  onStartDaily,
}: LeaderboardViewProps) {
  const [tab, setTab] = useState<LeaderboardTab>('global');
  const [runCategory, setRunCategory] = useState<CategoryFilter>('all');
  const [runs, setRuns] = useState<GameRunRecord[]>([]);
  const [runsLoading, setRunsLoading] = useState(false);
  const [runsError, setRunsError] = useState<string | null>(null);

  useEffect(() => {
    if (tab !== 'runs') return;
    let active = true;
    setRunsLoading(true);
    setRunsError(null);
    fetchTopRuns(runCategory)
      .then((rows) => {
        if (active) setRuns(rows);
      })
      .catch((err) => {
        if (active) {
          setRunsError(
            err instanceof Error && err.message.includes('index')
              ? 'Category rankings are indexing. Try the All Decks view or check back shortly.'
              : 'Unable to load top runs right now.',
          );
        }
      })
      .finally(() => {
        if (active) setRunsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, runCategory]);

  const rankStyle = (index: number) => {
    if (index === 0) return 'text-[#B87D12] font-bold';
    if (index === 1) return 'text-[#52605A] font-bold';
    if (index === 2) return 'text-[#965C38] font-bold';
    return 'text-[#6A7670]';
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-[#D4B475]">Live Standings</p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
            Leaderboard
          </h1>
          <p className="mt-2 text-sm text-[#B8C6BF]">
            {tab === 'global'
              ? 'Top players ranked by highest single-run score across Classic and Category decks.'
              : tab === 'daily'
                ? `Official standings for UTC date ${dailyDateKey} (tie-broken by fastest time).`
                : 'Highest recorded individual game runs across the table.'}
          </p>
        </div>

        {/* Segmented Filter Control */}
        <div
          role="tablist"
          aria-label="Leaderboard view"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/25 border border-white/10 self-start sm:self-auto"
        >
          {(
            [
              { id: 'global', label: 'All-Time' },
              { id: 'daily', label: 'Daily' },
              { id: 'runs', label: 'Top Runs' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`h-9 px-4 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'bg-[#FAF8F3] text-[#18211D]'
                  : 'text-[#C7D2CC] hover:text-[#F4F1EA]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Row for Top Runs */}
      {tab === 'runs' && (
        <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filter runs by deck">
          {RUN_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setRunCategory(cat)}
              className={`h-9 px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                runCategory === cat
                  ? 'bg-[#E0A12C]/20 border-[#E0A12C] text-[#F4D189]'
                  : 'bg-white/5 border-white/10 text-[#C7D2CC] hover:text-[#F4F1EA] hover:border-white/25'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      )}

      {/* Ivory Leaderboard Sheet */}
      <section className="mt-7 card-paper rounded-2xl overflow-hidden animate-card-enter">
        {/* ALL-TIME TAB */}
        {tab === 'global' && (
          <>
            {globalLoading ? (
              <div className="p-10 text-center text-sm text-[#5A6760]">
                Loading live standings...
              </div>
            ) : globalError ? (
              <div className="p-10 text-center text-sm text-[#B1352F]">{globalError}</div>
            ) : globalPlayers.length === 0 ? (
              <div className="p-12 text-center">
                <h2 className="font-display text-2xl font-semibold text-[#18211D]">
                  Claim the first spot
                </h2>
                <p className="mt-2 text-sm text-[#4C5852] max-w-md mx-auto">
                  No scores have been posted yet. Finish a Classic run while signed in to open the All-Time leaderboard.
                </p>
                <button
                  type="button"
                  onClick={onStartClassic}
                  className="mt-6 h-11 px-5 rounded-xl bg-[#E0A12C] hover:bg-[#ECA936] text-[#121D19] font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Start Classic</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#18211D]/12 text-xs font-medium text-[#5A6760]">
                      <th className="py-3.5 pl-6 pr-3 w-16">Rank</th>
                      <th className="py-3.5 px-3">Player</th>
                      <th className="py-3.5 px-3 text-right">Best Score</th>
                      <th className="py-3.5 px-3 text-right hidden sm:table-cell">Solved</th>
                      <th className="py-3.5 pl-3 pr-6 text-right hidden md:table-cell">Best Streak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#18211D]/10 text-sm">
                    {globalPlayers.map((player, idx) => {
                      const isMe = currentUid === player.uid;
                      return (
                        <tr
                          key={player.uid}
                          className={isMe ? 'bg-[#E0A12C]/12' : 'hover:bg-[#18211D]/[0.025]'}
                        >
                          <td className={`py-4 pl-6 pr-3 font-mono-nums ${rankStyle(idx)}`}>
                            {idx + 1}
                          </td>
                          <td className="py-4 px-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <AvatarMonogram name={player.displayName} color={player.avatarColor} size="sm" />
                              <span className="font-medium text-[#18211D] truncate">
                                {player.displayName}
                              </span>
                              {isMe && (
                                <span className="text-xs font-semibold text-[#9A650B] shrink-0">
                                  You
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-3 text-right font-mono-nums font-semibold text-[#18211D]">
                            {player.bestScore.toLocaleString()}
                          </td>
                          <td className="py-4 px-3 text-right font-mono-nums text-[#4C5852] hidden sm:table-cell">
                            {player.totalSolved.toLocaleString()}
                          </td>
                          <td className="py-4 pl-3 pr-6 text-right font-mono-nums text-[#4C5852] hidden md:table-cell">
                            {player.bestStreak}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* DAILY TAB */}
        {tab === 'daily' && (
          <>
            {dailyLoading ? (
              <div className="p-10 text-center text-sm text-[#5A6760]">
                Loading today&apos;s Daily standings...
              </div>
            ) : dailyError ? (
              <div className="p-10 text-center text-sm text-[#B1352F]">{dailyError}</div>
            ) : dailyEntries.length === 0 ? (
              <div className="p-12 text-center">
                <h2 className="font-display text-2xl font-semibold text-[#18211D]">
                  No Daily scores yet for {dailyDateKey}
                </h2>
                <p className="mt-2 text-sm text-[#4C5852] max-w-md mx-auto">
                  Every player faces the exact same five riddles today. Be the first to post an official time.
                </p>
                <button
                  type="button"
                  onClick={onStartDaily}
                  className="mt-6 h-11 px-5 rounded-xl bg-[#E0A12C] hover:bg-[#ECA936] text-[#121D19] font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Start Daily</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#18211D]/12 text-xs font-medium text-[#5A6760]">
                      <th className="py-3.5 pl-6 pr-3 w-16">Rank</th>
                      <th className="py-3.5 px-3">Player</th>
                      <th className="py-3.5 px-3 text-right">Score</th>
                      <th className="py-3.5 px-3 text-right hidden sm:table-cell">Solved</th>
                      <th className="py-3.5 pl-3 pr-6 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#18211D]/10 text-sm">
                    {dailyEntries.map((entry, idx) => {
                      const isMe = currentUid === entry.uid;
                      return (
                        <tr
                          key={`${entry.dateKey}-${entry.uid}`}
                          className={isMe ? 'bg-[#E0A12C]/12' : 'hover:bg-[#18211D]/[0.025]'}
                        >
                          <td className={`py-4 pl-6 pr-3 font-mono-nums ${rankStyle(idx)}`}>
                            {idx + 1}
                          </td>
                          <td className="py-4 px-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <AvatarMonogram name={entry.displayName} color={entry.avatarColor} size="sm" />
                              <span className="font-medium text-[#18211D] truncate">
                                {entry.displayName}
                              </span>
                              {isMe && (
                                <span className="text-xs font-semibold text-[#9A650B] shrink-0">
                                  You
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-3 text-right font-mono-nums font-semibold text-[#18211D]">
                            {entry.score.toLocaleString()}
                          </td>
                          <td className="py-4 px-3 text-right font-mono-nums text-[#4C5852] hidden sm:table-cell">
                            {entry.solvedCount}/{entry.totalRiddles}
                          </td>
                          <td className="py-4 pl-3 pr-6 text-right font-mono-nums text-[#4C5852]">
                            {formatDuration(entry.timeMs)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* TOP RUNS TAB */}
        {tab === 'runs' && (
          <>
            {runsLoading ? (
              <div className="p-10 text-center text-sm text-[#5A6760]">Loading top runs...</div>
            ) : runsError ? (
              <div className="p-10 text-center text-sm text-[#B1352F]">{runsError}</div>
            ) : runs.length === 0 ? (
              <div className="p-12 text-center">
                <h2 className="font-display text-2xl font-semibold text-[#18211D]">
                  No runs recorded in this deck yet
                </h2>
                <p className="mt-2 text-sm text-[#4C5852]">
                  Play a round to set the benchmark score.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#18211D]/12 text-xs font-medium text-[#5A6760]">
                      <th className="py-3.5 pl-6 pr-3 w-16">Rank</th>
                      <th className="py-3.5 px-3">Player</th>
                      <th className="py-3.5 px-3 hidden sm:table-cell">Mode</th>
                      <th className="py-3.5 px-3 text-right">Score</th>
                      <th className="py-3.5 px-3 text-right hidden md:table-cell">Solved</th>
                      <th className="py-3.5 pl-3 pr-6 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#18211D]/10 text-sm">
                    {runs.map((run, idx) => {
                      const isMe = currentUid === run.uid;
                      return (
                        <tr
                          key={run.id}
                          className={isMe ? 'bg-[#E0A12C]/12' : 'hover:bg-[#18211D]/[0.025]'}
                        >
                          <td className={`py-4 pl-6 pr-3 font-mono-nums ${rankStyle(idx)}`}>
                            {idx + 1}
                          </td>
                          <td className="py-4 px-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <AvatarMonogram name={run.displayName} color={run.avatarColor} size="sm" />
                              <span className="font-medium text-[#18211D] truncate">
                                {run.displayName}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-3 text-[#4C5852] hidden sm:table-cell">
                            {run.mode === 'daily'
                              ? 'Daily'
                              : run.mode === 'sprint'
                                ? CATEGORY_LABELS[run.category]
                                : 'Classic'}
                          </td>
                          <td className="py-4 px-3 text-right font-mono-nums font-semibold text-[#18211D]">
                            {run.score.toLocaleString()}
                          </td>
                          <td className="py-4 px-3 text-right font-mono-nums text-[#4C5852] hidden md:table-cell">
                            {run.solvedCount}/{run.totalRiddles}
                          </td>
                          <td className="py-4 pl-3 pr-6 text-right font-mono-nums text-[#4C5852]">
                            {formatDuration(run.timeMs)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
