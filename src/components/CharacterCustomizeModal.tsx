import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Check, RotateCcw, Sparkles, X } from 'lucide-react';
import { createPlayerAvatarGroup, type PlayerAvatarVisual } from '../three/assets';
import {
  CAPE_STYLE_OPTIONS,
  DEFAULT_APPEARANCE,
  GEM_COLOR_MAP,
  HAIR_COLOR_MAP,
  HAIR_STYLE_OPTIONS,
  HAT_STYLE_OPTIONS,
  MARKER_COLOR_MAP,
  type AvatarAppearance,
  type CapeStyle,
  type ExplorerProfile,
  type GemColor,
  type HairColor,
  type HairStyle,
  type HatStyle,
  type MapItemColor,
} from '../types/map';

interface CharacterCustomizeModalProps {
  open: boolean;
  profile: ExplorerProfile;
  onSave: (nextProfile: ExplorerProfile) => void;
  onClose: () => void;
}

const OUTFIT_COLORS: MapItemColor[] = ['amber', 'emerald', 'crimson', 'cobalt', 'violet'];
const HAIR_COLORS = Object.keys(HAIR_COLOR_MAP) as HairColor[];
const GEM_COLORS = Object.keys(GEM_COLOR_MAP) as GemColor[];

function disposeTree(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.geometry.dispose();
      const disposeMat = (mat: THREE.Material) => {
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        if (std.bumpMap) std.bumpMap.dispose();
        if (std.emissiveMap) std.emissiveMap.dispose();
        mat.dispose();
      };
      if (Array.isArray(m.material)) m.material.forEach(disposeMat);
      else disposeMat(m.material);
    }
  });
}

export function CharacterCustomizeModal({
  open,
  profile,
  onSave,
  onClose,
}: CharacterCustomizeModalProps) {
  const [color, setColor] = useState<MapItemColor>(profile.color);
  const [appearance, setAppearance] = useState<AvatarAppearance>({
    ...DEFAULT_APPEARANCE,
    ...(profile.appearance ?? {}),
  });

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const avatarSlotRef = useRef<THREE.Group | null>(null);
  const previewVisualRef = useRef<PlayerAvatarVisual | null>(null);
  const spinYawRef = useRef(0.28);
  const dragStateRef = useRef<{ active: boolean; lastX: number; autoPauseUntil: number }>({
    active: false,
    lastX: 0,
    autoPauseUntil: 0,
  });

  // Sync draft state whenever modal opens
  useEffect(() => {
    if (!open) return;
    setColor(profile.color);
    setAppearance({ ...DEFAULT_APPEARANCE, ...(profile.appearance ?? {}) });
    spinYawRef.current = 0.28;
  }, [open, profile]);

  // Mount live Three.js preview viewport while modal is open
  useEffect(() => {
    if (!open) return;
    const host = canvasHostRef.current;
    if (!host) return;

    const width = host.clientWidth || 300;
    const height = host.clientHeight || 260;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.2, 40);
    camera.position.set(0, 1.38, 4.35);
    camera.lookAt(0, 1.08, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    host.appendChild(renderer.domElement);

    // Three-point twilight studio lighting matching Vanguard Map mood
    scene.add(new THREE.HemisphereLight(0x9bc2f0, 0x262e3d, 1.15));
    const keyLight = new THREE.DirectionalLight(0xffdfb8, 2.0);
    keyLight.position.set(3.2, 4.8, 4.0);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x69d8ff, 1.25);
    rimLight.position.set(-3.5, 3.0, -2.5);
    scene.add(rimLight);

    // Subtle glowing pedestal turntable disc
    const baseGeo = new THREE.CylinderGeometry(0.92, 1.05, 0.14, 32);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x203147,
      roughness: 0.42,
      metalness: 0.48,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.07;
    scene.add(base);

    const ringGeo = new THREE.TorusGeometry(0.94, 0.025, 8, 40);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x5be3ff,
      emissive: 0x45d8ff,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.005;
    scene.add(ring);

    const slot = new THREE.Group();
    scene.add(slot);
    avatarSlotRef.current = slot;

    // Initial avatar render
    const initialAv = createPlayerAvatarGroup('preview', '', profile.color, null, {
      ...DEFAULT_APPEARANCE,
      ...(profile.appearance ?? {}),
    }, false);
    previewVisualRef.current = initialAv;
    slot.add(initialAv.root);

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.style.touchAction = 'none';

    const onDown = (e: PointerEvent) => {
      dragStateRef.current.active = true;
      dragStateRef.current.lastX = e.clientX;
      dragStateRef.current.autoPauseUntil = performance.now() + 2500;
      dom.style.cursor = 'grabbing';
    };
    const onMove = (e: PointerEvent) => {
      if (!dragStateRef.current.active) return;
      const dx = e.clientX - dragStateRef.current.lastX;
      dragStateRef.current.lastX = e.clientX;
      spinYawRef.current += dx * 0.012;
      dragStateRef.current.autoPauseUntil = performance.now() + 2500;
    };
    const onUp = () => {
      dragStateRef.current.active = false;
      dom.style.cursor = 'grab';
    };
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const handleResize = () => {
      const w = host.clientWidth || 300;
      const h = host.clientHeight || 260;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let raf = 0;
    let disposed = false;
    const timer = new THREE.Timer();
    let elapsed = 0;
    const animate = () => {
      if (disposed) return;
      timer.update();
      const dt = Math.min(timer.getDelta(), 0.05);
      elapsed += dt;
      if (!dragStateRef.current.active && performance.now() > dragStateRef.current.autoPauseUntil) {
        spinYawRef.current += dt * 0.55;
      }
      slot.rotation.y = spinYawRef.current;
      slot.position.y = Math.sin(elapsed * 2.2) * 0.025;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', handleResize);
      previewVisualRef.current = null;
      avatarSlotRef.current = null;
      disposeTree(scene);
      renderer.dispose();
      if (dom.parentNode === host) host.removeChild(dom);
    };
  }, [open, profile.color, profile.appearance]);

  // Rebuild avatar mesh cleanly whenever draft color or appearance changes
  useEffect(() => {
    if (!open) return;
    const slot = avatarSlotRef.current;
    if (!slot) return;
    while (slot.children.length > 0) {
      const child = slot.children[0];
      slot.remove(child);
      disposeTree(child);
    }
    const nextAv = createPlayerAvatarGroup('preview', '', color, null, appearance, false);
    previewVisualRef.current = nextAv;
    slot.add(nextAv.root);
  }, [open, color, appearance]);

  if (!open) return null;

  const setField = <K extends keyof AvatarAppearance>(key: K, value: AvatarAppearance[K]) => {
    setAppearance((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Customize Character"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#0B1524]/70 p-3 sm:p-5"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#18211D]/15 bg-[#FAF8F3] text-[#18211D] shadow-2xl md:flex-row">
        {/* Left Live 3D Character Preview */}
        <div className="relative flex w-full shrink-0 flex-col items-center justify-between bg-gradient-to-b from-[#1A2F4A] via-[#132238] to-[#0E1929] p-4 md:w-[300px]">
          <div className="flex w-full items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#BFE9FF]">
              <Sparkles className="h-3.5 w-3.5 text-[#5BE3FF]" />
              <span>Live Preview</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setColor('amber');
                setAppearance({ ...DEFAULT_APPEARANCE });
                spinYawRef.current = 0.28;
              }}
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-[11px] font-medium text-white/90 hover:bg-white/20"
              title="Reset to default look"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          </div>

          <div
            ref={canvasHostRef}
            className="h-[220px] w-full md:h-[310px]"
            aria-label="Rotating 3D character preview"
          />

          <p className="text-[11px] text-[#9CC0DE]">
            Drag to rotate · Synced live with other players
          </p>
        </div>

        {/* Right Customization Controls */}
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-[#18211D]/10 px-5 py-3.5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#18211D]">
                Character Style
              </h2>
              <p className="text-xs text-[#54615B]">
                Customize your Vanguard Map explorer outfit & accessories.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4C5852] hover:bg-[#18211D]/8 hover:text-[#18211D]"
              aria-label="Close character customizer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {/* Outfit Color */}
            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#54615B]">
                Coat Color
              </h3>
              <div className="flex flex-wrap gap-2">
                {OUTFIT_COLORS.map((c) => {
                  const meta = MARKER_COLOR_MAP[c];
                  const active = color === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#18211D] bg-[#18211D] text-white'
                          : 'border-[#18211D]/14 bg-white text-[#18211D] hover:bg-[#F2EFE7]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full ring-1 ring-black/20"
                        style={{ backgroundColor: meta.hex }}
                      />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Hairstyle */}
            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#54615B]">
                Hairstyle
              </h3>
              <div className="flex flex-wrap gap-2">
                {HAIR_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setField('hairStyle', opt.id as HairStyle)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      appearance.hairStyle === opt.id
                        ? 'border-[#B86B1A] bg-[#B86B1A] text-white'
                        : 'border-[#18211D]/14 bg-white text-[#18211D] hover:bg-[#F2EFE7]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Hair Color */}
            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#54615B]">
                Hair Color
              </h3>
              <div className="flex flex-wrap gap-2">
                {HAIR_COLORS.map((hc) => {
                  const meta = HAIR_COLOR_MAP[hc];
                  const active = appearance.hairColor === hc;
                  return (
                    <button
                      key={hc}
                      type="button"
                      onClick={() => setField('hairColor', hc)}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#18211D] bg-[#18211D] text-white'
                          : 'border-[#18211D]/14 bg-white text-[#18211D] hover:bg-[#F2EFE7]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full ring-1 ring-black/25"
                        style={{ backgroundColor: meta.hex }}
                      />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Headgear */}
            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#54615B]">
                Headgear
              </h3>
              <div className="flex flex-wrap gap-2">
                {HAT_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setField('hatStyle', opt.id as HatStyle)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      appearance.hatStyle === opt.id
                        ? 'border-[#B86B1A] bg-[#B86B1A] text-white'
                        : 'border-[#18211D]/14 bg-white text-[#18211D] hover:bg-[#F2EFE7]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Cape / Scarf */}
            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#54615B]">
                Cape & Scarf
              </h3>
              <div className="flex flex-wrap gap-2">
                {CAPE_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setField('capeStyle', opt.id as CapeStyle)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      appearance.capeStyle === opt.id
                        ? 'border-[#B86B1A] bg-[#B86B1A] text-white'
                        : 'border-[#18211D]/14 bg-white text-[#18211D] hover:bg-[#F2EFE7]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Vision Gem & Eye Color */}
            <section>
              <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#54615B]">
                Vision Gem & Eyes
              </h3>
              <div className="flex flex-wrap gap-2">
                {GEM_COLORS.map((gc) => {
                  const meta = GEM_COLOR_MAP[gc];
                  const active = appearance.gemColor === gc;
                  return (
                    <button
                      key={gc}
                      type="button"
                      onClick={() => setField('gemColor', gc)}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#18211D] bg-[#18211D] text-white'
                          : 'border-[#18211D]/14 bg-white text-[#18211D] hover:bg-[#F2EFE7]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full ring-1 ring-black/20"
                        style={{ backgroundColor: meta.hex }}
                      />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#18211D]/10 bg-[#F4F1EA] px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#18211D]/18 px-4 py-2 text-xs font-semibold text-[#18211D] hover:bg-[#18211D]/6"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onSave({ ...profile, color, appearance })}
              className="flex items-center gap-1.5 rounded-xl bg-[#0F7B55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B6243]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Save Look</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
