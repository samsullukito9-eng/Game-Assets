export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER' | 'LEADERBOARD';

export type GameMode = 'classic' | 'daily' | 'sprint';

export type RiddleCategory = 'wordplay' | 'logic' | 'nature' | 'lateral';

export type CategoryFilter = 'all' | RiddleCategory;

export type RiddleDifficulty = 'easy' | 'medium' | 'hard' | 'master';

export type AvatarColor = 'amber' | 'emerald' | 'crimson' | 'slate' | 'cobalt' | 'plum';

export interface Riddle {
  id: string;
  category: RiddleCategory;
  difficulty: RiddleDifficulty;
  prompt: string;
  answer: string;
  aliases: string[];
  hint: string;
  explanation: string;
}

export interface PlayerProfile {
  uid: string;
  displayName: string;
  avatarColor: AvatarColor;
  visibility: 'public';
  bestScore: number;
  dailyBestScore: number;
  totalSolved: number;
  bestStreak: number;
  gamesPlayed: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GameRunRecord {
  id: string;
  uid: string;
  displayName: string;
  avatarColor: AvatarColor;
  visibility: 'public';
  mode: GameMode;
  category: CategoryFilter;
  dateKey: string;
  score: number;
  solvedCount: number;
  totalRiddles: number;
  bestStreak: number;
  hintsUsed: number;
  timeMs: number;
  createdAt?: unknown;
}

export interface DailyCompletionRecord {
  uid: string;
  displayName: string;
  avatarColor: AvatarColor;
  visibility: 'public';
  dateKey: string;
  score: number;
  solvedCount: number;
  totalRiddles: number;
  hintsUsed: number;
  timeMs: number;
  createdAt?: unknown;
}

export interface RoundResult {
  riddle: Riddle;
  solved: boolean;
  pointsEarned: number;
  hintsUsed: number;
  guessesUsed: number;
  elapsedMs: number;
  submittedAnswer: string;
}

export interface CompletedRunSummary {
  mode: GameMode;
  category: CategoryFilter;
  dateKey: string;
  score: number;
  solvedCount: number;
  totalRiddles: number;
  bestStreak: number;
  hintsUsed: number;
  timeMs: number;
  rounds: RoundResult[];
}
