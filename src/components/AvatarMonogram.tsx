import { AVATAR_COLOR_STYLES, getInitials } from '../lib/validation';
import type { AvatarColor } from '../types/game';

interface AvatarMonogramProps {
  name: string;
  color: AvatarColor;
  size?: 'sm' | 'md' | 'lg';
}

export function AvatarMonogram({ name, color, size = 'md' }: AvatarMonogramProps) {
  const palette = AVATAR_COLOR_STYLES[color] ?? AVATAR_COLOR_STYLES.amber;
  const dims =
    size === 'sm'
      ? 'w-7 h-7 text-[11px]'
      : size === 'lg'
        ? 'w-11 h-11 text-sm'
        : 'w-9 h-9 text-xs';

  return (
    <span
      className={`${dims} ${palette.bg} ${palette.text} rounded-full inline-flex items-center justify-center font-mono font-semibold tracking-tight shrink-0 select-none`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}
