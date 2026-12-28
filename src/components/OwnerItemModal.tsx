import { useState, useEffect, type FormEvent } from 'react';
import {
  Box,
  FileText,
  Flame,
  Gem,
  KeyRound,
  MapPin,
  ScrollText,
  X,
} from 'lucide-react';
import {
  MARKER_COLOR_MAP,
  MARKER_SHAPES,
  resolveMarkerShape,
  type MapCoords,
  type MapItem,
  type MapItemColor,
  type MapItemShape,
  type MapItemType,
  type PlacementStyle,
} from '../types/map';
import type { UpsertMapItemInput } from '../services/mapService';

interface OwnerItemModalProps {
  open: boolean;
  editingItem: MapItem | null;
  pickedCoords: MapCoords | null;
  isSaving: boolean;
  error: string | null;
  onStartPickOnMap: () => void;
  onSave: (input: UpsertMapItemInput, editingId: string | null) => Promise<void>;
  onClose: () => void;
}

const COLOR_OPTIONS: MapItemColor[] = ['amber', 'emerald', 'crimson', 'cobalt', 'violet'];
const SCALE_PRESETS = [0.7, 1.0, 1.6, 2.2];

export function OwnerItemModal({
  open,
  editingItem,
  pickedCoords,
  isSaving,
  error,
  onStartPickOnMap,
  onSave,
  onClose,
}: OwnerItemModalProps) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<MapItemType>('item');
  const [description, setDescription] = useState('');
  const [landmark, setLandmark] = useState('Compass Shrine');
  const [color, setColor] = useState<MapItemColor>('amber');
  const [shape, setShape] = useState<MapItemShape>('paper');
  const [placementStyle, setPlacementStyle] = useState<PlacementStyle>('grounded');
  const [scale, setScale] = useState<number>(1);
  const [x, setX] = useState('0');
  const [y, setY] = useState('4.2');
  const [z, setZ] = useState('0');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLocalError(null);
    if (editingItem) {
      setTitle(editingItem.title);
      setType(editingItem.type);
      setDescription(editingItem.description);
      setLandmark(editingItem.landmark);
      setColor(editingItem.color);
      setShape(resolveMarkerShape(editingItem.type, editingItem.shape));
      setPlacementStyle(editingItem.placementStyle === 'floating' ? 'floating' : 'grounded');
      setScale(typeof editingItem.scale === 'number' ? editingItem.scale : 1);
      setX(String(editingItem.x));
      setY(String(editingItem.y));
      setZ(String(editingItem.z));
    } else if (pickedCoords) {
      setTitle('');
      setType('item');
      setDescription('');
      setLandmark(pickedCoords.landmark);
      setColor('amber');
      setShape('key');
      setPlacementStyle('grounded');
      setScale(1);
      setX(String(pickedCoords.x));
      setY(String(pickedCoords.y));
      setZ(String(pickedCoords.z));
    }
  }, [open, editingItem, pickedCoords]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLocalError(null);
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    if (trimmedTitle.length < 2) {
      setLocalError('Enter a title with at least 2 characters.');
      return;
    }
    if (trimmedDesc.length < 2) {
      setLocalError('Enter a clue or message with at least 2 characters.');
      return;
    }

    const numX = Number(x);
    const numY = Number(y);
    const numZ = Number(z);
    if (!Number.isFinite(numX) || !Number.isFinite(numY) || !Number.isFinite(numZ)) {
      setLocalError('Coordinates must be valid numbers.');
      return;
    }

    await onSave(
      {
        title: trimmedTitle,
        type,
        description: trimmedDesc,
        landmark: landmark.trim() || 'Coastal Trail',
        color,
        shape,
        placementStyle,
        scale,
        x: numX,
        y: numY,
        z: numZ,
      },
      editingItem ? editingItem.id : null,
    );
  }

  return (
    <aside
      aria-label={editingItem ? 'Edit map marker' : 'Add map item or hint'}
      className="pointer-events-auto fixed right-4 top-16 bottom-20 z-40 flex w-[min(370px,calc(100vw-2rem))] flex-col rounded-xl border border-[#18211D]/15 bg-[#FAF8F3]/98 text-[#18211D] shadow-[0_24px_60px_-16px_rgba(12,26,22,0.4)]"
    >
      <div className="flex items-center justify-between border-b border-[#18211D]/10 px-5 py-4">
        <div>
          <h2 className="font-display text-lg font-semibold leading-tight">
            {editingItem ? 'Edit Marker' : 'Add Item or Hint'}
          </h2>
          <p className="mt-0.5 text-xs text-[#4C5852]">Owner only — saved live online</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4C5852] transition-colors hover:bg-[#18211D]/8 hover:text-[#18211D]"
          aria-label="Close editor"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-1 flex-col overflow-y-auto px-5 py-4">
        <div className="space-y-4">
          {/* Type segmented toggle */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#3D4742]">Marker type</label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#18211D]/8 p-1">
              {(['item', 'hint'] as MapItemType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    type === t
                      ? 'bg-[#FAF8F3] text-[#18211D] shadow-sm'
                      : 'text-[#4C5852] hover:text-[#18211D]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="pin-title" className="mb-1.5 block text-xs font-medium text-[#3D4742]">
              Title
            </label>
            <input
              id="pin-title"
              type="text"
              maxLength={64}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Old Lantern Key"
              className="w-full rounded-lg border border-[#18211D]/20 bg-white px-3 py-2 text-sm text-[#18211D] placeholder:text-[#7A857F] focus:border-[#B86B1A] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pin-desc" className="mb-1.5 block text-xs font-medium text-[#3D4742]">
              Clue or discovery message
            </label>
            <textarea
              id="pin-desc"
              rows={3}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What players read when they inspect or find this marker..."
              className="w-full resize-none rounded-lg border border-[#18211D]/20 bg-white px-3 py-2 text-sm leading-relaxed text-[#18211D] placeholder:text-[#7A857F] focus:border-[#B86B1A] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pin-landmark" className="mb-1.5 block text-xs font-medium text-[#3D4742]">
              Zone label
            </label>
            <input
              id="pin-landmark"
              type="text"
              maxLength={48}
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              className="w-full rounded-lg border border-[#18211D]/20 bg-white px-3 py-2 text-sm text-[#18211D] focus:border-[#B86B1A] focus:outline-none"
            />
          </div>

          {/* Beacon Color Swatches */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#3D4742]">Beacon color</label>
            <div className="flex items-center gap-2">
              {COLOR_OPTIONS.map((opt) => {
                const info = MARKER_COLOR_MAP[opt];
                const active = color === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setColor(opt)}
                    aria-label={info.label}
                    title={info.label}
                    className={`h-8 w-8 rounded-lg transition-transform ${
                      active ? 'scale-105 ring-2 ring-[#18211D] ring-offset-2 ring-offset-[#FAF8F3]' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: info.hex }}
                  />
                );
              })}
            </div>
          </div>

          {/* 3D Asset Shape */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#3D4742]">3D shape</label>
            <div className="grid grid-cols-3 gap-1.5">
              {MARKER_SHAPES.map((opt) => {
                const active = shape === opt.id;
                const Icon =
                  opt.id === 'paper'
                    ? FileText
                    : opt.id === 'key'
                      ? KeyRound
                      : opt.id === 'scroll'
                        ? ScrollText
                        : opt.id === 'chest'
                          ? Box
                          : opt.id === 'crystal'
                            ? Gem
                            : Flame;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setShape(opt.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#18211D] bg-[#18211D] text-[#FAF8F3]'
                        : 'border-[#18211D]/15 bg-white text-[#3D4742] hover:bg-[#18211D]/6'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Placement Physics Mode */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#3D4742]">
              Physics & placement
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#18211D]/8 p-1">
              {(
                [
                  { id: 'grounded', label: 'Grounded (3D drop)' },
                  { id: 'floating', label: 'Floating beacon' },
                ] as { id: PlacementStyle; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPlacementStyle(opt.id)}
                  className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
                    placementStyle === opt.id
                      ? 'bg-[#FAF8F3] text-[#18211D] shadow-sm'
                      : 'text-[#4C5852] hover:text-[#18211D]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Marker Size */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="pin-scale" className="text-xs font-medium text-[#3D4742]">
                Marker size
              </label>
              <span className="font-mono-nums text-xs font-semibold text-[#18211D]">
                {scale.toFixed(1)}×
              </span>
            </div>
            <input
              id="pin-scale"
              type="range"
              min={0.5}
              max={2.5}
              step={0.1}
              value={scale}
              onChange={(e) => setScale(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#18211D]/15 accent-[#B86B1A]"
            />
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {SCALE_PRESETS.map((preset) => {
                const active = Math.abs(scale - preset) < 0.05;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setScale(preset)}
                    className={`rounded-md border px-2 py-1 font-mono-nums text-[11px] font-semibold transition-colors ${
                      active
                        ? 'border-[#18211D] bg-[#18211D] text-[#FAF8F3]'
                        : 'border-[#18211D]/15 bg-white text-[#3D4742] hover:bg-[#18211D]/6'
                    }`}
                  >
                    {preset.toFixed(1)}×
                  </button>
                );
              })}
            </div>
          </div>

          {/* Coordinates + Re-pick on map */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-[#3D4742]">3D Position (X, Y, Z)</span>
              <button
                type="button"
                onClick={onStartPickOnMap}
                className="flex items-center gap-1 text-xs font-semibold text-[#B86B1A] hover:text-[#965511]"
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>Pick on map</span>
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                step="0.1"
                value={x}
                onChange={(e) => setX(e.target.value)}
                aria-label="X coordinate"
                className="rounded-lg border border-[#18211D]/20 bg-white px-2.5 py-1.5 font-mono-nums text-xs text-[#18211D]"
              />
              <input
                type="number"
                step="0.1"
                value={y}
                onChange={(e) => setY(e.target.value)}
                aria-label="Y elevation"
                className="rounded-lg border border-[#18211D]/20 bg-white px-2.5 py-1.5 font-mono-nums text-xs text-[#18211D]"
              />
              <input
                type="number"
                step="0.1"
                value={z}
                onChange={(e) => setZ(e.target.value)}
                aria-label="Z coordinate"
                className="rounded-lg border border-[#18211D]/20 bg-white px-2.5 py-1.5 font-mono-nums text-xs text-[#18211D]"
              />
            </div>
          </div>

          {(localError || error) && (
            <p className="rounded-lg bg-[#FDEBEB] px-3 py-2 text-xs text-[#942828]">
              {localError || error}
            </p>
          )}
        </div>

        <div className="mt-6 flex items-center gap-2 border-t border-[#18211D]/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#18211D]/20 px-4 py-2 text-sm font-medium text-[#18211D] transition-colors hover:bg-[#18211D]/6"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="flex-1 rounded-lg bg-[#B86B1A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#9E5912] disabled:opacity-55"
          >
            {isSaving ? 'Saving...' : editingItem ? 'Save changes' : 'Place on map'}
          </button>
        </div>
      </form>
    </aside>
  );
}
