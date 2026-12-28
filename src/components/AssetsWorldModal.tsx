import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  Box,
  Check,
  Globe,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  CURATED_POLYFORK_ASSETS,
  searchPolyforkCatalog,
  type PolyforkAssetItem,
} from '../three/polyforkCatalog';

export interface RuntimePropInfo {
  id: string;
  name: string;
  height: number;
  x: number;
  z: number;
}

export interface RuntimeAssetApi {
  loadVrmFile: (file: File) => Promise<string>;
  clearVrm: () => void;
  addGlbPropFile: (file: File, targetHeight: number) => Promise<RuntimePropInfo>;
  addGlbPropUrl: (url: string, name: string, targetHeight: number) => Promise<RuntimePropInfo>;
  removeGlbProp: (id: string) => void;
  clearGlbProps: () => void;
}

interface AssetsWorldModalProps {
  open: boolean;
  activeVrmName: string | null;
  placedProps: RuntimePropInfo[];
  animeShadingMode: 'vibrant' | 'soft';
  onChangeAnimeShading: (mode: 'vibrant' | 'soft') => void;
  onUploadVrm: (file: File) => Promise<void>;
  onResetVrm: () => void;
  onUploadProp: (file: File, heightMeters: number) => Promise<void>;
  onSpawnPolyforkAsset: (asset: PolyforkAssetItem, overrideHeight?: number) => Promise<void>;
  onRemoveProp: (id: string) => void;
  onClearProps: () => void;
  onClose: () => void;
}

const PROP_SCALE_OPTIONS = [
  { label: 'Small (1m)', value: 1.0 },
  { label: 'Medium (2m)', value: 2.0 },
  { label: 'Large (4m)', value: 4.0 },
];

export function AssetsWorldModal({
  open,
  activeVrmName,
  placedProps,
  animeShadingMode,
  onChangeAnimeShading,
  onUploadVrm,
  onResetVrm,
  onUploadProp,
  onSpawnPolyforkAsset,
  onRemoveProp,
  onClearProps,
  onClose,
}: AssetsWorldModalProps) {
  const vrmInputRef = useRef<HTMLInputElement | null>(null);
  const propInputRef = useRef<HTMLInputElement | null>(null);
  const [propScale, setPropScale] = useState<number>(2.0);
  const [isDragging, setIsDragging] = useState(false);
  const [loadingText, setLoadingText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [polyQuery, setPolyQuery] = useState('');
  const [polyResults, setPolyResults] = useState<PolyforkAssetItem[]>(CURATED_POLYFORK_ASSETS);
  const [searchingPoly, setSearchingPoly] = useState(false);
  const [spawningId, setSpawningId] = useState<string | null>(null);

  if (!open) return null;

  const handlePolySearch = async (e?: FormEvent) => {
    e?.preventDefault();
    setErrorText(null);
    setSearchingPoly(true);
    try {
      const next = await searchPolyforkCatalog(polyQuery);
      setPolyResults(next);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : 'Unable to reach polyfork.dev catalog.');
    } finally {
      setSearchingPoly(false);
    }
  };

  const handleSpawnPoly = async (asset: PolyforkAssetItem) => {
    setErrorText(null);
    setSpawningId(asset.id);
    try {
      await onSpawnPolyforkAsset(asset);
    } catch (err) {
      setErrorText(err instanceof Error ? err.message : `Unable to load ${asset.title} from polyfork.dev.`);
    } finally {
      setSpawningId(null);
    }
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorText(null);
    for (const file of Array.from(files)) {
      const lower = file.name.toLowerCase();
      try {
        if (lower.endsWith('.vrm')) {
          setLoadingText(`Loading ${file.name}...`);
          await onUploadVrm(file);
        } else if (lower.endsWith('.glb') || lower.endsWith('.gltf')) {
          setLoadingText(`Placing ${file.name}...`);
          await onUploadProp(file, propScale);
        } else {
          setErrorText(`Unsupported file "${file.name}". Drop a .vrm character or .glb / .gltf prop.`);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to parse 3D file.';
        setErrorText(msg);
      } finally {
        setLoadingText(null);
      }
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    void handleFiles(e.dataTransfer.files);
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="assets-world-title"
        onClick={(e) => e.stopPropagation()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#18211D]/15 bg-[#FAF8F3] text-[#18211D] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#18211D]/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F7B55]/12 text-[#0F7B55]">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <h2 id="assets-world-title" className="font-display text-base font-semibold">
                Assets / World
              </h2>
              <p className="text-xs text-[#4C5852]">
                Import runtime .vrm avatars & .glb props or tune cel shading
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4C5852] transition-colors hover:bg-[#18211D]/8 hover:text-[#18211D]"
            aria-label="Close Assets / World"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Drag-and-Drop Zone */}
          <div
            className={`rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
              isDragging
                ? 'border-[#0F7B55] bg-[#0F7B55]/10'
                : 'border-[#18211D]/20 bg-white/75'
            }`}
          >
            <Upload className="mx-auto h-6 w-6 text-[#0F7B55]" />
            <p className="mt-2 text-xs font-semibold text-[#18211D]">
              Drag & drop <span className="text-[#0F7B55]">.vrm</span> characters or{' '}
              <span className="text-[#B86B1A]">.glb / .gltf</span> environment props here
            </p>
            <p className="mt-1 text-[11px] text-[#5D6B64]">
              Compatible with VRM 0.x/1.0, Kenney, Quaternius & OpenSource3DAssets GLB models
            </p>
            {loadingText && (
              <p className="mt-2 text-xs font-semibold text-[#0F7B55]">{loadingText}</p>
            )}
            {errorText && (
              <p className="mt-2 rounded-lg bg-[#A12C2C]/10 px-3 py-1.5 text-xs font-medium text-[#A12C2C]">
                {errorText}
              </p>
            )}
          </div>

          {/* Polyfork.dev Zero-Download CDN Browser */}
          <section className="rounded-xl border border-[#0F7B55]/25 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#0F7B55]" />
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#0F7B55]">
                  Polyfork.dev CDN Assets (No Download)
                </h3>
              </div>
              {polyQuery.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setPolyQuery('');
                    setPolyResults(CURATED_POLYFORK_ASSETS);
                  }}
                  className="text-[11px] font-semibold text-[#4C5852] hover:text-[#18211D]"
                >
                  Curated Best
                </button>
              )}
            </div>
            <form onSubmit={(e) => void handlePolySearch(e)} className="mt-2.5 flex gap-1.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5D6B64]" />
                <input
                  type="text"
                  value={polyQuery}
                  onChange={(e) => setPolyQuery(e.target.value)}
                  placeholder="Search polyfork.dev (e.g. sakura, torii, shrine, arcade)..."
                  className="w-full rounded-lg border border-[#18211D]/15 bg-[#FAF8F3] py-1.5 pl-8 pr-2.5 text-xs text-[#18211D] placeholder:text-[#738079] focus:border-[#0F7B55] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={searchingPoly}
                className="rounded-lg bg-[#18211D] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#293630] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {searchingPoly ? 'Searching...' : 'Search'}
              </button>
            </form>
            <div className="mt-2.5 max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
              {polyResults.length === 0 ? (
                <p className="py-3 text-center text-xs text-[#5D6B64]">
                  No free Polyfork GLBs matched that query. Try "lantern", "crystal", or "tokyo".
                </p>
              ) : (
                polyResults.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#18211D]/10 bg-[#FAF8F3] px-2.5 py-1.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#18211D]">{asset.title}</p>
                      <p className="text-[11px] text-[#5D6B64] tabular-nums">
                        {asset.category} · {asset.triangles.toLocaleString()} tris · {asset.defaultHeight}m
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={spawningId === asset.id}
                      onClick={() => void handleSpawnPoly(asset)}
                      className="flex items-center gap-1 rounded-lg bg-[#0F7B55] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#0B6243] disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-3 w-3" />
                      <span>{spawningId === asset.id ? 'Loading...' : 'Spawn'}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Character Override Section */}
          <section className="rounded-xl border border-[#18211D]/12 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-[#0F7B55]" />
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#4C5852]">
                  Character Model (.vrm)
                </h3>
              </div>
              {activeVrmName && (
                <button
                  type="button"
                  onClick={onResetVrm}
                  className="flex items-center gap-1 rounded-lg border border-[#18211D]/15 px-2.5 py-1 text-[11px] font-semibold text-[#18211D] hover:bg-[#18211D]/6 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset Default</span>
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs text-[#3D4742]">
              Active:{' '}
              <span className="font-semibold text-[#18211D]">
                {activeVrmName ?? 'Stylized Explorer (Built-in Fallback)'}
              </span>
            </p>
            <div className="mt-3 flex items-center gap-2">
              <input
                ref={vrmInputRef}
                type="file"
                accept=".vrm"
                className="hidden"
                onChange={(e) => {
                  void handleFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => vrmInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg bg-[#0F7B55] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B6243] whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload .vrm Character</span>
              </button>
            </div>
          </section>

          {/* Environment Prop Dropper Section */}
          <section className="rounded-xl border border-[#18211D]/12 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Box className="h-4 w-4 text-[#B86B1A]" />
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#4C5852]">
                  Scene Props (.glb / .gltf)
                </h3>
              </div>
              {placedProps.length > 0 && (
                <button
                  type="button"
                  onClick={onClearProps}
                  className="flex items-center gap-1 rounded-lg border border-[#B83232]/25 px-2.5 py-1 text-[11px] font-semibold text-[#B83232] hover:bg-[#B83232]/8 whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear All</span>
                </button>
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#5D6B64]">Import scale:</span>
              {PROP_SCALE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPropScale(opt.value)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    propScale === opt.value
                      ? 'bg-[#B86B1A] text-white'
                      : 'border border-[#18211D]/12 bg-[#FAF8F3] text-[#18211D] hover:bg-[#18211D]/6'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <input
                ref={propInputRef}
                type="file"
                accept=".glb,.gltf"
                multiple
                className="hidden"
                onChange={(e) => {
                  void handleFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => propInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg bg-[#B86B1A] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#9E5912] whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Drop .glb Prop Ahead</span>
              </button>
            </div>

            {placedProps.length > 0 && (
              <ul className="mt-3 max-h-32 space-y-1.5 overflow-y-auto border-t border-[#18211D]/10 pt-2.5">
                {placedProps.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF8F3] px-2.5 py-1.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#18211D]">{p.name}</p>
                      <p className="text-[11px] text-[#5D6B64] tabular-nums">
                        {p.height}m · ({p.x.toFixed(1)}, {p.z.toFixed(1)})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveProp(p.id)}
                      className="rounded-md p-1 text-[#5D6B64] hover:bg-[#B83232]/10 hover:text-[#B83232]"
                      aria-label={`Remove ${p.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Anime Shading Look Toggle */}
          <section className="rounded-xl border border-[#18211D]/12 bg-white p-3.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#0F7B55]" />
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#4C5852]">
                Anime Cel & Fresnel Lighting
              </h3>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeAnimeShading('vibrant')}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  animeShadingMode === 'vibrant'
                    ? 'border-[#0F7B55] bg-[#0F7B55]/10 text-[#0F7B55]'
                    : 'border-[#18211D]/12 text-[#3D4742] hover:bg-[#18211D]/5'
                }`}
              >
                {animeShadingMode === 'vibrant' && <Check className="h-3.5 w-3.5" />}
                <span>Vibrant Anime RPG</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeAnimeShading('soft')}
                className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  animeShadingMode === 'soft'
                    ? 'border-[#0F7B55] bg-[#0F7B55]/10 text-[#0F7B55]'
                    : 'border-[#18211D]/12 text-[#3D4742] hover:bg-[#18211D]/5'
                }`}
              >
                {animeShadingMode === 'soft' && <Check className="h-3.5 w-3.5" />}
                <span>Soft Twilight</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
