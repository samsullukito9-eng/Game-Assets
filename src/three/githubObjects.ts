// Free CC0 3D object assets sourced from GitHub (shorepine/kenney) bundled in /public/models/objects/.
// Loads each distinct .glb once into a grounded template and clones lightweight instances across Vanguard Town.
import * as THREE from 'three';
import { applyAnimeShaderToObject } from './animeShader';
import { createSafeGLTFLoader } from './customAssetLoader';
import { CAFE_CENTER_X, CAFE_CENTER_Z, CAFE_FLOOR_Y } from './cafeCasino';
import { groundHeightAt } from './terrain';
import type { WallBox } from './buildings';

export interface GithubObjectPlacement {
  url: string;
  x: number;
  y?: number; // Explicit world Y (e.g. atop a counter/table); defaults to walkable plaza/ground height
  z: number;
  yaw?: number;
  targetHeight: number;
  colliderRadius?: number;
  jumpable?: boolean; // Adds topY to WallBox so players can jump onto crates, tables & machines
}

const OBJECT_PLACEMENTS: GithubObjectPlacement[] = [
  // --- Nexus Central Plaza (walkable deck y = 1.28, open cardinal alcoves clear of benches/planters/lamps) ---
  {
    url: '/models/objects/space-station/table-display-planet.glb',
    x: 11.8,
    y: 1.28,
    z: -6.2,
    yaw: -0.95,
    targetHeight: 1.12,
    colliderRadius: 0.72,
    jumpable: true,
  },
  {
    url: '/models/objects/space-station/computer-system.glb',
    x: -11.8,
    y: 1.28,
    z: -6.2,
    yaw: 0.95,
    targetHeight: 1.38,
    colliderRadius: 0.78,
    jumpable: true,
  },
  {
    url: '/models/objects/mini-arcade/vending-machine.glb',
    x: 17.5,
    y: 1.28,
    z: 11.2,
    yaw: -1.1,
    targetHeight: 1.98,
    colliderRadius: 0.62,
    jumpable: true,
  },
  {
    url: '/models/objects/furniture/pottedPlant.glb',
    x: -15.5,
    y: 1.28,
    z: 9.6,
    yaw: 0.35,
    targetHeight: 1.28,
    colliderRadius: 0.35,
  },
  {
    url: '/models/objects/furniture/pottedPlant.glb',
    x: 15.5,
    y: 1.28,
    z: -9.6,
    yaw: -0.45,
    targetHeight: 1.28,
    colliderRadius: 0.35,
  },

  // --- Downtime Cafe Exterior Approach (patio apron y = 1.30, clear of bistro sets & corner bays) ---
  {
    url: '/models/objects/mini-arcade/vending-machine.glb',
    x: CAFE_CENTER_X - 12.8,
    y: 1.3,
    z: CAFE_CENTER_Z - 7.6,
    yaw: Math.PI / 2,
    targetHeight: 1.98,
    colliderRadius: 0.62,
    jumpable: true,
  },

  // --- Downtime Cafe Interior (floor y = CAFE_FLOOR_Y = 1.32, bar top y = 2.32, inside bistro table y = 2.115) ---
  {
    url: '/models/objects/furniture/kitchenCoffeeMachine.glb',
    x: CAFE_CENTER_X - 4.6,
    y: 2.32,
    z: CAFE_CENTER_Z + 4.6,
    yaw: Math.PI,
    targetHeight: 0.44,
  },
  {
    url: '/models/objects/furniture/laptop.glb',
    x: CAFE_CENTER_X - 6.35,
    y: 2.32,
    z: CAFE_CENTER_Z + 4.6,
    yaw: Math.PI * 0.85,
    targetHeight: 0.28,
  },
  {
    url: '/models/objects/food/cup-coffee.glb',
    x: CAFE_CENTER_X - 5.55,
    y: CAFE_FLOOR_Y + 0.795,
    z: CAFE_CENTER_Z - 2.05,
    yaw: 0.25,
    targetHeight: 0.16,
  },
  {
    url: '/models/objects/food/cake.glb',
    x: CAFE_CENTER_X - 4.9,
    y: CAFE_FLOOR_Y + 0.795,
    z: CAFE_CENTER_Z - 2.35,
    yaw: -0.35,
    targetHeight: 0.24,
  },
  {
    url: '/models/objects/mini-arcade/arcade-machine.glb',
    x: CAFE_CENTER_X + 0.35,
    y: CAFE_FLOOR_Y,
    z: CAFE_CENTER_Z - 6.85,
    yaw: 0,
    targetHeight: 1.76,
    colliderRadius: 0.56,
    jumpable: true,
  },
  {
    url: '/models/objects/mini-arcade/claw-machine.glb',
    x: CAFE_CENTER_X + 1.85,
    y: CAFE_FLOOR_Y,
    z: CAFE_CENTER_Z - 6.85,
    yaw: 0,
    targetHeight: 1.94,
    colliderRadius: 0.65,
    jumpable: true,
  },
  {
    url: '/models/objects/furniture/pottedPlant.glb',
    x: CAFE_CENTER_X + 6.8,
    y: CAFE_FLOOR_Y,
    z: CAFE_CENTER_Z - 4.8,
    yaw: -0.6,
    targetHeight: 1.24,
    colliderRadius: 0.35,
  },

  // --- South Promenade Park Lounge & Harbor Approach (clear of west sidewalk curb x = -5.7) ---
  {
    url: '/models/objects/furniture/loungeDesignSofa.glb',
    x: -10.8,
    z: 72.0,
    yaw: Math.PI * 0.45,
    targetHeight: 0.84,
    colliderRadius: 0.82,
    jumpable: true,
  },
  {
    url: '/models/objects/furniture/chairModernFrameCushion.glb',
    x: -8.1,
    z: 70.6,
    yaw: -Math.PI * 0.35,
    targetHeight: 0.84,
    colliderRadius: 0.4,
    jumpable: true,
  },
  {
    url: '/models/objects/furniture/tableCoffeeGlassSquare.glb',
    x: -9.1,
    z: 72.0,
    yaw: 0,
    targetHeight: 0.46,
    colliderRadius: 0.45,
    jumpable: true,
  },
  {
    url: '/models/objects/food/cup-coffee.glb',
    x: -9.1,
    y: groundHeightAt(-9.1, 72.0) + 0.46,
    z: 72.0,
    yaw: 0.4,
    targetHeight: 0.16,
  },
  {
    url: '/models/objects/space-station/container-tall.glb',
    x: -5.4,
    z: 108.4,
    yaw: 0.25,
    targetHeight: 1.95,
    colliderRadius: 0.68,
    jumpable: true,
  },
  {
    url: '/models/objects/space-station/container-tall.glb',
    x: -7.1,
    z: 107.4,
    yaw: -0.35,
    targetHeight: 1.95,
    colliderRadius: 0.68,
    jumpable: true,
  },
];

// Shared ArrayBuffer fetch cache so repeated mounts never re-download .glb files
const binaryCache = new Map<string, Promise<ArrayBuffer>>();

function fetchGlbBinary(url: string): Promise<ArrayBuffer> {
  let promise = binaryCache.get(url);
  if (!promise) {
    promise = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`Failed to fetch GLB ${url}: ${res.status}`);
      return res.arrayBuffer();
    });
    binaryCache.set(url, promise);
  }
  return promise;
}

async function loadNormalizedObjectTemplate(url: string): Promise<THREE.Group> {
  const buffer = await fetchGlbBinary(url);
  const basePath = url.substring(0, url.lastIndexOf('/') + 1);
  let gltf;
  try {
    const loader = createSafeGLTFLoader({ withVrm: false, allowMissingRelativeFallback: false });
    gltf = await loader.parseAsync(buffer.slice(0), basePath);
  } catch {
    // Graceful safety net if an external relative texture URI cannot be loaded
    const safeLoader = createSafeGLTFLoader({ withVrm: false, allowMissingRelativeFallback: true });
    gltf = await safeLoader.parseAsync(buffer.slice(0), '');
  }

  const container = new THREE.Group();
  const raw = gltf.scene;
  raw.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(raw);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Center XZ and rest bottom flush at y = 0, normalized to 1.0 unit height
  const h = size.y > 0.01 ? size.y : 1;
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
    rimColor: 0x8be8ff,
    rimStrength: 0.28,
    toonStrength: 0.54,
  });

  container.add(raw);
  return container;
}

export interface GithubObjectsHandle {
  group: THREE.Group;
  colliders: WallBox[];
  dispose: () => void;
}

/**
 * Populates Vanguard Town with verified free CC0 .glb props from GitHub (shorepine/kenney)
 * asynchronously without blocking initial scene startup, returning solid/jumpable colliders immediately.
 */
export function createGithubTownObjects(): GithubObjectsHandle {
  const group = new THREE.Group();
  const colliders: WallBox[] = [];
  let disposed = false;

  // Register solid / parkour-jumpable colliders up front synchronously
  for (const item of OBJECT_PLACEMENTS) {
    if (!item.colliderRadius) continue;
    const baseY = item.y ?? groundHeightAt(item.x, item.z);
    colliders.push({
      minX: item.x - item.colliderRadius,
      maxX: item.x + item.colliderRadius,
      minZ: item.z - item.colliderRadius,
      maxZ: item.z + item.colliderRadius,
      ...(item.jumpable ? { topY: baseY + item.targetHeight } : {}),
    });
  }

  // Load distinct models in parallel and clone instances per placement
  const uniqueUrls = Array.from(new Set(OBJECT_PLACEMENTS.map((p) => p.url)));
  for (const url of uniqueUrls) {
    void loadNormalizedObjectTemplate(url)
      .then((template) => {
        if (disposed) return;
        for (const item of OBJECT_PLACEMENTS) {
          if (item.url !== url) continue;
          const instance = template.clone(true);
          const baseY = item.y ?? groundHeightAt(item.x, item.z);
          instance.position.set(item.x, baseY, item.z);
          instance.rotation.y = item.yaw ?? 0;
          instance.scale.setScalar(item.targetHeight);
          group.add(instance);
        }
      })
      .catch((err) => {
        console.warn(`Unable to load GitHub GLB object ${url}:`, err);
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
