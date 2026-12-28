import { RotateCcw, X } from 'lucide-react';
import type { DiscoveryLog } from '../types/map';

interface DiscoveryLogDrawerProps {
  open: boolean;
  logs: DiscoveryLog[];
  isOwner: boolean;
  isResetting: boolean;
  onResetClaims: () => void;
  onClose: () => void;
  onJumpToItem: (itemId: string) => void;
}

function formatLogTime(ms: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function DiscoveryLogDrawer({
  open,
  logs,
  isOwner,
  isResetting,
  onResetClaims,
  onClose,
  onJumpToItem,
}: DiscoveryLogDrawerProps) {
  if (!open) return null;

  return (
    <aside
      aria-label="Permanent discovery log"
      className="pointer-events-auto fixed right-4 top-16 bottom-20 z-30 flex w-[min(360px,calc(100vw-2rem))] flex-col rounded-xl border border-[#18211D]/15 bg-[#FAF8F3]/96 text-[#18211D] shadow-[0_20px_50px_-16px_rgba(12,26,22,0.34)]"
    >
      <div className="flex items-center justify-between border-b border-[#18211D]/10 px-5 py-4">
        <div>
          <h2 className="font-display text-lg font-semibold leading-tight">Discovery Log</h2>
          <p className="mt-0.5 text-xs text-[#4C5852] tabular-nums">
            {logs.length} permanent {logs.length === 1 ? 'record' : 'records'} online
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4C5852] transition-colors hover:bg-[#18211D]/8 hover:text-[#18211D]"
          aria-label="Close discovery log"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-3">
        {logs.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-[#18211D]">No discoveries recorded yet</p>
            <p className="mt-1 text-xs leading-relaxed text-[#4C5852]">
              Click any item or hint beacon on the 3D island and mark it as found to create the first permanent entry.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#18211D]/10">
            {logs.map((entry) => (
              <li key={entry.id} className="py-3">
                <button
                  type="button"
                  onClick={() => onJumpToItem(entry.itemId)}
                  className="w-full text-left transition-opacity hover:opacity-80"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-sm font-semibold text-[#18211D]">
                      {entry.finderName}
                    </span>
                    <span className="shrink-0 font-mono-nums text-xs text-[#5B6761]">
                      {formatLogTime(entry.createdAtMs)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#3D4742]">
                    Found <span className="font-medium text-[#18211D]">{entry.itemTitle}</span>
                    {' · '}
                    <span className="capitalize">{entry.itemType}</span>
                    {' · '}
                    <span>{entry.landmark}</span>
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {isOwner && logs.length > 0 && (
        <div className="border-t border-[#18211D]/10 px-5 py-3">
          <button
            type="button"
            disabled={isResetting}
            onClick={onResetClaims}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#B83232]/25 bg-[#FDEBEB] px-3 py-2 text-xs font-semibold text-[#942828] transition-colors hover:bg-[#FAD6D6] disabled:opacity-55"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{isResetting ? 'Resetting claims...' : 'Reset all claims'}</span>
          </button>
        </div>
      )}
    </aside>
  );
}
