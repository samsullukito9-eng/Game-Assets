import type { AvatarColor } from '../types/game';

/**
 * Mirrors constraints in firebase-blueprint.json and firestore.rules verbatim.
 */
export const BLUEPRINT_LIMITS = {
  UID_MAX_LENGTH: 128,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 32,
  DISPLAY_NAME_PATTERN: /^[a-zA-Z0-9 _.'-]+$/,
  DATE_KEY_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  MAX_SCORE: 50000,
  MAX_DAILY_SCORE: 25000,
  MAX_SOLVED_LIFETIME: 100000,
  MAX_STREAK_LIFETIME: 500,
  MAX_GAMES_LIFETIME: 100000,
  MAX_RUN_RIDDLES: 10,
  DAILY_RIDDLE_COUNT: 5,
  MAX_HINTS_PER_RUN: 30,
  MAX_HINTS_PER_DAILY: 15,
  MIN_TIME_MS: 500,
  MAX_TIME_MS: 7200000,
  MAX_DAILY_TIME_MS: 3600000,
} as const;

export const AVATAR_COLORS: readonly AvatarColor[] = [
  'amber',
  'emerald',
  'crimson',
  'slate',
  'cobalt',
  'plum',
] as const;

export const AVATAR_COLOR_STYLES: Record<AvatarColor, { bg: string; text: string; label: string }> = {
  amber: { bg: 'bg-[#C98B1C]', text: 'text-[#121D19]', label: 'Brass' },
  emerald: { bg: 'bg-[#1D7856]', text: 'text-[#F6F3EC]', label: 'Emerald' },
  crimson: { bg: 'bg-[#B13D37]', text: 'text-[#F6F3EC]', label: 'Wax' },
  slate: { bg: 'bg-[#455A5C]', text: 'text-[#F6F3EC]', label: 'Slate' },
  cobalt: { bg: 'bg-[#315D8C]', text: 'text-[#F6F3EC]', label: 'Cobalt' },
  plum: { bg: 'bg-[#6F426B]', text: 'text-[#F6F3EC]', label: 'Plum' },
};

export function getUtcDateKey(date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function sanitizeDisplayName(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/[^a-zA-Z0-9 _.'-]/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX)
    .trim();

  if (cleaned.length < BLUEPRINT_LIMITS.DISPLAY_NAME_MIN) {
    return 'Solver';
  }
  return cleaned;
}

export function validateDisplayName(raw: string): { valid: boolean; message?: string; value: string } {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length < BLUEPRINT_LIMITS.DISPLAY_NAME_MIN) {
    return { valid: false, message: 'Name must be at least 2 characters.', value: trimmed };
  }
  if (trimmed.length > BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) {
    return { valid: false, message: 'Name must be 32 characters or fewer.', value: trimmed };
  }
  if (!BLUEPRINT_LIMITS.DISPLAY_NAME_PATTERN.test(trimmed)) {
    return {
      valid: false,
      message: "Use letters, numbers, spaces, periods, apostrophes, or hyphens.",
      value: trimmed,
    };
  }
  return { valid: true, value: trimmed };
}

export function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function generateRunId(uid: string): string {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `run_${ts}_${rand}_${safeUid}`.slice(0, BLUEPRINT_LIMITS.UID_MAX_LENGTH);
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function pickAvatarColor(seed: string): AvatarColor {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
