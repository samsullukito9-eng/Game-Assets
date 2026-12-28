import {
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  CasinoCardSuit,
  CasinoSeat,
  CasinoTableState,
  ExplorerProfile,
  MapItemColor,
  PlayingCard,
} from '../types/map';
import { sanitizeExplorerName } from './mapService';

const CASINO_TABLES_PATH = 'casino_tables';
const CHIPS_STORAGE_KEY = 'riddlewright_casino_chips_v1';
const VALID_COLORS: MapItemColor[] = ['amber', 'emerald', 'crimson', 'cobalt', 'violet'];

export type TableId = 'blackjack_main' | 'card_duel_main';

export function loadChips(): number {
  try {
    const raw = localStorage.getItem(CHIPS_STORAGE_KEY);
    if (!raw) return 1000;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 1000;
  } catch {
    return 1000;
  }
}

export function saveChips(amount: number): void {
  try {
    localStorage.setItem(CHIPS_STORAGE_KEY, String(Math.max(0, Math.floor(amount))));
  } catch {
    // Ignore storage issues
  }
}

export function createShuffledDeck(): PlayingCard[] {
  const suits: CasinoCardSuit[] = ['S', 'H', 'D', 'C'];
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const deck: PlayingCard[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({ rank, suit });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

export function blackjackValue(hand: PlayingCard[]): number {
  let total = 0;
  let aces = 0;
  for (const card of hand) {
    if (card.rank === 'A') {
      total += 11;
      aces += 1;
    } else if (['J', 'Q', 'K'].includes(card.rank)) {
      total += 10;
    } else {
      total += Number(card.rank) || 0;
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

export function hiloRankValue(rank: string): number {
  if (rank === 'A') return 14;
  if (rank === 'K') return 13;
  if (rank === 'Q') return 12;
  if (rank === 'J') return 11;
  return Number(rank) || 2;
}

function emptyTable(tableId: TableId): CasinoTableState {
  return {
    id: tableId,
    game: tableId === 'blackjack_main' ? 'blackjack' : 'hilo',
    phase: 'betting',
    dealerUid: null,
    dealerName: null,
    dealerColor: null,
    dealerHand: [],
    dealerHidden: true,
    seats: [],
    activeSeatIndex: -1,
    deck: [],
    roundNumber: 0,
    message: 'Take a seat or become the Dealer to start!',
    visibility: 'public',
    updatedAtMs: Date.now(),
  };
}

function parseTableData(tableId: TableId, d: Record<string, unknown>): CasinoTableState {
  return {
    id: tableId,
    game: d.game === 'hilo' ? 'hilo' : 'blackjack',
    phase:
      d.phase === 'players' || d.phase === 'dealer' || d.phase === 'finished'
        ? d.phase
        : 'betting',
    dealerUid: typeof d.dealerUid === 'string' ? d.dealerUid : null,
    dealerName: typeof d.dealerName === 'string' ? d.dealerName : null,
    dealerColor: VALID_COLORS.includes(d.dealerColor as MapItemColor)
      ? (d.dealerColor as MapItemColor)
      : null,
    dealerHand: Array.isArray(d.dealerHand) ? (d.dealerHand as PlayingCard[]).slice(0, 12) : [],
    dealerHidden: d.dealerHidden !== false,
    seats: Array.isArray(d.seats) ? (d.seats as CasinoSeat[]).slice(0, 4) : [],
    activeSeatIndex: typeof d.activeSeatIndex === 'number' ? d.activeSeatIndex : -1,
    deck: Array.isArray(d.deck) ? (d.deck as PlayingCard[]).slice(0, 52) : [],
    roundNumber: typeof d.roundNumber === 'number' ? d.roundNumber : 0,
    message: typeof d.message === 'string' ? d.message.slice(0, 140) : '',
    visibility: 'public',
    updatedAtMs: Date.now(),
  };
}

function serializeTable(state: CasinoTableState) {
  return {
    id: state.id,
    game: state.game,
    phase: state.phase,
    dealerUid: state.dealerUid,
    dealerName: state.dealerName,
    dealerColor: state.dealerColor,
    dealerHand: state.dealerHand.slice(0, 12),
    dealerHidden: state.dealerHidden,
    seats: state.seats.slice(0, 4),
    activeSeatIndex: Math.max(-1, Math.min(4, state.activeSeatIndex)),
    deck: state.deck.slice(0, 52),
    roundNumber: Math.max(0, Math.min(1_000_000, state.roundNumber)),
    message: state.message.slice(0, 140),
    visibility: 'public' as const,
    updatedAt: serverTimestamp(),
  };
}

export function subscribeCasinoTable(
  tableId: TableId,
  onData: (state: CasinoTableState) => void,
): Unsubscribe {
  const ref = doc(db, CASINO_TABLES_PATH, tableId);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(emptyTable(tableId));
        return;
      }
      onData(parseTableData(tableId, snap.data()));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `${CASINO_TABLES_PATH}/${tableId}`);
      } catch {
        onData(emptyTable(tableId));
      }
    },
  );
}

async function mutateTable(
  tableId: TableId,
  mutator: (current: CasinoTableState, uid: string) => CasinoTableState | null,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Please sign in with Google to play at the live table.');
  }
  const ref = doc(db, CASINO_TABLES_PATH, tableId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const current = snap.exists()
        ? parseTableData(tableId, snap.data())
        : emptyTable(tableId);
      const next = mutator(current, user.uid);
      if (!next) return;
      tx.set(ref, serializeTable(next));
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${CASINO_TABLES_PATH}/${tableId}`);
  }
}

export async function claimDealerSeat(tableId: TableId, profile: ExplorerProfile): Promise<void> {
  const name = sanitizeExplorerName(profile.displayName);
  const color = VALID_COLORS.includes(profile.color) ? profile.color : 'amber';
  await mutateTable(tableId, (cur, uid) => ({
    ...cur,
    dealerUid: uid,
    dealerName: name,
    dealerColor: color,
    // Remove player from player seats if they switched to dealer
    seats: cur.seats.filter((s) => s.uid !== uid),
    message: `${name} is now dealing the table.`,
  }));
}

export async function leaveDealerSeat(tableId: TableId): Promise<void> {
  await mutateTable(tableId, (cur, uid) => {
    if (cur.dealerUid !== uid) return null;
    return {
      ...cur,
      dealerUid: null,
      dealerName: null,
      dealerColor: null,
      message: 'Dealer seat is open (Auto-Dealer ready).',
    };
  });
}

export async function joinPlayerSeat(
  tableId: TableId,
  profile: ExplorerProfile,
  bet: number,
): Promise<void> {
  const name = sanitizeExplorerName(profile.displayName);
  const color = VALID_COLORS.includes(profile.color) ? profile.color : 'cobalt';
  const safeBet = Math.max(10, Math.min(500, Math.floor(bet)));

  await mutateTable(tableId, (cur, uid) => {
    const existingIdx = cur.seats.findIndex((s) => s.uid === uid);
    const nextSeats = [...cur.seats];
    if (existingIdx >= 0) {
      if (cur.phase !== 'betting' && cur.phase !== 'finished') return null;
      nextSeats[existingIdx] = {
        ...nextSeats[existingIdx],
        name,
        color,
        bet: safeBet,
        status: 'waiting',
      };
    } else {
      if (nextSeats.length >= 4) {
        throw new Error('All 4 seats are taken right now.');
      }
      nextSeats.push({
        uid,
        name,
        color,
        bet: safeBet,
        hand: [],
        status: 'waiting',
        guess: null,
        payout: 0,
        joinedAtMs: Date.now(),
      });
    }
    return {
      ...cur,
      dealerUid: cur.dealerUid === uid ? null : cur.dealerUid,
      dealerName: cur.dealerUid === uid ? null : cur.dealerName,
      dealerColor: cur.dealerUid === uid ? null : cur.dealerColor,
      seats: nextSeats,
      message: `${name} placed a $${safeBet} bet.`,
    };
  });
}

export async function leavePlayerSeat(tableId: TableId): Promise<void> {
  await mutateTable(tableId, (cur, uid) => {
    const nextSeats = cur.seats.filter((s) => s.uid !== uid);
    return {
      ...cur,
      seats: nextSeats,
      activeSeatIndex: nextSeats.length === 0 ? -1 : Math.min(cur.activeSeatIndex, nextSeats.length - 1),
      phase: nextSeats.length === 0 ? 'betting' : cur.phase,
      message: nextSeats.length === 0 ? 'Waiting for players...' : cur.message,
    };
  });
}

function advanceTurn(seats: CasinoSeat[], fromIdx: number): { activeSeatIndex: number; nextPhase: 'players' | 'dealer' } {
  for (let i = fromIdx + 1; i < seats.length; i++) {
    if (seats[i].status === 'playing') {
      return { activeSeatIndex: i, nextPhase: 'players' };
    }
  }
  return { activeSeatIndex: -1, nextPhase: 'dealer' };
}

function settleBlackjack(cur: CasinoTableState): CasinoTableState {
  const deck = [...cur.deck];
  let dealerHand = [...cur.dealerHand];

  // Auto-dealer draws to 17 when no human is seated as dealer
  if (!cur.dealerUid) {
    while (blackjackValue(dealerHand) < 17 && deck.length > 0) {
      dealerHand.push(deck.pop()!);
    }
  }

  const dVal = blackjackValue(dealerHand);
  const dBust = dVal > 21;
  const dBJ = dealerHand.length === 2 && dVal === 21;

  const nextSeats = cur.seats.map((seat) => {
    const pVal = blackjackValue(seat.hand);
    if (seat.status === 'busted') {
      return { ...seat, payout: 0, chipsDelta: -seat.bet };
    }
    if (seat.status === 'blackjack') {
      if (dBJ) return { ...seat, status: 'push' as const, payout: seat.bet, chipsDelta: 0 };
      const win = Math.floor(seat.bet * 2.5);
      return { ...seat, payout: win, chipsDelta: win - seat.bet };
    }
    if (dBust || pVal > dVal) {
      return { ...seat, status: 'won' as const, payout: seat.bet * 2, chipsDelta: seat.bet };
    }
    if (pVal === dVal) {
      return { ...seat, status: 'push' as const, payout: seat.bet, chipsDelta: 0 };
    }
    return { ...seat, status: 'lost' as const, payout: 0, chipsDelta: -seat.bet };
  });

  return {
    ...cur,
    dealerHand,
    dealerHidden: false,
    deck,
    seats: nextSeats,
    activeSeatIndex: -1,
    phase: 'finished',
    message: dBust
      ? `Dealer busted at ${dVal}! Remaining players win.`
      : `Dealer stands at ${dVal}. Round settled!`,
  };
}

function settleHiLo(cur: CasinoTableState): CasinoTableState {
  const anchor = cur.dealerHand[0];
  const anchorVal = anchor ? hiloRankValue(anchor.rank) : 7;

  const nextSeats = cur.seats.map((seat) => {
    const card = seat.hand[0];
    if (!card || !seat.guess) {
      return { ...seat, status: 'push' as const, payout: seat.bet, chipsDelta: 0 };
    }
    const val = hiloRankValue(card.rank);
    if (val === anchorVal) {
      return { ...seat, status: 'push' as const, payout: seat.bet, chipsDelta: 0 };
    }
    const isHigher = val > anchorVal;
    const won = (seat.guess === 'higher' && isHigher) || (seat.guess === 'lower' && !isHigher);
    return won
      ? { ...seat, status: 'won' as const, payout: seat.bet * 2, chipsDelta: seat.bet }
      : { ...seat, status: 'lost' as const, payout: 0, chipsDelta: -seat.bet };
  });

  return {
    ...cur,
    dealerHidden: false,
    seats: nextSeats,
    activeSeatIndex: -1,
    phase: 'finished',
    message: `Showdown vs ${anchor?.rank ?? '?'} complete!`,
  };
}

export async function startCasinoRound(tableId: TableId): Promise<void> {
  await mutateTable(tableId, (cur, uid) => {
    if (cur.seats.length === 0) return null;
    if (cur.dealerUid && cur.dealerUid !== uid) {
      return null; // Only the seated Dealer starts rounds when a human dealer is present
    }

    const deck = createShuffledDeck();
    if (cur.game === 'blackjack') {
      const dealerHand = [deck.pop()!, deck.pop()!];
      const nextSeats: CasinoSeat[] = cur.seats.map((seat) => {
        const hand = [deck.pop()!, deck.pop()!];
        const val = blackjackValue(hand);
        return {
          ...seat,
          hand,
          status: val === 21 ? 'blackjack' : 'playing',
          payout: 0,
          chipsDelta: 0,
        };
      });

      const { activeSeatIndex, nextPhase } = advanceTurn(nextSeats, -1);
      const dealt: CasinoTableState = {
        ...cur,
        deck,
        dealerHand,
        dealerHidden: true,
        seats: nextSeats,
        activeSeatIndex,
        phase: nextPhase,
        roundNumber: cur.roundNumber + 1,
        message:
          nextPhase === 'dealer'
            ? 'All players have Blackjack! Dealer turn.'
            : `${nextSeats[activeSeatIndex].name}'s turn (Hit or Stand).`,
      };
      return nextPhase === 'dealer' && !cur.dealerUid ? settleBlackjack(dealt) : dealt;
    }

    // Hi-Lo Card Duel
    const dealerHand = [deck.pop()!];
    const nextSeats: CasinoSeat[] = cur.seats.map((seat) => ({
      ...seat,
      hand: [deck.pop()!],
      status: 'playing',
      guess: null,
      payout: 0,
      chipsDelta: 0,
    }));

    return {
      ...cur,
      deck,
      dealerHand,
      dealerHidden: false,
      seats: nextSeats,
      activeSeatIndex: -1,
      phase: 'players',
      roundNumber: cur.roundNumber + 1,
      message: `Dealer reveals ${dealerHand[0].rank}. Pick Higher or Lower!`,
    };
  });
}

export async function playerHit(tableId: TableId): Promise<void> {
  await mutateTable(tableId, (cur, uid) => {
    if (cur.game !== 'blackjack' || cur.phase !== 'players') return null;
    const idx = cur.activeSeatIndex;
    const seat = cur.seats[idx];
    if (!seat || seat.uid !== uid || seat.status !== 'playing') return null;

    const deck = [...cur.deck];
    const card = deck.pop();
    if (!card) return null;

    const nextHand = [...seat.hand, card];
    const val = blackjackValue(nextHand);
    const nextSeats = [...cur.seats];
    nextSeats[idx] = {
      ...seat,
      hand: nextHand,
      status: val > 21 ? 'busted' : val === 21 ? 'stood' : 'playing',
    };

    if (nextSeats[idx].status !== 'playing') {
      const { activeSeatIndex, nextPhase } = advanceTurn(nextSeats, idx);
      const updated: CasinoTableState = {
        ...cur,
        deck,
        seats: nextSeats,
        activeSeatIndex,
        phase: nextPhase,
        message:
          val > 21
            ? `${seat.name} busted (${val})!`
            : `${seat.name} hits 21!`,
      };
      return nextPhase === 'dealer' && !cur.dealerUid ? settleBlackjack(updated) : updated;
    }

    return {
      ...cur,
      deck,
      seats: nextSeats,
      message: `${seat.name} drew ${card.rank} (${val}).`,
    };
  });
}

export async function playerStand(tableId: TableId): Promise<void> {
  await mutateTable(tableId, (cur, uid) => {
    if (cur.game !== 'blackjack' || cur.phase !== 'players') return null;
    const idx = cur.activeSeatIndex;
    const seat = cur.seats[idx];
    if (!seat || seat.uid !== uid || seat.status !== 'playing') return null;

    const nextSeats = [...cur.seats];
    nextSeats[idx] = { ...seat, status: 'stood' };
    const { activeSeatIndex, nextPhase } = advanceTurn(nextSeats, idx);
    const updated: CasinoTableState = {
      ...cur,
      seats: nextSeats,
      activeSeatIndex,
      phase: nextPhase,
      message:
        nextPhase === 'dealer'
          ? 'All players stood. Dealer turn!'
          : `${nextSeats[activeSeatIndex].name}'s turn.`,
    };
    return nextPhase === 'dealer' && !cur.dealerUid ? settleBlackjack(updated) : updated;
  });
}

export async function playerDouble(tableId: TableId): Promise<void> {
  await mutateTable(tableId, (cur, uid) => {
    if (cur.game !== 'blackjack' || cur.phase !== 'players') return null;
    const idx = cur.activeSeatIndex;
    const seat = cur.seats[idx];
    if (!seat || seat.uid !== uid || seat.status !== 'playing' || seat.hand.length !== 2) return null;

    const deck = [...cur.deck];
    const card = deck.pop();
    if (!card) return null;

    const nextHand = [...seat.hand, card];
    const val = blackjackValue(nextHand);
    const nextSeats = [...cur.seats];
    nextSeats[idx] = {
      ...seat,
      bet: seat.bet * 2,
      hand: nextHand,
      status: val > 21 ? 'busted' : 'stood',
    };
    const { activeSeatIndex, nextPhase } = advanceTurn(nextSeats, idx);
    const updated: CasinoTableState = {
      ...cur,
      deck,
      seats: nextSeats,
      activeSeatIndex,
      phase: nextPhase,
      message: `${seat.name} doubled down (${val})!`,
    };
    return nextPhase === 'dealer' && !cur.dealerUid ? settleBlackjack(updated) : updated;
  });
}

export async function dealerHit(tableId: TableId): Promise<void> {
  await mutateTable(tableId, (cur, uid) => {
    if (cur.game !== 'blackjack' || cur.phase !== 'dealer' || cur.dealerUid !== uid) return null;
    const deck = [...cur.deck];
    const card = deck.pop();
    if (!card) return null;
    const dealerHand = [...cur.dealerHand, card];
    const val = blackjackValue(dealerHand);
    if (val > 21) {
      return settleBlackjack({ ...cur, deck, dealerHand, dealerHidden: false });
    }
    return {
      ...cur,
      deck,
      dealerHand,
      dealerHidden: false,
      message: `Dealer drew ${card.rank} (${val}).`,
    };
  });
}

export async function dealerRevealAndSettle(tableId: TableId): Promise<void> {
  await mutateTable(tableId, (cur, uid) => {
    if (cur.dealerUid && cur.dealerUid !== uid) return null;
    if (cur.game === 'blackjack') {
      return settleBlackjack(cur);
    }
    return settleHiLo(cur);
  });
}

export async function hiloSubmitGuess(
  tableId: TableId,
  guess: 'higher' | 'lower',
): Promise<void> {
  await mutateTable(tableId, (cur, uid) => {
    if (cur.game !== 'hilo' || cur.phase !== 'players') return null;
    const idx = cur.seats.findIndex((s) => s.uid === uid);
    if (idx < 0) return null;

    const nextSeats = [...cur.seats];
    nextSeats[idx] = { ...nextSeats[idx], guess, status: 'stood' };
    const allDone = nextSeats.every((s) => Boolean(s.guess));
    const updated: CasinoTableState = {
      ...cur,
      seats: nextSeats,
      phase: allDone ? 'dealer' : 'players',
      message: allDone
        ? 'All bets locked! Revealing cards...'
        : `${nextSeats[idx].name} locked ${guess.toUpperCase()}!`,
    };
    return allDone && !cur.dealerUid ? settleHiLo(updated) : updated;
  });
}

export async function resetCasinoRound(tableId: TableId): Promise<void> {
  await mutateTable(tableId, (cur) => ({
    ...cur,
    phase: 'betting',
    dealerHand: [],
    dealerHidden: true,
    deck: [],
    activeSeatIndex: -1,
    seats: cur.seats.map((s) => ({
      ...s,
      hand: [],
      status: 'waiting',
      guess: null,
      payout: 0,
      chipsDelta: 0,
    })),
    message: 'New round ready — adjust bets and deal!',
  }));
}
