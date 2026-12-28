import { Lock, X } from 'lucide-react';
import type { DiscoveryLog, MapItem } from '../types/map';

interface ItemsListDrawerProps {
  open: boolean;
  items: MapItem[];
  claimsByItemId: Map<string, DiscoveryLog>;
  selectedItemId: string | null;
  onSelect: (item: MapItem) => void;
  onClose: () => void;
}

export function ItemsListDrawer({
  open,
  items,
  claimsByItemId,
  selectedItemId,
  onSelect,
  onClose,
}: ItemsListDrawerProps) {
  if (!open) return null;

  const claimedCount = items.filter((it) => claimsByItemId.has(it.id)).length;

  return (
    <aside
      aria-label="Map items and hints list"
      className="pointer-events-auto fixed left-4 top-16 bottom-20 z-30 flex w-[min(320px,calc(100vw-2rem))] flex-col rounded-xl border border-[#18211D]/15 bg-[#FAF8F3]/96 text-[#18211D] shadow-[0_20px_50px_-16px_rgba(12,26,22,0.34)]"
    >
      <div className="flex items-center justify-between border-b border-[#18211D]/10 px-5 py-4">
        <div>
          <h2 className="font-display text-lg font-semibold leading-tight">Map Markers</h2>
          <p className="mt-0.5 text-xs text-[#4C5852] tabular-nums">
            {claimedCount} of {items.length} claimed
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4C5852] transition-colors hover:bg-[#18211D]/8 hover:text-[#18211D]"
          aria-label="Close markers list"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-2">
        {items.length === 0 ? (
          <p className="px-2 py-8 text-center text-xs text-[#4C5852]">
            No markers placed on the island yet.
          </p>
        ) : (
          <ul className="divide-y divide-[#18211D]/10">
            {items.map((item) => {
              const claim = claimsByItemId.get(item.id);
              const active = item.id === selectedItemId;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(item)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-left transition-colors ${
                      active ? 'bg-[#B86B1A]/12' : 'hover:bg-[#18211D]/5'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#18211D]">{item.title}</p>
                      <p className="mt-0.5 truncate text-xs text-[#4C5852]">
                        {item.type === 'item' ? 'Item' : 'Hint'} · {item.landmark}
                        {claim ? ` · Claimed by ${claim.finderName}` : ' · Available'}
                      </p>
                    </div>
                    {claim && (
                      <Lock
                        className="h-3.5 w-3.5 shrink-0 text-[#66726C]"
                        aria-label="Claimed"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
