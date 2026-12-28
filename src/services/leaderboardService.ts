import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BLUEPRINT_LIMITS,
  clampInt,
  generateRunId,
  pickAvatarColor,
  sanitizeDisplayName,
} from '../lib/validation';
import type {
  AvatarColor,
  CategoryFilter,
  CompletedRunSummary,
  DailyCompletionRecord,
  GameRunRecord,
  PlayerProfile,
} from '../types/game';

const PLAYERS_COLLECTION = 'players';
const RUNS_COLLECTION = 'runs';
const DAILY_COLLECTION = 'daily_completions';

export async function ensurePlayerProfile(user: User): Promise<PlayerProfile> {
  const path = `${PLAYERS_COLLECTION}/${user.uid}`;
  const ref = doc(db, PLAYERS_COLLECTION, user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as PlayerProfile;
    }

    const displayName = sanitizeDisplayName(
      user.displayName || user.email?.split('@')[0] || 'Solver',
    );
    const avatarColor = pickAvatarColor(user.uid);
    const initialProfile: PlayerProfile = {
      uid: user.uid,
      displayName,
      avatarColor,
      visibility: 'public',
      bestScore: 0,
      dailyBestScore: 0,
      totalSolved: 0,
      bestStreak: 0,
      gamesPlayed: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, initialProfile);
    return initialProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getPlayerProfile(uid: string): Promise<PlayerProfile | null> {
  const path = `${PLAYERS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, PLAYERS_COLLECTION, uid));
    return snap.exists() ? (snap.data() as PlayerProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updatePlayerProfile(
  uid: string,
  displayName: string,
  avatarColor: AvatarColor,
): Promise<void> {
  const path = `${PLAYERS_COLLECTION}/${uid}`;
  try {
    await updateDoc(doc(db, PLAYERS_COLLECTION, uid), {
      displayName: sanitizeDisplayName(displayName),
      avatarColor,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkDailyCompleted(uid: string, dateKey: string): Promise<DailyCompletionRecord | null> {
  const docId = `${dateKey}_${uid}`;
  const path = `${DAILY_COLLECTION}/${docId}`;
  try {
    const snap = await getDoc(doc(db, DAILY_COLLECTION, docId));
    return snap.exists() ? (snap.data() as DailyCompletionRecord) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitCompletedRun(
  user: User,
  profile: PlayerProfile,
  summary: CompletedRunSummary,
): Promise<{ savedDaily: boolean; alreadyCompletedDaily: boolean; updatedProfile: PlayerProfile }> {
  const playerRef = doc(db, PLAYERS_COLLECTION, user.uid);
  const runId = generateRunId(user.uid);
  const runRef = doc(db, RUNS_COLLECTION, runId);
  const dailyDocId = `${summary.dateKey}_${user.uid}`;
  const dailyRef = doc(db, DAILY_COLLECTION, dailyDocId);

  const safeScore = clampInt(summary.score, 0, BLUEPRINT_LIMITS.MAX_SCORE);
  const safeDailyScore = clampInt(summary.score, 0, BLUEPRINT_LIMITS.MAX_DAILY_SCORE);
  const safeTotalRiddles = clampInt(summary.totalRiddles, 1, BLUEPRINT_LIMITS.MAX_RUN_RIDDLES);
  const safeSolved = clampInt(summary.solvedCount, 0, safeTotalRiddles);
  const safeBestStreak = clampInt(summary.bestStreak, 0, safeSolved);
  const safeHints = clampInt(summary.hintsUsed, 0, BLUEPRINT_LIMITS.MAX_HINTS_PER_RUN);
  const safeTimeMs = clampInt(summary.timeMs, BLUEPRINT_LIMITS.MIN_TIME_MS, BLUEPRINT_LIMITS.MAX_TIME_MS);
  const safeName = sanitizeDisplayName(profile.displayName);

  try {
    return await runTransaction(db, async (tx) => {
      const playerSnap = await tx.get(playerRef);
      if (!playerSnap.exists()) {
        throw new Error('Player profile not found.');
      }
      const current = playerSnap.data() as PlayerProfile;

      let savedDaily = false;
      let alreadyCompletedDaily = false;
      let existingDailyScore = current.dailyBestScore;

      if (summary.mode === 'daily') {
        const dailySnap = await tx.get(dailyRef);
        if (dailySnap.exists()) {
          alreadyCompletedDaily = true;
        } else {
          const dailyPayload = {
            uid: user.uid,
            displayName: safeName,
            avatarColor: profile.avatarColor,
            visibility: 'public' as const,
            dateKey: summary.dateKey,
            score: safeDailyScore,
            solvedCount: clampInt(safeSolved, 0, BLUEPRINT_LIMITS.DAILY_RIDDLE_COUNT),
            totalRiddles: BLUEPRINT_LIMITS.DAILY_RIDDLE_COUNT,
            hintsUsed: clampInt(safeHints, 0, BLUEPRINT_LIMITS.MAX_HINTS_PER_DAILY),
            timeMs: clampInt(safeTimeMs, BLUEPRINT_LIMITS.MIN_TIME_MS, BLUEPRINT_LIMITS.MAX_DAILY_TIME_MS),
            createdAt: serverTimestamp(),
          };
          tx.set(dailyRef, dailyPayload);
          savedDaily = true;
          existingDailyScore = Math.max(current.dailyBestScore, safeDailyScore);
        }
      }

      const runPayload = {
        id: runId,
        uid: user.uid,
        displayName: safeName,
        avatarColor: profile.avatarColor,
        visibility: 'public' as const,
        mode: summary.mode,
        category: summary.category,
        dateKey: summary.dateKey,
        score: safeScore,
        solvedCount: safeSolved,
        totalRiddles: safeTotalRiddles,
        bestStreak: safeBestStreak,
        hintsUsed: safeHints,
        timeMs: safeTimeMs,
        createdAt: serverTimestamp(),
      };
      tx.set(runRef, runPayload);

      const nextBestScore = Math.max(current.bestScore, safeScore);
      const nextBestStreak = Math.max(current.bestStreak, safeBestStreak);
      const nextTotalSolved = clampInt(
        current.totalSolved + safeSolved,
        0,
        BLUEPRINT_LIMITS.MAX_SOLVED_LIFETIME,
      );
      const nextGamesPlayed = clampInt(
        current.gamesPlayed + 1,
        0,
        BLUEPRINT_LIMITS.MAX_GAMES_LIFETIME,
      );

      tx.update(playerRef, {
        bestScore: nextBestScore,
        dailyBestScore: existingDailyScore,
        totalSolved: nextTotalSolved,
        bestStreak: nextBestStreak,
        gamesPlayed: nextGamesPlayed,
        updatedAt: serverTimestamp(),
      });

      const updatedProfile: PlayerProfile = {
        ...current,
        bestScore: nextBestScore,
        dailyBestScore: existingDailyScore,
        totalSolved: nextTotalSolved,
        bestStreak: nextBestStreak,
        gamesPlayed: nextGamesPlayed,
      };

      return { savedDaily, alreadyCompletedDaily, updatedProfile };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${RUNS_COLLECTION}/${runId}`);
  }
}

export function subscribeGlobalLeaderboard(
  onData: (players: PlayerProfile[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, PLAYERS_COLLECTION),
    where('visibility', '==', 'public'),
    orderBy('bestScore', 'desc'),
    limit(50),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs
        .map((d) => d.data() as PlayerProfile)
        .filter((p) => p.gamesPlayed > 0 || p.bestScore > 0);
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, PLAYERS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeDailyLeaderboard(
  dateKey: string,
  onData: (entries: DailyCompletionRecord[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, DAILY_COLLECTION),
    where('visibility', '==', 'public'),
    where('dateKey', '==', dateKey),
    orderBy('score', 'desc'),
    limit(50),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as DailyCompletionRecord);
      rows.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.timeMs - b.timeMs));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, DAILY_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function fetchTopRuns(category: CategoryFilter): Promise<GameRunRecord[]> {
  try {
    const constraints = [
      where('visibility', '==', 'public'),
      ...(category !== 'all' ? [where('category', '==', category)] : []),
      orderBy('score', 'desc'),
      limit(30),
    ];
    const q = query(collection(db, RUNS_COLLECTION), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as GameRunRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, RUNS_COLLECTION);
  }
}
