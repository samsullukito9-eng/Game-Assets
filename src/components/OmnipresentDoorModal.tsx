import { useMemo } from 'react';
import { Compass, MapPin, Sparkles, X } from 'lucide-react';
import { PORTAL_DESTINATIONS } from '../three/terrain';
import { MARKER_COLOR_MAP, type MapItem, type PortalDestination } from '../types/map';

interface OmnipresentDoorModalProps {
  open: boolean;
  items: MapItem[];
  claimedItemIds: Set<string>;
  onTeleport: (dest: { x: number; z: number; yaw?: number; label: string }) => void;
  onClose: () => void;
}

export function OmnipresentDoorModal({
  open,
  items,
  claimedItemIds,
  onTeleport,
  onClose,
}: OmnipresentDoorModalProps) {
  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const aClaimed = claimedItemIds.has(a.id) ? 1 : 0;
      const bClaimed = claimedItemIds.has(b.id) ? 1 : 0;
      if (aClaimed !== bClaimed) return aClaimed - bClaimed;
      return a.title.localeCompare(b.title);
    });
  }, [items, claimedItemIds]);

  if (!open) return null;

  const handleSelectDistrict = (dest: PortalDestination) => {
    onTeleport({ x: dest.x, z: dest.z, yaw: dest.yaw, label: dest.name });
    onClose();
  };

  const handleSelectItem = (item: MapItem) => {
    onTeleport({
      x: item.x,
      z: item.z + 3.4,
      yaw: 0,
      label: item.title,
    });
    onClose();
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#081520]/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="omnipresent-door-title"
    >
      <div className="flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#6AE8FF]/45 bg-[#0D1E2B] text-[#E6FAFF] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#6AE8FF]/20 bg-[#102738] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#6AE8FF]/45 bg-[#15364D] text-[#7CEBFF]">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2
                id="omnipresent-door-title"
                className="font-display text-base font-semibold tracking-tight text-[#E8FCFF]"
              >
                Omnipresent Door
              </h2>
              <p className="text-[11px] text-[#90C5D8]">
                Step through to any district, house, or placed marker in Nexus 2055.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#6AE8FF]/25 text-[#9EDDF0] transition-colors hover:bg-[#193B54] hover:text-white"
            aria-label="Close Omnipresent Door"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-5 py-4 space-y-5">
          {/* Districts & Landmarks */}
          <section>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#F2C66D]">
              <Compass className="h-3.5 w-3.5" />
              <span>Town Districts &amp; Landmarks</span>
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {PORTAL_DESTINATIONS.map((dest) => (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => handleSelectDistrict(dest)}
                  className="group flex flex-col items-start rounded-xl border border-[#6AE8FF]/20 bg-[#132B3C] px-3.5 py-2.5 text-left transition-colors hover:border-[#6AE8FF]/70 hover:bg-[#193A51]"
                >
                  <span className="text-xs font-semibold text-[#EAFBFF] group-hover:text-[#7CEBFF]">
                    {dest.name}
                  </span>
                  <span className="mt-0.5 text-[11px] text-[#8FB9C9]">{dest.district}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Active Map Markers / Hints */}
          {sortedItems.length > 0 && (
            <section>
              <h3 className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#7CEBFF]">
                <MapPin className="h-3.5 w-3.5" />
                <span>Jump to Map Items &amp; Hints ({sortedItems.length})</span>
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {sortedItems.map((item) => {
                  const claimed = claimedItemIds.has(item.id);
                  const swatch = MARKER_COLOR_MAP[item.color];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#6AE8FF]/18 bg-[#112635] px-3.5 py-2.5 text-left transition-colors hover:border-[#F2C66D]/60 hover:bg-[#183447]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: swatch.hex }}
                          />
                          <span className="truncate text-xs font-semibold text-[#EAFBFF]">
                            {item.title}
                          </span>
                        </div>
                        <span className="mt-0.5 block truncate text-[11px] text-[#8FB9C9]">
                          {item.landmark}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                          claimed
                            ? 'bg-white/10 text-[#9CB7C2]'
                            : 'bg-[#12855C]/30 text-[#7EF2C3]'
                        }`}
                      >
                        {claimed ? 'Claimed' : 'Open'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#6AE8FF]/20 bg-[#0A1824] px-5 py-2.5 text-[11px] text-[#84B3C4]">
          <span>Portal linked across all Nexus 2055 sectors</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#6AE8FF]/25 px-3 py-1 font-semibold text-[#D6F6FF] hover:bg-[#16344A]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
