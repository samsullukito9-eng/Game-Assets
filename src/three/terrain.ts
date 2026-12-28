// Shared 2055 Nexus Metropolis heightfield, landmark registry, camera presets,
// Omnipresent Door destinations, and procedural PBR canvas textures (color + bump/roughness).
import * as THREE from 'three';
import type { CameraPreset, PortalDestination } from '../types/map';

export const ISLAND_RADIUS = 128;
export const WATER_LEVEL = -1.2;
export const CAFE_CENTER_X = 68;
export const CAFE_CENTER_Z = -8;
export const CAFE_FLOOR_Y = 1.32;

/**
 * Deterministic elevation for the expanded 2055 coastal metropolis plateau.
 * Flat level urban plateau across dist < 114 so all avenues, Nexus Central Plaza,
 * residential districts, and the far-east Downtime Cafe sit perfectly flush.
 */
export function groundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);

  if (dist < 114) {
    // Keep plazas, avenues, Cafe, houses, watchtower, shops & skyscrapers completely flat (1.2m)
    const onAxis = Math.abs(x) < 13.5 || Math.abs(z) < 13.5;
    if (dist < 28 || onAxis) return 1.2;

    // Scenic rolling meadow mounds in open South Park & outer meadow corridors
    // Each mound is strictly verified clear of all buildings, roads, trees & lampposts
    const hills: [number, number, number, number][] = [
      [25, 38, 8.2, 1.4],     // South-East Sanctuary Ruin Hill (clear of Bay Market & Solaris)
      [-25, 38, 8.2, 1.4],    // South-West Sanctuary Ruin Hill (clear of Botanic Lab)
      [56, 48, 11.5, 1.85],   // Far-East Meadow Rise
      [-58, 50, 11.5, 1.75],  // Far-West Meadow Rise
      [26, 84, 10.5, 1.55],   // South-East Harbor Overlook
      [-26, 84, 10.5, 1.4],   // South-West Harbor Overlook
    ];
    let mound = 0;
    for (let i = 0; i < hills.length; i++) {
      const [hx, hz, hr, hh] = hills[i];
      const d2 = (x - hx) * (x - hx) + (z - hz) * (z - hz);
      if (d2 < hr * hr) {
        const w = 1 - d2 / (hr * hr);
        mound += hh * w * w * (3 - 2 * w);
      }
    }
    return 1.2 + mound;
  }

  const coastT = THREE.MathUtils.smoothstep(dist, 114, 144);
  let h = THREE.MathUtils.lerp(1.2, -3.0, coastT);

  const angle = Math.atan2(z, x);
  const ripple = Math.sin(angle * 5.0) * 0.35 + Math.cos(angle * 3.0 - 0.6) * 0.22;
  h += ripple * coastT;

  return h;
}

/**
 * Shared walkable deck and interior floor elevation across plazas, piers, cafe, houses, and watchtower.
 */
export function walkableHeightAt(x: number, z: number): number {
  const terrainY = groundHeightAt(x, z);
  const onPier = Math.abs(x) <= 3.7 && z >= 111.0 && z <= 135.5;
  if (onPier) return Math.max(terrainY, 1.42);
  const inWatchtower = Math.abs(x - 30) <= 3.9 && Math.abs(z - -56) <= 3.9;
  if (inWatchtower) return Math.max(terrainY, 1.32);
  const inVilla = Math.abs(x - -54) <= 4.3 && Math.abs(z - 14) <= 3.8;
  if (inVilla) return Math.max(terrainY, 1.3);
  const inLoft = Math.abs(x - -54) <= 4.3 && Math.abs(z - -22) <= 3.8;
  if (inLoft) return Math.max(terrainY, 1.3);
  const inVeridian = Math.abs(x - -82) <= 4.3 && Math.abs(z - 16) <= 3.8;
  if (inVeridian) return Math.max(terrainY, 1.3);
  const inCafe =
    Math.abs(x - CAFE_CENTER_X) <= 9.2 && Math.abs(z - CAFE_CENTER_Z) <= 8.2;
  if (inCafe) return Math.max(terrainY, CAFE_FLOOR_Y);
  if (Math.hypot(x, z) <= 24.0) return Math.max(terrainY, 1.28);
  if (Math.abs(x) <= 108 && Math.abs(z) <= 108 && (Math.abs(x) <= 5.7 || Math.abs(z) <= 5.7)) {
    return Math.max(terrainY, 1.23);
  }
  return terrainY;
}

export const LANDMARK_ZONES = [
  { name: 'Nexus Central Plaza', x: 0, z: 0, radius: 26 },
  { name: 'East Magitech Avenue', x: 40, z: 0, radius: 18 },
  { name: 'Downtime Cafe', x: 68, z: -8, radius: 18 },
  { name: 'Solis Villa', x: -54, z: 14, radius: 12 },
  { name: 'Harbor Loft', x: -54, z: -22, radius: 12 },
  { name: 'Veridian House', x: -82, z: 16, radius: 12 },
  { name: 'North Outpost', x: 30, z: -56, radius: 14 },
  { name: 'Citadel Spire District', x: 0, z: -84, radius: 28 },
  { name: 'East Tech Quarter', x: 92, z: 22, radius: 20 },
  { name: 'South Promenade Park', x: 0, z: 62, radius: 26 },
  { name: 'Harbor Pier', x: 0, z: 120, radius: 20 },
];

export function detectLandmarkName(x: number, z: number): string {
  let closest = 'Nexus Boulevard';
  let bestDist = Infinity;
  for (const zone of LANDMARK_ZONES) {
    const d = Math.hypot(x - zone.x, z - zone.z);
    if (d < zone.radius && d < bestDist) {
      bestDist = d;
      closest = zone.name;
    }
  }
  return closest;
}

export const PORTAL_DESTINATIONS: PortalDestination[] = [
  { id: 'plaza', name: 'Nexus Central Plaza', district: 'Central Fountain & Hub', x: 0, z: 16.5, yaw: 0 },
  { id: 'east_ave', name: 'East Magitech Avenue', district: 'Mid-Town Shopping Promenade', x: 40, z: 0, yaw: -Math.PI / 2 },
  { id: 'cafe', name: 'Downtime Cafe Entrance', district: 'East Commercial Quarter', x: 53.5, z: -8, yaw: -Math.PI / 2 },
  { id: 'casino', name: 'Casino Lounge (Inside Cafe)', district: 'Multiplayer Card Tables', x: 68.5, z: -8, yaw: -Math.PI / 2 },
  { id: 'west_villa', name: 'Solis Villa (House)', district: 'West Residential Quarter', x: -45.5, z: 14, yaw: Math.PI / 2 },
  { id: 'harbor_loft', name: 'Harbor Loft (House)', district: 'West Residential Quarter', x: -45.5, z: -22, yaw: Math.PI / 2 },
  { id: 'veridian_house', name: 'Veridian House', district: 'Outer West Suburb', x: -73.5, z: 16, yaw: Math.PI / 2 },
  { id: 'north_outpost', name: 'Nexus Watchtower', district: 'North Spire District', x: 30, z: -48, yaw: 0 },
  { id: 'spire_avenue', name: 'Citadel Skywalk Avenue', district: 'North Spire District', x: 0, z: -64, yaw: 0 },
  { id: 'east_tech', name: 'East Tech Quarter', district: 'Magitech Skyscrapers', x: 82, z: 24, yaw: -Math.PI / 2 },
  { id: 'south_park', name: 'South Promenade Park', district: 'Central Park & Harbor Pier', x: 0, z: 68, yaw: Math.PI },
];

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Overview',
    position: [122, 82, 134],
    target: [12, 8, -10],
  },
  {
    id: 'plaza',
    label: 'Nexus Plaza',
    position: [0, 15, 34],
    target: [0, 5.5, 0],
  },
  {
    id: 'cafe',
    label: 'Downtime Cafe',
    position: [44, 11.5, 8],
    target: [68, 4.5, -8],
  },
  {
    id: 'houses',
    label: 'Houses',
    position: [-28, 22, 34],
    target: [-60, 3.5, -2],
  },
  {
    id: 'spires',
    label: 'North Spires',
    position: [28, 30, -28],
    target: [0, 22, -96],
  },
  {
    id: 'park',
    label: 'South Pier',
    position: [36, 18, 96],
    target: [0, 2.5, 110],
  },
];

/**
 * Generates crisp geometric circular compass pavement + linear bump map for Nexus Central Plaza.
 */
export function createNexusPlazaFloorTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const btx = bumpCanvas.getContext('2d');

  const emCanvas = document.createElement('canvas');
  emCanvas.width = size;
  emCanvas.height = size;
  const etx = emCanvas.getContext('2d');

  if (ctx && btx && etx) {
    const cx = size / 2;
    const cy = size / 2;

    ctx.fillStyle = '#CFD4DB';
    ctx.fillRect(0, 0, size, size);
    btx.fillStyle = '#D8D8D8';
    btx.fillRect(0, 0, size, size);
    etx.fillStyle = '#000000';
    etx.fillRect(0, 0, size, size);

    // Paver tile grid with natural stone variation
    const step = 32;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const shade = ((x * 7 + y * 13) % 19) - 9;
        const warm = ((x * 3 + y * 5) % 5) - 2;
        ctx.fillStyle = `rgb(${198 + shade + warm}, ${201 + shade}, ${206 + shade - warm})`;
        ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      }
    }
    ctx.strokeStyle = 'rgba(28, 36, 48, 0.34)';
    ctx.lineWidth = 2;
    btx.strokeStyle = '#4A4A4A';
    btx.lineWidth = 3;
    for (let i = 0; i <= size; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();

      btx.beginPath();
      btx.moveTo(i, 0);
      btx.lineTo(i, size);
      btx.stroke();
      btx.beginPath();
      btx.moveTo(0, i);
      btx.lineTo(size, i);
      btx.stroke();
    }

    // Concentric dark slate + antique brass + luminous cyan rune inlay rings
    const rings: [number, number, string, string | null][] = [
      [485, 24, '#24303E', null],
      [436, 8, '#C8A35A', '#3D2F12'],
      [345, 30, '#2B3A4A', null],
      [285, 6, '#57E4FF', '#3BD4F7'],
      [212, 20, '#1E2A38', null],
      [155, 8, '#6CEBFF', '#5AE4FF'],
    ];
    for (const [r, lw, color, emCol] of rings) {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      btx.strokeStyle = '#888888';
      btx.lineWidth = lw * 0.5;
      btx.beginPath();
      btx.arc(cx, cy, r, 0, Math.PI * 2);
      btx.stroke();

      if (emCol) {
        etx.strokeStyle = emCol;
        etx.lineWidth = lw;
        etx.beginPath();
        etx.arc(cx, cy, r, 0, Math.PI * 2);
        etx.stroke();
      }
    }

    // 8 radial compass spokes with subtle cyan energy veins along cardinal axes
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.strokeStyle = i % 2 === 0 ? '#1F2A36' : '#586675';
      ctx.lineWidth = i % 2 === 0 ? 20 : 8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
      ctx.lineTo(cx + Math.cos(a) * 485, cy + Math.sin(a) * 485);
      ctx.stroke();

      if (i % 2 === 0) {
        ctx.strokeStyle = '#7CEEFF';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 155, cy + Math.sin(a) * 155);
        ctx.lineTo(cx + Math.cos(a) * 432, cy + Math.sin(a) * 432);
        ctx.stroke();

        etx.strokeStyle = '#48D7FA';
        etx.lineWidth = 5;
        etx.beginPath();
        etx.moveTo(cx + Math.cos(a) * 155, cy + Math.sin(a) * 155);
        etx.lineTo(cx + Math.cos(a) * 432, cy + Math.sin(a) * 432);
        etx.stroke();
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, maxAnisotropy);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = Math.min(8, maxAnisotropy);

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = Math.min(8, maxAnisotropy);
  return { map, bumpMap, emissiveMap };
}

export function createNexusPlazaFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createNexusPlazaFloorTextures(maxAnisotropy).map;
}

/**
 * Generates tiled grass/moss meadow albedo + bump maps so open terrain has crisp surface grain.
 */
export function createGrassTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const btx = b.getContext('2d');

  if (ctx && btx) {
    // Neutral light-mid base multiplied by terrain vertex biome colors
    ctx.fillStyle = '#E8ECE6';
    ctx.fillRect(0, 0, size, size);
    btx.fillStyle = '#808080';
    btx.fillRect(0, 0, size, size);

    // Organic soil/moss blotches
    for (let i = 0; i < 420; i++) {
      const x = (i * 73) % size;
      const y = (i * 139) % size;
      const r = 4 + (i % 10);
      const v = 205 + (i % 40);
      ctx.fillStyle = `rgba(${v - 8}, ${v + 4}, ${v - 14}, 0.25)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      const bv = 100 + (i % 70);
      btx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.3)`;
      btx.beginPath();
      btx.arc(x, y, r * 0.8, 0, Math.PI * 2);
      btx.fill();
    }

    // Fine grass blade micro-strokes
    for (let i = 0; i < 1600; i++) {
      const x = (i * 53 + (i % 7) * 19) % size;
      const y = (i * 97 + (i % 11) * 13) % size;
      const h = 3 + (i % 5);
      const light = i % 3 === 0;
      ctx.strokeStyle = light ? 'rgba(248, 255, 240, 0.32)' : 'rgba(145, 162, 138, 0.26)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + ((i % 5) - 2), y - h);
      ctx.stroke();

      btx.strokeStyle = light ? '#D8D8D8' : '#585858';
      btx.beginPath();
      btx.moveTo(x, y);
      btx.lineTo(x + ((i % 5) - 2), y - h);
      btx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(38, 38);
  map.anisotropy = Math.min(8, maxAnisotropy);

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(38, 38);
  bumpMap.anisotropy = Math.min(8, maxAnisotropy);

  return { map, bumpMap };
}

/**
 * Generates paved stone boulevard texture with lane markings, curbs, bump map & glowing cyan lane guides.
 */
export function createBoulevardRoadTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const btx = bumpCanvas.getContext('2d');

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 512;
  emCanvas.height = 512;
  const etx = emCanvas.getContext('2d');

  if (ctx && btx && etx) {
    // Rich dusk basalt asphalt
    ctx.fillStyle = '#38414C';
    ctx.fillRect(0, 0, 512, 512);
    btx.fillStyle = '#606060';
    btx.fillRect(0, 0, 512, 512);
    etx.fillStyle = '#000000';
    etx.fillRect(0, 0, 512, 512);

    // Subtle aggregate grain + worn tire sheen streaks
    for (let i = 0; i < 3600; i++) {
      const gx = (i * 97) % 512;
      const gy = (i * 53) % 512;
      const v = 50 + (i % 34);
      ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
      ctx.fillRect(gx, gy, 3, 3);
      const bv = 72 + (i % 48);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(gx, gy, 2, 2);
    }

    // Raised travertine stone sidewalks on both edges
    ctx.fillStyle = '#B8BDC4';
    ctx.fillRect(0, 0, 512, 66);
    ctx.fillRect(0, 446, 512, 66);
    btx.fillStyle = '#E6E6E6';
    btx.fillRect(0, 0, 512, 66);
    btx.fillRect(0, 446, 512, 66);

    // Crisp sidewalk seam lines & dark curb shadow
    ctx.fillStyle = '#20262E';
    ctx.fillRect(0, 64, 512, 5);
    ctx.fillRect(0, 443, 512, 5);

    ctx.strokeStyle = 'rgba(22, 28, 36, 0.34)';
    ctx.lineWidth = 2;
    btx.strokeStyle = '#909090';
    btx.lineWidth = 3;
    for (let x = 0; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 64);
      ctx.moveTo(x, 448);
      ctx.lineTo(x, 512);
      ctx.stroke();

      btx.beginPath();
      btx.moveTo(x, 0);
      btx.lineTo(x, 64);
      btx.moveTo(x, 448);
      btx.lineTo(x, 512);
      btx.stroke();
    }

    // Luminous cyan magitech transit guide rails near curb
    ctx.fillStyle = '#6BE9FF';
    ctx.fillRect(0, 74, 512, 5);
    ctx.fillRect(0, 433, 512, 5);
    etx.fillStyle = '#4CE0FF';
    etx.fillRect(0, 74, 512, 5);
    etx.fillRect(0, 433, 512, 5);

    // Dashed warm-cream center line
    ctx.fillStyle = '#EAE0C8';
    for (let x = 16; x < 512; x += 96) {
      ctx.fillRect(x, 252, 48, 8);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.repeat.set(12, 1);
  map.anisotropy = Math.min(8, maxAnisotropy);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.repeat.set(12, 1);
  bumpMap.anisotropy = Math.min(8, maxAnisotropy);

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.ClampToEdgeWrapping;
  emissiveMap.repeat.set(12, 1);
  emissiveMap.anisotropy = Math.min(8, maxAnisotropy);
  return { map, bumpMap, emissiveMap };
}

export function createBoulevardRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createBoulevardRoadTextures(maxAnisotropy).map;
}

/**
 * Generates travertine limestone block texture + linear bump map for Downtime Cafe & civic arches.
 */
export function createTravertineTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const btx = b.getContext('2d');

  if (ctx && btx) {
    ctx.fillStyle = '#E5DAC5';
    ctx.fillRect(0, 0, 512, 512);
    btx.fillStyle = '#E0E0E0';
    btx.fillRect(0, 0, 512, 512);

    // Horizontal limestone veins
    for (let y = 0; y < 512; y += 4) {
      const n = Math.sin(y * 0.14) * 8 + Math.cos(y * 0.41) * 4;
      ctx.fillStyle = `rgb(${226 + n},${215 + n},${194 + n})`;
      ctx.fillRect(0, y, 512, 4);
    }

    // Running-bond ashlar mortar seams
    ctx.strokeStyle = 'rgba(110, 96, 76, 0.3)';
    ctx.lineWidth = 2;
    btx.strokeStyle = '#686868';
    btx.lineWidth = 4;
    for (let row = 0; row < 8; row++) {
      const y = row * 64;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
      btx.beginPath();
      btx.moveTo(0, y);
      btx.lineTo(512, y);
      btx.stroke();
      const offset = row % 2 === 0 ? 0 : 64;
      for (let x = offset; x < 512; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 64);
        ctx.stroke();
        btx.beginPath();
        btx.moveTo(x, y);
        btx.lineTo(x, y + 64);
        btx.stroke();
      }
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1);
  map.anisotropy = Math.min(8, maxAnisotropy);

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 1);
  bumpMap.anisotropy = Math.min(8, maxAnisotropy);
  return { map, bumpMap };
}

/**
 * Generates vertical walnut wood slat texture with linear bump depth for Downtime Cafe & homes.
 */
export function createWoodSlatTextures(maxAnisotropy = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const btx = b.getContext('2d');

  if (ctx && btx) {
    ctx.fillStyle = '#2B1B10';
    ctx.fillRect(0, 0, 256, 256);
    btx.fillStyle = '#202020';
    btx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = x % 32 === 0 ? '#8E5F38' : '#7B4F2B';
      ctx.fillRect(x + 2, 0, 12, 256);
      ctx.fillStyle = 'rgba(255,220,180,0.08)';
      ctx.fillRect(x + 3, 0, 3, 256);
      btx.fillStyle = '#EAEAEA';
      btx.fillRect(x + 2, 0, 12, 256);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);
  map.anisotropy = Math.min(8, maxAnisotropy);

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);
  return { map, bumpMap };
}

export function createWoodSlatTexture(): THREE.CanvasTexture {
  return createWoodSlatTextures().map;
}

/**
 * Generates navy banner crest texture echoing Nexus Central Plaza vertical banners.
 */
export function createNexusBannerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#142230';
    ctx.fillRect(0, 0, 128, 256);
    ctx.strokeStyle = '#C9B27D';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 112, 240);

    ctx.fillStyle = '#E0EAF2';
    ctx.beginPath();
    ctx.moveTo(64, 52);
    ctx.lineTo(94, 118);
    ctx.lineTo(64, 194);
    ctx.lineTo(34, 118);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#142230';
    ctx.beginPath();
    ctx.moveTo(64, 78);
    ctx.lineTo(78, 118);
    ctx.lineTo(64, 162);
    ctx.lineTo(50, 118);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#6BD6EE';
    ctx.beginPath();
    ctx.arc(64, 118, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates sleek modern 2055 glass skyscraper facade texture + glowing dusk window emissive map
 * + roughness map (reflective glass panes vs matte stone spandrels).
 */
export function createTowerFacadeTextures(tintHex = '#233852', seedOffset = 0): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 256;
  emCanvas.height = 512;
  const etx = emCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = 256;
  rCanvas.height = 512;
  const rtx = rCanvas.getContext('2d');

  if (ctx && etx && rtx) {
    // Matte architectural concrete/steel frame
    ctx.fillStyle = '#5D6878';
    ctx.fillRect(0, 0, 256, 512);
    etx.fillStyle = '#000000';
    etx.fillRect(0, 0, 256, 512);
    rtx.fillStyle = '#C8C8C8';
    rtx.fillRect(0, 0, 256, 512);

    for (let y = 14; y < 502; y += 26) {
      // Concrete slab floor band
      ctx.fillStyle = '#7C8794';
      ctx.fillRect(0, y - 5, 256, 5);
      // Thin dark mullion shadow line
      ctx.fillStyle = '#2B3542';
      ctx.fillRect(0, y - 1, 256, 2);

      for (let x = 10; x < 246; x += 26) {
        const seed = (x * 7 + y * 13 + seedOffset * 17) % 19;
        // Glossy glass roughness
        rtx.fillStyle = '#262626';
        rtx.fillRect(x, y, 20, 17);

        if (seed === 0 || seed === 5 || seed === 11) {
          // Warm occupied evening office glow
          ctx.fillStyle = '#FFE4A8';
          ctx.fillRect(x, y, 20, 17);
          etx.fillStyle = seed === 0 ? '#FFD480' : '#D99E4E';
          etx.fillRect(x + 1, y + 1, 18, 15);
        } else if (seed === 3 || seed === 14) {
          // Cool cyan magitech lab glow
          ctx.fillStyle = '#A8ECFF';
          ctx.fillRect(x, y, 20, 17);
          etx.fillStyle = '#48C4E8';
          etx.fillRect(x + 1, y + 1, 18, 15);
        } else if (seed === 8) {
          // Soft dim amber interior
          ctx.fillStyle = '#9E7E54';
          ctx.fillRect(x, y, 20, 17);
          etx.fillStyle = '#6E502B';
          etx.fillRect(x + 1, y + 1, 18, 15);
        } else {
          // Dark twilight reflective glass
          ctx.fillStyle = tintHex;
          ctx.fillRect(x, y, 20, 17);
        }
      }
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  return { map, emissiveMap, roughnessMap };
}

export function createTowerFacadeTexture(tintHex = '#233852'): THREE.CanvasTexture {
  return createTowerFacadeTextures(tintHex).map;
}

/**
 * Generates soft radial ground contact shadow texture.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(14, 24, 18, 0.44)');
    grad.addColorStop(0.55, 'rgba(14, 24, 18, 0.16)');
    grad.addColorStop(1, 'rgba(14, 24, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createCompassDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createNexusPlazaFloorTexture(maxAnisotropy);
}

export function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createWoodSlatTextures(maxAnisotropy).map;
}

export function createLighthouseStripeTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const tex = createTowerFacadeTexture('#4B627A');
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}
