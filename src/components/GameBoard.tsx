import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  Lightbulb,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  buildMaskedPattern,
  calculateRiddlePoints,
  CATEGORY_LABELS,
  checkAnswer,
  DIFFICULTY_LABELS,
  DIFFICULTY_POINTS,
} from '../data/riddles';
import { sound } from '../lib/sound';
import { formatDuration } from '../lib/validation';
import type { GameMode, Riddle, RoundResult } from '../types/game';

interface GameBoardProps {
  mode: GameMode;
  riddles: Riddle[];
  currentIndex: number;
  score: number;
  streak: number;
  lives: number | null; // null in Daily / Category Sprint
  elapsedRunMs: number;
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
  onRoundComplete: (result: RoundResult, livesRemaining: number | null) => void;
  onAdvance: () => void;
}

type FeedbackState =
  | { kind: 'idle' }
  | { kind: 'close'; message: string }
  | { kind: 'wrong'; message: string };

export function GameBoard({
  mode,
  riddles,
  currentIndex,
  score,
  streak,
  lives,
  elapsedRunMs,
  muted,
  onToggleMute,
  onExit,
  onRoundComplete,
  onAdvance,
}: GameBoardProps) {
  const riddle = riddles[currentIndex];
  const [guess, setGuess] = useState('');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [wrongGuesses, setWrongGuesses] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackState>({ kind: 'idle' });
  const [resolved, setResolved] = useState<RoundResult | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const roundStartRef = useRef<number>(Date.now());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setGuess('');
    setHintsUsed(0);
    setWrongGuesses(0);
    setFeedback({ kind: 'idle' });
    setResolved(null);
    roundStartRef.current = Date.now();
    // Focus input after card transition settles
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(id);
  }, [riddle?.id, currentIndex]);

  useEffect(() => {
    if (!resolved) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        sound.playTick();
        onAdvance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resolved, onAdvance]);

  const maskedPattern = useMemo(
    () => (riddle ? buildMaskedPattern(riddle.answer, hintsUsed) : []),
    [riddle, hintsUsed],
  );

  if (!riddle) return null;

  const basePts = DIFFICULTY_POINTS[riddle.difficulty];
  const hintLabel =
    hintsUsed === 0
      ? 'Hint: Clue (-25%)'
      : hintsUsed === 1
        ? 'Hint: First Letters (-50%)'
        : hintsUsed === 2
          ? 'Hint: More Letters (-70%)'
          : 'All hints revealed';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (resolved) {
      sound.playTick();
      onAdvance();
      return;
    }

    const trimmed = guess.trim();
    if (!trimmed) {
      setFeedback({ kind: 'wrong', message: 'Enter a guess before submitting.' });
      return;
    }

    const verdict = checkAnswer(trimmed, riddle);
    if (verdict === 'correct') {
      const elapsedMs = Date.now() - roundStartRef.current;
      const pointsEarned = calculateRiddlePoints({
        difficulty: riddle.difficulty,
        hintsUsed,
        streakBefore: streak,
        elapsedMs,
        wrongGuesses,
      });
      const result: RoundResult = {
        riddle,
        solved: true,
        pointsEarned,
        hintsUsed,
        guessesUsed: wrongGuesses + 1,
        elapsedMs,
        submittedAnswer: trimmed,
      };
      sound.playCorrect(streak + 1);
      setResolved(result);
      setFeedback({ kind: 'idle' });
      onRoundComplete(result, lives);
    } else if (verdict === 'close') {
      sound.playHint();
      setShakeKey((k) => k + 1);
      setFeedback({
        kind: 'close',
        message: 'Very close — check your spelling or phrasing.',
      });
    } else {
      sound.playWrong();
      setWrongGuesses((w) => w + 1);
      setShakeKey((k) => k + 1);
      setFeedback({
        kind: 'wrong',
        message: 'Not quite. Try another angle or reveal a hint.',
      });
    }
  };

  const handleRevealHint = () => {
    if (resolved || hintsUsed >= 3) return;
    sound.playHint();
    setHintsUsed((h) => Math.min(3, h + 1));
    inputRef.current?.focus();
  };

  const handleSkip = () => {
    if (resolved) return;
    sound.playWrong();
    const elapsedMs = Date.now() - roundStartRef.current;
    const nextLives = lives !== null ? Math.max(0, lives - 1) : null;
    const result: RoundResult = {
      riddle,
      solved: false,
      pointsEarned: 0,
      hintsUsed,
      guessesUsed: wrongGuesses,
      elapsedMs,
      submittedAnswer: '',
    };
    setResolved(result);
    setFeedback({ kind: 'idle' });
    onRoundComplete(result, nextLives);
  };

  const isLastRiddle = currentIndex + 1 >= riddles.length || (lives !== null && resolved && !resolved.solved && lives <= 0);
  const progressPct = ((currentIndex + (resolved ? 1 : 0)) / riddles.length) * 100;

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-16">
      {/* Unobtrusive Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onExit}
            className="h-9 px-3 rounded-lg text-[#C7D1CC] hover:text-[#F4F1EA] hover:bg-white/8 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Leave</span>
          </button>

          <span className="text-xs sm:text-sm text-[#C7D1CC] tabular-nums whitespace-nowrap">
            {mode === 'daily' ? 'Daily' : mode === 'sprint' ? 'Category' : 'Classic'}
            <span aria-hidden="true" className="mx-2 text-white/30">·</span>
            Riddle {currentIndex + 1} of {riddles.length}
          </span>
        </div>

        <div className="flex items-center gap-4 sm:gap-5 tabular-nums">
          <div className="text-right">
            <span className="text-xs text-[#9FB0A9] mr-1.5">Score</span>
            <span className="font-mono-nums font-semibold text-[#F4F1EA]">
              {score.toLocaleString()}
            </span>
          </div>

          {streak >= 2 && (
            <div className="text-xs font-medium text-[#E0A12C] whitespace-nowrap">
              {streak} Streak
            </div>
          )}

          {lives !== null && (
            <div className="inline-flex items-center gap-1.5" aria-label={`${lives} lives remaining`}>
              {Array.from({ length: 3 }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`w-4 h-4 transition-colors ${
                    idx < lives
                      ? 'fill-[#C84B44] text-[#C84B44]'
                      : 'text-white/25'
                  }`}
                  aria-hidden="true"
                />
              ))}
              <span className="text-xs text-[#C7D1CC] font-mono-nums">{lives}</span>
            </div>
          )}

          <span className="font-mono-nums text-xs text-[#B4C2BC] hidden sm:inline">
            {formatDuration(elapsedRunMs)}
          </span>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="w-9 h-9 rounded-lg hover:bg-white/10 text-[#C7D1CC] hover:text-[#F4F1EA] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Hairline Progress Track */}
      <div className="mt-3 h-1 w-full bg-white/10 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#E0A12C] transition-transform duration-300 ease-out origin-left"
          style={{ transform: `scaleX(${Math.max(0.02, Math.min(1, progressPct / 100))})` }}
        />
      </div>

      {/* Centerpiece Ivory Riddle Card */}
      <section
        key={riddle.id}
        className="mt-7 card-paper rounded-2xl p-6 sm:p-10 animate-card-enter"
      >
        {/* Quiet Unboxed 1-Line Kicker */}
        <p className="text-xs font-medium text-[#5A6760] tracking-wide">
          <span>{CATEGORY_LABELS[riddle.category]}</span>
          <span aria-hidden="true" className="mx-2 text-[#18211D]/25">·</span>
          <span>{DIFFICULTY_LABELS[riddle.difficulty]}</span>
          <span aria-hidden="true" className="mx-2 text-[#18211D]/25">·</span>
          <span className="font-mono-nums">{basePts} pts base</span>
        </p>

        {/* Riddle Prompt */}
        <h2
          className="mt-5 font-display text-[#18211D] font-medium leading-[1.35] tracking-[-0.01em]"
          style={{ fontSize: 'clamp(1.375rem, 2.6vw, 1.95rem)', textWrap: 'balance' }}
        >
          {riddle.prompt}
        </h2>

        {/* Hints Section (clean hairline divider, zero nested cards) */}
        {hintsUsed >= 1 && !resolved && (
          <div className="mt-6 pt-5 border-t border-[#18211D]/12 animate-pop-in space-y-4">
            <p className="text-sm text-[#3F4B45] leading-relaxed">
              <span className="font-semibold text-[#18211D]">Clue: </span>
              {riddle.hint}
            </p>

            {hintsUsed >= 2 && maskedPattern.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5" aria-label="Letter hint slots">
                {maskedPattern.map((ch, idx) =>
                  ch === ' ' ? (
                    <span key={idx} className="w-3" aria-hidden="true" />
                  ) : (
                    <span
                      key={idx}
                      className={`w-8 h-9 sm:w-9 sm:h-10 rounded-md inline-flex items-center justify-center font-mono text-sm sm:text-base font-semibold ${
                        ch === '_'
                          ? 'bg-[#EAE4D7] text-[#7A847E] border border-[#18211D]/12'
                          : 'bg-[#18211D] text-[#FAF8F3]'
                      }`}
                    >
                      {ch === '_' ? '' : ch}
                    </span>
                  ),
                )}
              </div>
            )}
          </div>
        )}

        {/* Active Answer Form vs Resolved Reveal */}
        {!resolved ? (
          <form onSubmit={handleSubmit} className="mt-8">
            <div key={shakeKey} className={feedback.kind !== 'idle' ? 'animate-shake' : ''}>
              <label htmlFor="riddle-answer-input" className="sr-only">
                Your answer
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="riddle-answer-input"
                  ref={inputRef}
                  type="text"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={80}
                  value={guess}
                  onChange={(e) => {
                    setGuess(e.target.value);
                    if (feedback.kind !== 'idle') setFeedback({ kind: 'idle' });
                  }}
                  placeholder="Type your answer..."
                  className="flex-1 h-12 px-4 rounded-xl bg-white border border-[#18211D]/20 text-[#18211D] placeholder:text-[#7A8580] text-base focus:border-[#A87314] focus:outline-none focus:ring-2 focus:ring-[#E0A12C]/40 transition-shadow"
                />
                <button
                  type="submit"
                  className="h-12 px-6 rounded-xl bg-[#18211D] hover:bg-[#24322C] text-[#FAF8F3] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Submit Answer
                </button>
              </div>
            </div>

            {/* Inline Feedback (icon + text, never hue-only) */}
            <div className="min-h-[28px] mt-3 flex items-center" role="status" aria-live="polite">
              {feedback.kind === 'close' && (
                <p className="text-sm font-medium text-[#9A650B] inline-flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{feedback.message}</span>
                </p>
              )}
              {feedback.kind === 'wrong' && (
                <p className="text-sm font-medium text-[#B1352F] inline-flex items-center gap-1.5">
                  <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{feedback.message}</span>
                </p>
              )}
            </div>

            {/* Secondary Controls */}
            <div className="mt-4 pt-5 border-t border-[#18211D]/10 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleRevealHint}
                disabled={hintsUsed >= 3}
                className="h-10 px-4 rounded-lg bg-[#EFEBE1] hover:bg-[#E5DFD0] disabled:opacity-50 disabled:cursor-not-allowed text-[#18211D] text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lightbulb className="w-4 h-4 text-[#A87314]" aria-hidden="true" />
                <span>{hintLabel}</span>
              </button>

              <button
                type="button"
                onClick={handleSkip}
                className="h-10 px-3.5 rounded-lg text-[#5A6760] hover:text-[#B1352F] hover:bg-[#B1352F]/8 text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" aria-hidden="true" />
                <span>{lives !== null ? 'Skip (-1 life)' : 'Skip riddle'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-8 pt-6 border-t border-[#18211D]/12 animate-pop-in">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p
                  className={`text-xs font-semibold inline-flex items-center gap-1.5 ${
                    resolved.solved ? 'text-[#0F7B55]' : 'text-[#B1352F]'
                  }`}
                >
                  {resolved.solved ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Solved</span>
                    </>
                  ) : (
                    <>
                      <X className="w-4 h-4" aria-hidden="true" />
                      <span>Skipped</span>
                    </>
                  )}
                </p>
                <p className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#18211D]">
                  {riddle.answer}
                </p>
              </div>

              <div className="text-right tabular-nums">
                <p className="text-xs text-[#5A6760]">Points</p>
                <p
                  className={`font-mono-nums text-2xl font-semibold ${
                    resolved.solved ? 'text-[#0F7B55]' : 'text-[#5A6760]'
                  }`}
                >
                  {resolved.solved ? `+${resolved.pointsEarned}` : '0'}
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#3F4B45]">
              {riddle.explanation}
            </p>

            <div className="mt-6 flex items-center justify-between gap-4">
              <span className="text-xs text-[#6B7670] hidden sm:inline">
                Press Enter to continue
              </span>
              <button
                type="button"
                onClick={() => {
                  sound.playTick();
                  onAdvance();
                }}
                className="h-12 px-6 rounded-xl bg-[#E0A12C] hover:bg-[#ECA936] text-[#121D19] font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ml-auto"
              >
                <span>{isLastRiddle ? 'View Results' : 'Next Riddle'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
