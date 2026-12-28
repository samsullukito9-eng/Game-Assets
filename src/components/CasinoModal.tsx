import { useEffect, useRef, useState } from 'react';
import { Crown, RefreshCw, Shield, Spade, Users, X } from 'lucide-react';
import {
  blackjackValue,
  claimDealerSeat,
  dealerHit,
  dealerRevealAndSettle,
  hiloSubmitGuess,
  joinPlayerSeat,
  leaveDealerSeat,
  leavePlayerSeat,
  loadChips,
  playerDouble,
  playerHit,
  playerStand,
  resetCasinoRound,
  saveChips,
  startCasinoRound,
  subscribeCasinoTable,
  type TableId,
} from '../services/casinoService';
import type { CasinoGameType, CasinoTableState, ExplorerProfile, PlayingCard } from '../types/map';

interface CasinoModalProps {
  open: boolean;
  initialGame: CasinoGameType;
  profile: ExplorerProfile;
  currentUid: string | null;
  isSignedIn: boolean;
  onSignIn: () => void;
  onClose: () => void;
}

const SLOT_SYMBOLS = ['7', '♦', '♠', '♣', '★', '♥'];

function suitSymbol(suit: PlayingCard['suit']): string {
  if (suit === 'H') return '♥';
  if (suit === 'D') return '♦';
  if (suit === 'C') return '♣';
  return '♠';
}

function CardView({ card, hidden = false }: { card: PlayingCard; hidden?: boolean }) {
  if (hidden) {
    return (
      <div className="flex h-16 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-[#E3C16E] bg-[#7E1F27] text-xs font-bold text-[#F5DE9E] shadow-sm sm:h-20 sm:w-14">
        ◆
      </div>
    );
  }
  const isRed = card.suit === 'H' || card.suit === 'D';
  return (
    <div
      className={`flex h-16 w-11 shrink-0 flex-col justify-between rounded-lg border border-[#18211D]/20 bg-[#FAF8F3] p-1.5 font-display shadow-sm sm:h-20 sm:w-14 ${
        isRed ? 'text-[#B82828]' : 'text-[#18211D]'
      }`}
    >
      <div className="text-xs font-bold leading-none sm:text-sm">{card.rank}</div>
      <div className="text-center text-base leading-none sm:text-lg">{suitSymbol(card.suit)}</div>
      <div className="rotate-180 text-xs font-bold leading-none sm:text-sm">{card.rank}</div>
    </div>
  );
}

export function CasinoModal({
  open,
  initialGame,
  profile,
  currentUid,
  isSignedIn,
  onSignIn,
  onClose,
}: CasinoModalProps) {
  const [activeGame, setActiveGame] = useState<CasinoGameType>(initialGame);
  const [table, setTable] = useState<CasinoTableState | null>(null);
  const [bet, setBet] = useState(50);
  const [chips, setChips] = useState<number>(() => loadChips());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Golden 3-Reel Slots state
  const [reels, setReels] = useState<string[]>(['7', '♦', '★']);
  const [spinning, setSpinning] = useState(false);
  const [slotMsg, setSlotMsg] = useState<string>('Match 3 for 10× or 2 for 2×!');

  const settledRoundRef = useRef<number>(-1);

  useEffect(() => {
    setActiveGame(initialGame);
    setErr(null);
  }, [initialGame, open]);

  useEffect(() => {
    if (!open || activeGame === 'slots') return;
    const tableId: TableId = activeGame === 'hilo' ? 'card_duel_main' : 'blackjack_main';
    return subscribeCasinoTable(tableId, (nextState) => {
      setTable(nextState);
    });
  }, [open, activeGame]);

  // Apply round payout delta once per finished round for local player
  useEffect(() => {
    if (!table || !currentUid) return;
    if (table.phase === 'betting') {
      settledRoundRef.current = -1;
      return;
    }
    if (table.phase === 'finished' && settledRoundRef.current !== table.roundNumber) {
      const mySeat = table.seats.find((s) => s.uid === currentUid);
      if (mySeat && typeof mySeat.chipsDelta === 'number' && mySeat.chipsDelta !== 0) {
        settledRoundRef.current = table.roundNumber;
        setChips((prev) => {
          const next = Math.max(0, prev + mySeat.chipsDelta!);
          saveChips(next);
          return next;
        });
      }
    }
  }, [table, currentUid]);

  if (!open) return null;

  const tableId: TableId = activeGame === 'hilo' ? 'card_duel_main' : 'blackjack_main';
  const isDealer = Boolean(table && currentUid && table.dealerUid === currentUid);
  const mySeatIdx = table && currentUid ? table.seats.findIndex((s) => s.uid === currentUid) : -1;
  const mySeat = mySeatIdx >= 0 && table ? table.seats[mySeatIdx] : null;
  const isMyTurn = Boolean(
    table &&
      table.game === 'blackjack' &&
      table.phase === 'players' &&
      table.activeSeatIndex === mySeatIdx &&
      mySeat?.status === 'playing',
  );
  const canDeal = Boolean(
    table &&
      table.phase === 'betting' &&
      table.seats.length > 0 &&
      (!table.dealerUid || isDealer),
  );

  async function runAction(fn: () => Promise<void>) {
    setErr(null);
    if (!isSignedIn) {
      onSignIn();
      return;
    }
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  }

  function handleRefillChips() {
    const next = chips + 500;
    setChips(next);
    saveChips(next);
    setSlotMsg('Added +$500 house chips!');
  }

  function handleSpinSlots() {
    if (spinning) return;
    const wager = Math.min(bet, Math.max(10, chips));
    if (chips < 10) {
      setSlotMsg('Out of chips! Tap Refill +$500.');
      return;
    }
    setSpinning(true);
    setSlotMsg('Spinning...');
    let ticks = 0;
    const interval = window.setInterval(() => {
      ticks += 1;
      const r1 = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
      const r2 = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
      const r3 = SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)];
      setReels([r1, r2, r3]);
      if (ticks >= 10) {
        window.clearInterval(interval);
        setSpinning(false);
        let delta = -wager;
        if (r1 === r2 && r2 === r3) {
          delta = wager * 9;
          setSlotMsg(`JACKPOT ${r1}${r2}${r3}! Won +$${wager * 10}!`);
        } else if (r1 === r2 || r2 === r3 || r1 === r3) {
          delta = wager;
          setSlotMsg(`Pair match! Won +$${wager * 2}!`);
        } else {
          setSlotMsg(`No match (-$${wager}). Try again!`);
        }
        setChips((prev) => {
          const next = Math.max(0, prev + delta);
          saveChips(next);
          return next;
        });
      }
    }, 85);
  }

  return (
    <div
      role="dialog"
      aria-label="Grand Island Casino"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-2 border-[#D4A138]/60 bg-[#0F3326] text-[#FAF8F3] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.65)]">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4A138]/30 bg-[#0B261D] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <Spade className="h-5 w-5 text-[#E8BC58]" />
            <div>
              <h2 className="font-display text-lg font-semibold leading-tight text-[#F7E4A6]">
                Grand Island Casino
              </h2>
              <p className="text-[11px] text-[#B7CEC3]">
                Live multiplayer tables — play as Dealer or Player
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-[#D4A138]/40 bg-[#144030] px-3 py-1.5 text-xs font-semibold tabular-nums text-[#F7E4A6]">
              <span>${chips.toLocaleString()}</span>
              {chips < 100 && (
                <button
                  type="button"
                  onClick={handleRefillChips}
                  className="rounded bg-[#D4A138] px-1.5 py-0.5 text-[10px] font-bold text-[#14231C] hover:bg-[#E5B852]"
                >
                  +$500
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#B7CEC3] hover:bg-white/10 hover:text-white"
              aria-label="Leave casino"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Game Selector Tabs */}
        <div className="flex items-center gap-1.5 border-b border-white/10 bg-[#113A2B] px-4 py-2 sm:px-5">
          {(
            [
              { id: 'blackjack', label: 'Blackjack (MP)' },
              { id: 'hilo', label: 'Hi-Lo Card Duel (MP)' },
              { id: 'slots', label: 'Golden Slots' },
            ] as { id: CasinoGameType; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveGame(tab.id);
                setErr(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeGame === tab.id
                  ? 'bg-[#D4A138] text-[#14231C]'
                  : 'text-[#C8DCD2] hover:bg-white/10 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Main Game Area */}
        {activeGame === 'slots' ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center">
            <div className="flex items-center gap-3 rounded-2xl border-2 border-[#D4A138] bg-[#16141A] p-4 shadow-inner">
              {reels.map((sym, i) => (
                <div
                  key={i}
                  className="flex h-24 w-20 items-center justify-center rounded-xl border border-[#D4A138]/50 bg-[#FAF8F3] font-display text-5xl font-bold text-[#18211D] shadow-sm sm:h-28 sm:w-24"
                >
                  <span className={sym === '♦' || sym === '♥' ? 'text-[#B82828]' : sym === '★' ? 'text-[#B86B1A]' : 'text-[#18211D]'}>
                    {sym}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-sm font-medium text-[#F7E4A6]">{slotMsg}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {[25, 50, 100, 250].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setBet(amt)}
                  className={`rounded-lg px-3 py-1.5 font-mono-nums text-xs font-semibold ${
                    bet === amt
                      ? 'bg-[#D4A138] text-[#14231C]'
                      : 'border border-white/20 bg-white/5 text-white hover:bg-white/15'
                  }`}
                >
                  ${amt}
                </button>
              ))}
              <button
                type="button"
                disabled={spinning}
                onClick={handleSpinSlots}
                className="rounded-lg bg-[#C98A1F] px-6 py-2 text-sm font-bold text-white shadow hover:bg-[#B27714] disabled:opacity-55"
              >
                {spinning ? 'Spinning...' : 'SPIN'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-5">
            {!isSignedIn && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5B852]/40 bg-[#1B4A39] px-4 py-2.5 text-xs text-[#F7E4A6]">
                <span>Sign in to take a live Dealer or Player seat with others online.</span>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="rounded-lg bg-[#D4A138] px-3 py-1.5 font-semibold text-[#14231C] hover:bg-[#E5B852]"
                >
                  Sign in with Google
                </button>
              </div>
            )}

            {/* Status Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/25 px-4 py-2 text-xs">
              <span className="font-medium text-[#F7E4A6]">
                {table?.message || 'Connecting to live table...'}
              </span>
              <span className="flex items-center gap-1.5 font-mono-nums text-[#B7CEC3]">
                <Users className="h-3.5 w-3.5" />
                <span>{table ? table.seats.length : 0}/4 players</span>
              </span>
            </div>

            {/* Dealer Zone */}
            <div className="rounded-xl border border-[#D4A138]/35 bg-[#124231] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Crown className="h-4 w-4 text-[#E8BC58]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#F7E4A6]">
                    Dealer: {table?.dealerName ?? 'Auto-Dealer (House)'}
                  </span>
                  {table && table.dealerHand.length > 0 && (!table.dealerHidden || isDealer) && (
                    <span className="rounded bg-black/30 px-2 py-0.5 font-mono-nums text-xs font-semibold text-white">
                      {table.game === 'blackjack'
                        ? blackjackValue(table.dealerHand)
                        : table.dealerHand[0].rank}
                    </span>
                  )}
                  {isDealer && table?.game === 'blackjack' && table.dealerHidden && table.dealerHand.length > 1 && (
                    <span className="text-[10px] font-medium text-[#B7CEC3]">
                      2nd card hidden from players
                    </span>
                  )}
                </div>

                {isDealer ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runAction(() => leaveDealerSeat(tableId))}
                    className="rounded-lg border border-white/25 px-2.5 py-1 text-[11px] font-semibold text-[#E8DCD2] hover:bg-white/10"
                  >
                    Step down
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runAction(() => claimDealerSeat(tableId, profile))}
                    className="flex items-center gap-1 rounded-lg bg-[#D4A138] px-2.5 py-1 text-[11px] font-bold text-[#14231C] hover:bg-[#E5B852]"
                  >
                    <Shield className="h-3 w-3" />
                    <span>Be Dealer</span>
                  </button>
                )}
              </div>

              <div className="mt-3 flex min-h-[68px] items-center gap-2 sm:min-h-[84px]">
                {table && table.dealerHand.length > 0 ? (
                  table.dealerHand.map((card, i) => (
                    <CardView
                      key={`${card.rank}-${card.suit}-${i}`}
                      card={card}
                      hidden={table.game === 'blackjack' && table.dealerHidden && i === 1 && !isDealer}
                    />
                  ))
                ) : (
                  <span className="text-xs text-[#A5C0B4]">
                    Waiting for cards to be dealt...
                  </span>
                )}
              </div>
            </div>

            {/* Player Seats Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {table && table.seats.length > 0 ? (
                table.seats.map((seat, idx) => {
                  const isMe = currentUid === seat.uid;
                  const isTurn = table.phase === 'players' && table.activeSeatIndex === idx;
                  const val =
                    table.game === 'blackjack'
                      ? blackjackValue(seat.hand)
                      : seat.hand[0]?.rank ?? '';
                  return (
                    <div
                      key={seat.uid}
                      className={`rounded-xl border p-3 ${
                        isTurn
                          ? 'border-[#F7DF97] bg-[#1D5A43]'
                          : 'border-white/15 bg-[#0D2E22]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-xs font-bold text-white">
                            {seat.name} {isMe ? '(You)' : ''}
                          </span>
                          <span className="font-mono-nums text-[11px] font-semibold text-[#F7DF97]">
                            ${seat.bet}
                          </span>
                        </div>
                        <span className="rounded bg-black/30 px-2 py-0.5 text-[10px] font-bold uppercase text-[#E5E0D5]">
                          {seat.status}
                          {seat.hand.length > 0 && !(table.game === 'hilo' && table.phase !== 'finished' && !isMe)
                            ? ` · ${val}`
                            : ''}
                        </span>
                      </div>
                      <div className="mt-2.5 flex min-h-[64px] items-center gap-2">
                        {seat.hand.length > 0 ? (
                          seat.hand.map((c, ci) => (
                            <CardView
                              key={`${c.rank}-${c.suit}-${ci}`}
                              card={c}
                              hidden={table.game === 'hilo' && table.phase !== 'finished' && !isMe}
                            />
                          ))
                        ) : (
                          <span className="text-[11px] text-[#94B3A5]">Ready for deal</span>
                        )}
                      </div>
                      {seat.status === 'won' || seat.status === 'blackjack' ? (
                        <p className="mt-1.5 text-[11px] font-semibold text-[#8EE6B8]">
                          Won +${seat.chipsDelta ?? seat.bet}
                        </p>
                      ) : seat.status === 'lost' || seat.status === 'busted' ? (
                        <p className="mt-1.5 text-[11px] font-semibold text-[#F69D9D]">
                          Lost -${seat.bet}
                        </p>
                      ) : seat.status === 'push' ? (
                        <p className="mt-1.5 text-[11px] font-semibold text-[#E8DCA8]">
                          Push (bet returned)
                        </p>
                      ) : null}
                    </div>
                  );
                })
              ) : (
                <div className="col-span-full rounded-xl border border-dashed border-white/20 p-6 text-center text-xs text-[#A5C0B4]">
                  No players seated yet. Pick a bet below and click Join Seat!
                </div>
              )}
            </div>

            {err && (
              <p className="rounded-lg bg-[#691D1D] px-3 py-2 text-xs text-[#FFE5E5]">{err}</p>
            )}

            {/* Action Bar */}
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
              {/* Bet Selector & Seat Join/Leave */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[25, 50, 100, 250].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setBet(amt)}
                    className={`rounded-md px-2.5 py-1 font-mono-nums text-xs font-semibold ${
                      bet === amt
                        ? 'bg-[#D4A138] text-[#14231C]'
                        : 'border border-white/20 bg-white/5 text-white hover:bg-white/15'
                    }`}
                  >
                    ${amt}
                  </button>
                ))}
                {!mySeat ? (
                  <button
                    type="button"
                    disabled={busy || (table?.seats.length ?? 0) >= 4}
                    onClick={() => void runAction(() => joinPlayerSeat(tableId, profile, bet))}
                    className="rounded-lg bg-[#1A8A5F] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#14724E] disabled:opacity-55"
                  >
                    Join Seat (${bet})
                  </button>
                ) : table?.phase === 'betting' || table?.phase === 'finished' ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction(() => joinPlayerSeat(tableId, profile, bet))}
                      className="rounded-lg bg-[#1A8A5F] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#14724E]"
                    >
                      Set Bet (${bet})
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction(() => leavePlayerSeat(tableId))}
                      className="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10"
                    >
                      Stand up
                    </button>
                  </>
                ) : null}
              </div>

              {/* Game Turn & Dealer Controls */}
              <div className="flex flex-wrap items-center gap-2">
                {canDeal && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runAction(() => startCasinoRound(tableId))}
                    className="rounded-lg bg-[#D4A138] px-4 py-1.5 text-xs font-bold text-[#14231C] hover:bg-[#E5B852]"
                  >
                    Deal Hand
                  </button>
                )}

                {isMyTurn && table?.game === 'blackjack' && (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction(() => playerHit(tableId))}
                      className="rounded-lg bg-[#C98A1F] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#B27714]"
                    >
                      Hit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction(() => playerStand(tableId))}
                      className="rounded-lg bg-[#2B5A94] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#224878]"
                    >
                      Stand
                    </button>
                    {mySeat && mySeat.hand.length === 2 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runAction(() => playerDouble(tableId))}
                        className="rounded-lg bg-[#8E3535] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#752B2B]"
                      >
                        Double
                      </button>
                    )}
                  </>
                )}

                {table?.game === 'hilo' &&
                  table.phase === 'players' &&
                  mySeat &&
                  !mySeat.guess && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runAction(() => hiloSubmitGuess(tableId, 'higher'))}
                        className="rounded-lg bg-[#1A8A5F] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#14724E]"
                      >
                        Higher ▲
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runAction(() => hiloSubmitGuess(tableId, 'lower'))}
                        className="rounded-lg bg-[#A63A3A] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#8C2F2F]"
                      >
                        Lower ▼
                      </button>
                    </>
                  )}

                {table?.phase === 'dealer' && (isDealer || !table.dealerUid) && (
                  <>
                    {table.game === 'blackjack' && isDealer && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runAction(() => dealerHit(tableId))}
                        className="rounded-lg bg-[#C98A1F] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#B27714]"
                      >
                        Dealer Hit
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction(() => dealerRevealAndSettle(tableId))}
                      className="rounded-lg bg-[#D4A138] px-4 py-1.5 text-xs font-bold text-[#14231C] hover:bg-[#E5B852]"
                    >
                      Reveal & Settle
                    </button>
                  </>
                )}

                {table?.phase === 'finished' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void runAction(() => resetCasinoRound(tableId))}
                    className="flex items-center gap-1.5 rounded-lg bg-[#D4A138] px-4 py-1.5 text-xs font-bold text-[#14231C] hover:bg-[#E5B852]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Next Round</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
