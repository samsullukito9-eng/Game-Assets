// Curated stylized anime-RPG & neo-Tokyo .glb world landmarks streamed directly from polyfork.dev CDN.
// Zero local downloads needed; grounded to rolling terrain with anime cel/rim shaders and graceful offline safety.
import * as THREE from 'three';
import { applyAnimeShaderToObject } from './animeShader';
import type { WallBox } from './buildings';
import { CAFE_CENTER_X, CAFE_CENTER_Z } from './cafeCasino';
import { createSafeGLTFLoader } from './customAssetLoader';
import { groundHeightAt } from './terrain';

export interface PolyforkPlacement {
  url: string;
  x: number;
  z: number;
  y?: number;
  yaw?: number;
  targetHeight: number;
  colliderRadius?: number;
  /** Optional symmetric gate pillar offset (so players can walk cleanly under arches/Torii gates) */
  pillarHalfSpan?: number;
  jumpable?: boolean;
  windAmp?: number;
}

const POLYFORK_URL = (id: string) => `https://polyfork.dev/cdn/${id}.glb`;

const POLYFORK_PLACEMENTS: PolyforkPlacement[] = [
  // --- Ceremonial Torii Gates framing the East & West South Sanctuary Hills ---
  {
    url: POLYFORK_URL('torii-gate-402f30'),
    x: 15.8,
    z: 35.8,
    yaw: -1.36,
    targetHeight: 4.5,
    colliderRadius: 0.36,
    pillarHalfSpan: 1.55,
  },
  {
    url: POLYFORK_URL('torii-gate-402f30'),
    x: -15.8,
    z: 35.8,
    yaw: 1.36,
    targetHeight: 4.5,
    colliderRadius: 0.36,
    pillarHalfSpan: 1.55,
  },

  // --- Sakura Cherry Blossom Groves across Meadows, Plaza Parks & Cafe Garden ---
  {
    url: POLYFORK_URL('cherry-blossom-tree-3f7ab7'),
    x: 21.0,
    z: 29.8,
    yaw: 0.4,
    targetHeight: 5.4,
    colliderRadius: 0.45,
    windAmp: 0.1,
  },
  {
    url: POLYFORK_URL('cherry-blossom-tree-3f7ab7'),
    x: -21.0,
    z: 29.8,
    yaw: -0.5,
    targetHeight: 5.4,
    colliderRadius: 0.45,
    windAmp: 0.1,
  },
  {
    url: POLYFORK_URL('cherry-tree-a710a9'),
    x: 31.8,
    z: 42.4,
    yaw: 1.1,
    targetHeight: 5.8,
    colliderRadius: 0.5,
    windAmp: 0.11,
  },
  {
    url: POLYFORK_URL('cherry-tree-a710a9'),
    x: -31.8,
    z: 42.4,
    yaw: -1.1,
    targetHeight: 5.8,
    colliderRadius: 0.5,
    windAmp: 0.11,
  },
  {
    url: POLYFORK_URL('cherry-blossom-tree-3f7ab7'),
    x: 63.5,
    z: 42.5,
    yaw: 0.7,
    targetHeight: 5.5,
    colliderRadius: 0.45,
    windAmp: 0.1,
  },
  {
    url: POLYFORK_URL('cherry-blossom-tree-3f7ab7'),
    x: -64.2,
    z: 44.5,
    yaw: -0.8,
    targetHeight: 5.5,
    colliderRadius: 0.45,
    windAmp: 0.1,
  },
  {
    url: POLYFORK_URL('cherry-tree-a710a9'),
    x: CAFE_CENTER_X - 18.2,
    z: CAFE_CENTER_Z + 11.2,
    yaw: 0.35,
    targetHeight: 5.4,
    colliderRadius: 0.48,
    windAmp: 0.1,
  },
  {
    url: POLYFORK_URL('cherry-blossom-tree-3f7ab7'),
    x: -44.5,
    z: 6.2,
    yaw: 2.1,
    targetHeight: 4.9,
    colliderRadius: 0.42,
    windAmp: 0.1,
  },

  // --- East & West Rolling Meadow Landmark Pavilions ---
  {
    url: POLYFORK_URL('japanese-garden-teahouse-pavilion-c85692'),
    x: 56.0,
    z: 48.0,
    yaw: -0.62,
    targetHeight: 5.2,
    colliderRadius: 2.35,
    jumpable: true,
  },
  {
    url: POLYFORK_URL('temple-bell-pavilion-d71264'),
    x: -58.0,
    z: 50.0,
    yaw: 0.62,
    targetHeight: 4.9,
    colliderRadius: 1.9,
    jumpable: true,
  },

  // --- Spirit Lanterns & Suzuranto Boulevard Lamps ---
  {
    url: POLYFORK_URL('spirit-lantern-8d1bfc'),
    x: 18.6,
    z: 33.8,
    yaw: -0.35,
    targetHeight: 1.45,
    colliderRadius: 0.32,
  },
  {
    url: POLYFORK_URL('spirit-lantern-8d1bfc'),
    x: -18.6,
    z: 33.8,
    yaw: 0.35,
    targetHeight: 1.45,
    colliderRadius: 0.32,
  },
  {
    url: POLYFORK_URL('spirit-lantern-8d1bfc'),
    x: 51.6,
    z: 44.2,
    yaw: 0.4,
    targetHeight: 1.45,
    colliderRadius: 0.32,
  },
  {
    url: POLYFORK_URL('spirit-lantern-8d1bfc'),
    x: -53.6,
    z: 45.8,
    yaw: -0.4,
    targetHeight: 1.45,
    colliderRadius: 0.32,
  },
  {
    url: POLYFORK_URL('liberdade-suzuranto-street-lamp-dabd2b'),
    x: 10.6,
    z: 92.0,
    yaw: -Math.PI / 2,
    targetHeight: 4.2,
    colliderRadius: 0.28,
  },
  {
    url: POLYFORK_URL('liberdade-suzuranto-street-lamp-dabd2b'),
    x: -10.6,
    z: 92.0,
    yaw: Math.PI / 2,
    targetHeight: 4.2,
    colliderRadius: 0.28,
  },

  // --- Prismatic Crystals, Crystal Obelisks, Celestial Beacons & Divination Orbs ---
  {
    url: POLYFORK_URL('prismatic-crystal-cluster-c56853'),
    x: 25.4,
    z: 41.8,
    yaw: 0.4,
    targetHeight: 2.1,
    colliderRadius: 0.72,
    jumpable: true,
  },
  {
    url: POLYFORK_URL('prismatic-crystal-cluster-c56853'),
    x: -25.4,
    z: 41.8,
    yaw: -0.4,
    targetHeight: 2.1,
    colliderRadius: 0.72,
    jumpable: true,
  },
  {
    url: POLYFORK_URL('lair-crystal-column-877d1a'),
    x: -10.4,
    z: 109.2,
    yaw: 0.5,
    targetHeight: 2.5,
    colliderRadius: 0.68,
    jumpable: true,
  },
  {
    url: POLYFORK_URL('lair-crystal-column-877d1a'),
    x: 10.4,
    z: 109.2,
    yaw: -0.5,
    targetHeight: 2.5,
    colliderRadius: 0.68,
    jumpable: true,
  },
  {
    url: POLYFORK_URL('crystal-capped-obelisk-d128c5'),
    x: 26.0,
    z: 84.0,
    yaw: -0.3,
    targetHeight: 3.8,
    colliderRadius: 0.68,
    jumpable: true,
  },
  {
    url: POLYFORK_URL('crystal-capped-obelisk-d128c5'),
    x: -26.0,
    z: 84.0,
    yaw: 0.3,
    targetHeight: 3.8,
    colliderRadius: 0.68,
    jumpable: true,
  },
  {
    url: POLYFORK_URL('celestial-beacon-1cea46'),
    x: 11.4,
    z: 29.5,
    yaw: -0.4,
    targetHeight: 2.7,
    colliderRadius: 0.58,
    jumpable: true,
  },
  {
    url: POLYFORK_URL('divination-orb-115d77'),
    x: -11.4,
    z: 29.5,
    yaw: 0.4,
    targetHeight: 1.9,
    colliderRadius: 0.52,
    jumpable: true,
  },

  // --- Overgrown Ruins, Courtyard Shell Fountain & Hachiko Shibuya Landmark ---
  {
    url: POLYFORK_URL('overgrown-ruin-wall-run-2a7254'),
    x: 31.2,
    z: 33.2,
    yaw: -0.55,
    targetHeight: 2.8,
    colliderRadius: 1.2,
    jumpable: true,
  },
  {
    url: POLYFORK_URL('overgrown-ruin-wall-run-2a7254'),
    x: -31.2,
    z: 33.2,
    yaw: 0.55,
    targetHeight: 2.8,
    colliderRadius: 1.2,
    jumpable: true,
  },
  {
    url: POLYFORK_URL('shell-fountain-675959'),
    x: 16.5,
    z: 64.5,
    yaw: -0.45,
    targetHeight: 2.4,
    colliderRadius: 1.15,
    jumpable: true,
  },
  {
    url: POLYFORK_URL('hachiko-statue-shibuya-66df49'),
    x: 9.6,
    y: 1.28,
    z: 19.6,
    yaw: -0.75,
    targetHeight: 1.55,
    colliderRadius: 0.46,
    jumpable: true,
  },
  {
    url: POLYFORK_URL('portal-generator-e033a6'),
    x: CAFE_CENTER_X - 13.8,
    y: 1.3,
    z: CAFE_CENTER_Z + 5.2,
    yaw: 1.2,
    targetHeight: 1.9,
    colliderRadius: 0.58,
    jumpable: true,
  },
];

const polyforkBinaryCache = new Map<string, Promise<ArrayBuffer>>();

export function fetchPolyforkGlbBinary(url: string): Promise<ArrayBuffer> {
  let promise = polyforkBinaryCache.get(url);
  if (!promise) {
    promise = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`Failed to fetch Polyfork GLB ${url}: ${res.status}`);
      return res.arrayBuffer();
    });
    polyforkBinaryCache.set(url, promise);
  }
  return promise;
}

async function loadNormalizedPolyforkTemplate(
  url: string,
  windAmp = 0,
): Promise<THREE.Group> {
  const buffer = await fetchPolyforkGlbBinary(url);
  const loader = createSafeGLTFLoader({ withVrm: false, allowMissingRelativeFallback: true });
  const gltf = await loader.parseAsync(buffer.slice(0), '');

  const container = new THREE.Group();
  const raw = gltf.scene;
  raw.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(raw);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const h = size.y > 0.02 ? size.y : 1;
  const unitScale = 1 / h;
  raw.scale.multiplyScalar(unitScale);
  raw.position.set(-center.x * unitScale, -box.min.y * unitScale, -center.z * unitScale);

  raw.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  applyAnimeShaderToObject(raw, {
    rimColor: 0x90ebff,
    rimStrength: 0.34,
    toonStrength: 0.58,
    windAmp,
  });

  container.add(raw);
  return container;
}

export interface PolyforkObjectsHandle {
  group: THREE.Group;
  colliders: WallBox[];
  dispose: () => void;
}

/**
 * Streams curated stylized anime/Tokyo/fantasy `.glb` models from polyfork.dev CDN without any
 * local downloads. Registers colliders immediately and fails silently per-asset if offline.
 */
export function createPolyforkWorldObjects(): PolyforkObjectsHandle {
  const group = new THREE.Group();
  const colliders: WallBox[] = [];
  let disposed = false;

  for (const item of POLYFORK_PLACEMENTS) {
    if (!item.colliderRadius) continue;
    const baseY = item.y ?? groundHeightAt(item.x, item.z);
    if (item.pillarHalfSpan && item.pillarHalfSpan > 0) {
      const yaw = item.yaw ?? 0;
      for (const side of [-item.pillarHalfSpan, item.pillarHalfSpan]) {
        const px = item.x + Math.cos(yaw) * side;
        const pz = item.z - Math.sin(yaw) * side;
        colliders.push({
          minX: px - item.colliderRadius,
          maxX: px + item.colliderRadius,
          minZ: pz - item.colliderRadius,
          maxZ: pz + item.colliderRadius,
        });
      }
    } else {
      colliders.push({
        minX: item.x - item.colliderRadius,
        maxX: item.x + item.colliderRadius,
        minZ: item.z - item.colliderRadius,
        maxZ: item.z + item.colliderRadius,
        ...(item.jumpable ? { topY: baseY + item.targetHeight } : {}),
      });
    }
  }

  // Group placements by URL + windAmp so shared models only download & parse once
  const uniqueKeys = new Map<string, { url: string; windAmp: number }>();
  for (const p of POLYFORK_PLACEMENTS) {
    const key = `${p.url}|${p.windAmp ?? 0}`;
    if (!uniqueKeys.has(key)) {
      uniqueKeys.set(key, { url: p.url, windAmp: p.windAmp ?? 0 });
    }
  }

  for (const [key, spec] of uniqueKeys.entries()) {
    void loadNormalizedPolyforkTemplate(spec.url, spec.windAmp)
      .then((template) => {
        if (disposed) return;
        for (const item of POLYFORK_PLACEMENTS) {
          const itemKey = `${item.url}|${item.windAmp ?? 0}`;
          if (itemKey !== key) continue;
          const instance = template.clone(true);
          const baseY = item.y ?? groundHeightAt(item.x, item.z);
          instance.position.set(item.x, baseY, item.z);
          instance.rotation.y = item.yaw ?? 0;
          instance.scale.setScalar(item.targetHeight);
          group.add(instance);
        }
      })
      .catch(() => {
        // Automatic graceful fallback: procedural stylized world continues uninterrupted if CDN is unreachable
      });
  }

  return {
    group,
    colliders,
    dispose() {
      disposed = true;
    },
  };
}
