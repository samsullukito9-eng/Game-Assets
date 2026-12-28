import { Check, Compass, Edit3, Lock, Trash2, X } from 'lucide-react';
import { MARKER_COLOR_MAP, type DiscoveryLog, type MapItem } from '../types/map';

interface ItemDetailCardProps {
  item: MapItem;
  claimLog: DiscoveryLog | null;
  currentUid: string | null;
  isOwner: boolean;
  isSignedIn: boolean;
  isSaving: boolean;
  onClaim: (item: MapItem) => void;
  onEdit: (item: MapItem) => void;
  onDelete: (item: MapItem) => void;
  onClose: () => void;
}

export function ItemDetailCard({
  item,
  claimLog,
  currentUid,
  isOwner,
  isSignedIn,
  isSaving,
  onClaim,
  onEdit,
  onDelete,
  onClose,
}: ItemDetailCardProps) {
  const palette = MARKER_COLOR_MAP[item.color] ?? MARKER_COLOR_MAP.amber;
  const isClaimed = Boolean(claimLog);
  const claimedByMe = Boolean(claimLog && currentUid && claimLog.uid === currentUid);

  return (
    <section
      aria-label="Selected map marker details"
      className="pointer-events-auto w-full max-w-md rounded-xl border border-[#18211D]/15 bg-[#FAF8F3]/96 p-5 text-[#18211D] shadow-[0_18px_40px_-14px_rgba(12,26,22,0.34)]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#4C5852]">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: isClaimed ? '#8D999E' : palette.hex }}
              aria-hidden="true"
            />
            <span className="font-medium capitalize text-[#18211D]">
              {item.type === 'item' ? 'Item' : 'Hint'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.landmark}</span>
            <span aria-hidden="true">·</span>
            <span>{isClaimed ? 'Claimed' : 'Available'}</span>
          </div>
          <h2 className="mt-1.5 font-display text-xl font-semibold leading-snug text-[#18211D]">
            {item.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#4C5852] transition-colors hover:bg-[#18211D]/8 hover:text-[#18211D]"
          aria-label="Close marker card"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-[#313B36]">{item.description}</p>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#18211D]/10 pt-3 text-xs text-[#4C5852]">
        <span>
          {item.isPreview
            ? 'Preview pin — publish online as owner to enable claiming'
            : claimLog
              ? `First found by ${claimLog.finderName}`
              : 'Unclaimed — first explorer to claim it wins'}
        </span>
        <span className="font-mono-nums shrink-0">
          {item.x.toFixed(0)}, {item.z.toFixed(0)}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-2">
        {isClaimed ? (
          <div className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#18211D]/10 px-4 py-2.5 text-sm font-semibold text-[#3C4641]">
            {claimedByMe ? (
              <>
                <Check className="h-4 w-4 text-[#0F7B55]" />
                <span>Claimed by you</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4 text-[#5C6661]" />
                <span>Claimed by {claimLog?.finderName}</span>
              </>
            )}
          </div>
        ) : (
          <button
            type="button"
            disabled={isSaving || item.isPreview}
            onClick={() => onClaim(item)}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#B86B1A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#9E5912] disabled:cursor-not-allowed disabled:opacity-55 whitespace-nowrap"
          >
            <Compass className="h-4 w-4" />
            <span>
              {item.isPreview
                ? 'Publish to enable claims'
                : isSaving
                  ? 'Claiming...'
                  : isSignedIn
                    ? 'Claim item'
                    : 'Sign in to claim'}
            </span>
          </button>
        )}

        {isOwner && !item.isPreview && (
          <>
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#18211D]/15 text-[#18211D] transition-colors hover:bg-[#18211D]/8"
              aria-label="Edit marker"
              title="Edit marker"
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(item)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#C43A3A]/25 text-[#A12C2C] transition-colors hover:bg-[#C43A3A]/10"
              aria-label="Delete marker"
              title="Delete marker"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
