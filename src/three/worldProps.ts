// High-detail composite 3D procedural assets for the enlarged 2055 Nexus Metropolis:
// - Instanced sculpted trees (multi-tier foliage + trunk + subtle tint/scale variation)
// - Parked sleek 2055 hover-vehicles (aero hull, canopy, thrusters, lights, fins)
// - Magitech streetlamps & slatted timber park benches
// - Holographic wayfinding kiosks pointing across town districts
// - Mid-rise commercial storefronts & civic colonnades lining East Avenue toward Downtime Cafe
// - Detailed cafe bistro tables, chairs, potted plants, and fountain water jets
import * as THREE from 'three';
import type { WallBox } from './buildings';
import {
  createCurvedLampArmGeometry,
  createFernFrondGeometry,
  createFloweringBush,
  createFlutedPedestalGeometry,
  createHoverCarHullGeometry,
  createPainterlyFoliageTexture,
  createSculptedCivicArch,
  createSculptedLeafClusterGeometry,
  createSculptedParkBench,
  createSculptedTreeBranchingTrunkGeometry,
  createSpoilerWingGeometry,
  mergeStaticGroupByMaterial,
} from './stylizedAssets';
import { applyAnimeToonRim } from './animeShader';
import { createTowerFacadeTextures, createTravertineTextures, groundHeightAt } from './terrain';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * Generates a crisp holographic wayfinding kiosk texture.
 */
function createWayfindingTexture(title: string, subtitle: string, arrow: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0B1D2B';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#6AE8FF';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 488, 232);
    ctx.strokeStyle = '#E8BE66';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 464, 208);

    ctx.fillStyle = '#7CEBFF';
    ctx.font = 'bold 72px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(arrow, 44, 128);

    ctx.fillStyle = '#F2FDFF';
    ctx.font = 'bold 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(title, 134, 102);

    ctx.fillStyle = '#F2C66D';
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, 134, 158);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates crisp storefront awning/sign texture for commercial avenue shops.
 */
function createShopSignTexture(label: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1B2530';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 112, 512, 16);
    ctx.fillStyle = '#F0F4F8';
    ctx.font = 'bold 42px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 256, 58);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a sleek 2055 hover-vehicle (8 distinct composite parts, grounded shadow skirt).
 */
export function createHoverVehicle(
  paintHex: number,
  shadowTex: THREE.CanvasTexture,
): THREE.Group {
  const car = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 5.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  car.add(shadow);

  const paintMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({
      color: paintHex,
      metalness: 0.68,
      roughness: 0.22,
    }),
    { rimColor: 0x9ceeff, rimPower: 2.7, rimStrength: 0.36, toonStrength: 0.56 },
  );
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1d252e, roughness: 0.45, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x132638,
    roughness: 0.08,
    metalness: 0.55,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdff8ff,
    emissiveIntensity: 2.1,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff6e6e,
    emissive: 0xff2b38,
    emissiveIntensity: 1.9,
  });
  const hoverMat = new THREE.MeshStandardMaterial({
    color: 0xaaf7ff,
    emissive: 0x2cd4f5,
    emissiveIntensity: 1.85,
  });

  // Sleek sculpted teardrop aero hull (ExtrudeGeometry with bevels!)
  const hullGeo = createHoverCarHullGeometry();
  const body = new THREE.Mesh(hullGeo, paintMat);
  body.castShadow = true;
  body.receiveShadow = true;
  car.add(body);

  // Curved bubble glass cockpit canopy (stretched smooth dome)
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.86, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    glassMat,
  );
  canopy.scale.set(0.95, 0.66, 1.48);
  canopy.position.set(0, 1.04, -0.15);
  canopy.castShadow = true;
  car.add(canopy);

  // Twin swept aero side nacelles + sculpted rear spoiler wing
  for (const sx of [-1.14, 1.14]) {
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 2.2, 12), trimMat);
    fin.rotation.x = Math.PI / 2;
    fin.position.set(sx, 0.62, -0.65);
    car.add(fin);
    const intake = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 14), trimMat);
    intake.position.set(sx, 0.62, 0.45);
    car.add(intake);
    const finRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 14), hoverMat);
    finRing.position.set(sx, 0.62, -1.78);
    car.add(finRing);
  }

  // Sculpted rear aero wing spoiler on dual angled pylons
  const spoiler = new THREE.Mesh(createSpoilerWingGeometry(), paintMat);
  spoiler.position.set(0, 1.32, -1.96);
  spoiler.castShadow = true;
  car.add(spoiler);
  for (const sx of [-0.62, 0.62]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.24), trimMat);
    pylon.position.set(sx, 1.14, -1.94);
    pylon.rotation.x = -0.22;
    car.add(pylon);
  }

  // Curved wrap-around LED headlight & sleek tail lightbar
  const headlights = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.055, 8, 18, Math.PI * 0.7), headMat);
  headlights.rotation.x = Math.PI / 2;
  headlights.rotation.z = Math.PI * 0.15;
  headlights.position.set(0, 0.72, 1.56);
  car.add(headlights);

  const taillights = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 1.54, 6, 10), tailMat);
  taillights.rotation.z = Math.PI / 2;
  taillights.position.set(0, 0.84, -2.24);
  car.add(taillights);

  // 4 glowing undercarriage hover-thruster rings
  const ringGeo = new THREE.TorusGeometry(0.28, 0.055, 8, 16);
  for (const [px, pz] of [
    [-0.78, 1.25],
    [0.78, 1.25],
    [-0.78, -1.25],
    [0.78, -1.25],
  ]) {
    const pad = new THREE.Mesh(ringGeo, hoverMat);
    pad.rotation.x = Math.PI / 2;
    pad.position.set(px, 0.26, pz);
    car.add(pad);
  }

  return car;
}

/**
 * Builds a sleek cafe bistro table with 2 contoured chairs and a tiny warm glow lamp.
 */
export function createBistroSet(
  darkMetal: THREE.Material,
  woodMat: THREE.Material,
  glowMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  // Ornate fluted bistro pedestal table + fairy lantern
  const ped = new THREE.Mesh(createFlutedPedestalGeometry(0.36, 0.08, 0.74), darkMetal);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.6, 0.07, 24), woodMat);
  top.position.y = 0.76;
  top.castShadow = true;
  top.receiveShadow = true;
  const brassRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.63, 0.025, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xdba844, roughness: 0.22, metalness: 0.92 }),
  );
  brassRim.rotation.x = Math.PI / 2;
  brassRim.position.y = 0.76;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), glowMat);
  lamp.position.y = 0.9;
  g.add(ped, top, brassRim, lamp);

  // 2 opposing bentwood café chairs with rounded seats & circular backrest hoops
  for (const side of [-1, 1]) {
    const chair = new THREE.Group();
    chair.position.set(side * 0.92, 0, 0);
    chair.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;

    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.23, 0.055, 16), woodMat);
    seat.position.y = 0.46;
    seat.castShadow = true;
    chair.add(seat);

    const legGeo = new THREE.CylinderGeometry(0.02, 0.018, 0.48, 6);
    for (const [lx, lz] of [
      [-0.15, -0.15],
      [0.15, -0.15],
      [-0.15, 0.15],
      [0.15, 0.15],
    ]) {
      const leg = new THREE.Mesh(legGeo, darkMetal);
      leg.position.set(lx, 0.23, lz);
      leg.rotation.z = -lx * 0.18;
      chair.add(leg);
    }

    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.024, 8, 18, Math.PI * 1.15), darkMetal);
    hoop.position.set(0, 0.72, -0.18);
    hoop.rotation.z = -Math.PI * 0.075;
    chair.add(hoop);
    g.add(chair);
  }
  return g;
}

/**
 * Builds a decorative sculpted ceramic planter with arching foliage blades & little blossoms.
 */
export function createPottedPlant(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.48, metalness: 0.26 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3c7846, roughness: 0.78 });

  // Curved Lathe ceramic vase
  const vasePts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.36, 0.28),
    new THREE.Vector2(0.3, 0.56),
    new THREE.Vector2(0.34, 0.62),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(vasePts, 16), potMat);
  pot.castShadow = true;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 12), soilMat);
  soil.position.y = 0.56;
  g.add(pot, soil);

  const frondGeo = createFernFrondGeometry(0.86);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + (i % 2) * 0.2;
    const frond = new THREE.Mesh(frondGeo, leafMat);
    frond.position.set(Math.cos(a) * 0.06, 0.56, Math.sin(a) * 0.06);
    frond.rotation.y = a;
    frond.rotation.x = i % 2 === 0 ? -0.18 : 0.08;
    const sc = 0.85 + (i % 3) * 0.18;
    frond.scale.setScalar(sc);
    g.add(frond);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Builds a composite holographic wayfinding kiosk pointing to town landmarks.
 */
export function createWayfindingKiosk(
  title: string,
  subtitle: string,
  arrow: string,
  yaw = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.rotation.y = yaw;
  const metal = new THREE.MeshStandardMaterial({ color: 0x222c37, roughness: 0.38, metalness: 0.72 });
  const cyan = new THREE.MeshStandardMaterial({
    color: 0x8ef5ff,
    emissive: 0x29cff2,
    emissiveIntensity: 1.25,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.25, 0.85), metal);
  base.position.y = 0.125;
  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.32), metal);
  pillarL.position.set(-0.98, 1.65, 0);
  pillarL.castShadow = true;
  const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.32), metal);
  pillarR.position.set(0.98, 1.65, 0);
  pillarR.castShadow = true;
  const screenMat = new THREE.MeshStandardMaterial({
    map: createWayfindingTexture(title, subtitle, arrow),
    emissive: 0x164459,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 0.14), screenMat);
  screen.position.y = 2.45;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.14, 0.42), cyan);
  cap.position.y = 3.12;
  g.add(base, pillarL, pillarR, screen, cap);
  return g;
}

/**
 * Populates the enlarged 2055 town with InstancedMesh multi-tier trees,
 * streetlamps, slatted park benches, mid-rise avenue shops, colonnades,
 * parked hover-cars, and wayfinding kiosks.
 */
export function createTownDistrictProps(
  maxAnisotropy: number,
  shadowTex: THREE.CanvasTexture,
): {
  group: THREE.Group;
  colliders: WallBox[];
} {
  const group = new THREE.Group();
  const colliders: WallBox[] = [];
  const baseY = groundHeightAt(0, 0);
  group.position.set(0, baseY, 0);

  // Shared materials with stylized anime Toon/Fresnel rim highlights
  const trav = createTravertineTextures(maxAnisotropy);
  const stoneMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({
      map: trav.map,
      bumpMap: trav.bumpMap,
      bumpScale: 0.04,
      roughness: 0.76,
    }),
    { rimColor: 0x8be4ff, rimPower: 3.4, rimStrength: 0.26, toonStrength: 0.54 },
  );
  const darkMetal = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.42, metalness: 0.65 }),
    { rimColor: 0x87e4ff, rimPower: 3.2, rimStrength: 0.28, toonStrength: 0.48 },
  );
  const woodMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0x8d5e37, roughness: 0.72 }),
    { rimColor: 0xffd599, rimPower: 3.2, rimStrength: 0.24, toonStrength: 0.58 },
  );
  const warmGlow = new THREE.MeshStandardMaterial({
    color: 0xfff3d0,
    emissive: 0xffbc48,
    emissiveIntensity: 2.15,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x9bd2e8,
    emissive: 0x2c4b66,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.55,
    transparent: true,
    opacity: 0.72,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0xb2f8ff,
    emissive: 0x35d6ff,
    emissiveIntensity: 1.75,
  });

  // --- 1. INSTANCED MULTI-TIER SCULPTED TREES (Boulevards + South Park + Perimeter Groves) ---
  const buildingClearBoxes: [number, number, number, number][] = [
    // Downtime Cafe + West patio
    [51.5, 79.0, -19.0, 2.5],
    // Solis Villa, Harbor Loft, Veridian House + front porches
    [-59.8, -46.5, 8.8, 19.2],
    [-59.8, -46.5, -27.2, -16.8],
    [-87.8, -74.5, 10.8, 21.2],
    // North Outpost Watchtower
    [24.5, 35.5, -61.5, -50.5],
    // Citadel Spire
    [-21, 21, -125, -83],
    // 6 Commercial Avenue Shops (with 2m awning/perimeter margin)
    [27, 45, -29.5, -14.5],
    [26.5, 45.5, 14.5, 29.5],
    [45, 63, 14.5, 29.5],
    [-44, -24, -46, -30],
    [23, 41, 46, 62],
    [-41, -23, 46, 62],
    // 16 Outer Skyline Skyscrapers (with 2.5m margin)
    [-98.5, -73.5, -92.5, -67.5],
    [-103.5, -80.5, -57.5, -34.5],
    [-108.5, -87.5, -25.5, -2.5],
    [-104.5, -79.5, 22.5, 45.5],
    [-93.5, -70.5, 62.5, 85.5],
    [74.5, 101.5, -88.5, -63.5],
    [82.5, 105.5, -51.5, -28.5],
    [83.5, 108.5, 6.5, 29.5],
    [76.5, 99.5, 44.5, 67.5],
    [50.5, 73.5, 67.5, 88.5],
    [-66.5, -41.5, -94.5, -73.5],
    [41.5, 66.5, -94.5, -73.5],
    [-63.5, -40.5, 73.5, 94.5],
    [21.5, 42.5, -98.5, -77.5],
    [-42.5, -21.5, -98.5, -77.5],
    [65.5, 86.5, -43.5, -24.5],
  ];
  const isTreeClear = (tx: number, tz: number): boolean => {
    if (Math.hypot(tx, tz) < 25.5) return false;
    if (Math.abs(tx) < 8.4 || Math.abs(tz) < 8.4) return false;
    for (let i = 0; i < buildingClearBoxes.length; i++) {
      const [minX, maxX, minZ, maxZ] = buildingClearBoxes[i];
      if (tx >= minX && tx <= maxX && tz >= minZ && tz <= maxZ) return false;
    }
    return true;
  };

  const treeCoords: [number, number, number][] = [];
  // East Avenue lining toward Downtime Cafe (leave entrance plaza at x > 48 wide open!)
  for (let x = 28; x <= 46; x += 8.5) {
    if (isTreeClear(x, 8.8)) treeCoords.push([x, 8.8, 1.0]);
    if (isTreeClear(x, -8.8)) treeCoords.push([x, -8.8, 1.0]);
  }
  // West Avenue lining toward Residential Quarter (skip trees in front of/inside Solis Villa & Veridian House)
  for (let x = -28; x >= -88; x -= 10) {
    if (isTreeClear(x, 9.2)) treeCoords.push([x, 9.2, 1.05]);
    if (isTreeClear(x, -9.2)) treeCoords.push([x, -9.2, 1.0]);
  }
  // North Avenue lining toward Citadel Spire
  for (let z = -30; z >= -82; z -= 10.5) {
    if (isTreeClear(9.4, z)) treeCoords.push([9.4, z, 1.05]);
    if (isTreeClear(-9.4, z)) treeCoords.push([-9.4, z, 1.0]);
  }
  // South Promenade Park & District groves (verified clear of shops, houses, and skyscrapers)
  for (const [tx, tz, s] of [
    [-16, 42, 1.15],
    [16, 42, 1.1],
    [-21, 66, 1.2],
    [21, 66, 1.2],
    [-16, 76, 1.15],
    [16, 76, 1.15],
    [-34, 72, 1.3],
    [34, 72, 1.25],
    [-26, 94, 1.1],
    [26, 94, 1.1],
    [-46, 36, 1.15],
    [-68, 28, 1.2],
    [-70, -14, 1.18],
    [48, -32, 1.15],
    [81, -18, 1.1],
    [79, 14, 1.1],
  ]) {
    if (isTreeClear(tx, tz)) treeCoords.push([tx, tz, s]);
  }
  // Natural outer coastal greenbelt ring (skip road axes, skyscrapers, and Citadel)
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const dist = 104 + (i % 3) * 3.5;
    const tx = Math.cos(a) * dist;
    const tz = Math.sin(a) * dist;
    if (Math.abs(tx) < 12 || Math.abs(tz) < 12) continue;
    if (!isTreeClear(tx, tz)) continue;
    treeCoords.push([tx, tz, 1.05 + (i % 4) * 0.14]);
  }

  const trunkGeo = createSculptedTreeBranchingTrunkGeometry(3.2);
  const trunkMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.9 }),
    { rimColor: 0xffd59e, rimPower: 3.2, rimStrength: 0.24, toonStrength: 0.58 },
  );
  const crownLowGeo = createSculptedLeafClusterGeometry(11);
  const crownTopGeo = createSculptedLeafClusterGeometry(27);
  const foliageTex = createPainterlyFoliageTexture();
  const foliageMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: foliageTex,
      roughness: 0.82,
    }),
    {
      rimColor: 0x8af2c8,
      rimPower: 2.7,
      rimStrength: 0.38,
      toonStrength: 0.66,
      windAmp: 0.14,
    },
  );
  const curbGeo = new THREE.CylinderGeometry(1.12, 1.28, 0.28, 12);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const crownsLow = new THREE.InstancedMesh(crownLowGeo, foliageMat, treeCoords.length);
  const crownsTop = new THREE.InstancedMesh(crownTopGeo, foliageMat, treeCoords.length);
  const curbs = new THREE.InstancedMesh(curbGeo, darkMetal, treeCoords.length);

  trunks.castShadow = true;
  trunks.receiveShadow = true;
  crownsLow.castShadow = true;
  crownsTop.castShadow = false;

  const palette = [0x3d7d49, 0x4e9154, 0x346f4a, 0x629b58];
  treeCoords.forEach(([tx, tz, s], idx) => {
    const ty = groundHeightAt(tx, tz) - baseY;
    _dummy.position.set(tx, ty + 0.14, tz);
    _dummy.rotation.set(0, idx * 0.9, 0);
    _dummy.scale.setScalar(s);
    _dummy.updateMatrix();
    trunks.setMatrixAt(idx, _dummy.matrix);

    // Lower broad scalloped leaf crown resting naturally over the 3 forked branches
    _dummy.position.set(tx, ty + 3.65 * s, tz);
    _dummy.scale.set(1.25 * s, 0.92 * s, 1.25 * s);
    _dummy.updateMatrix();
    crownsLow.setMatrixAt(idx, _dummy.matrix);

    // Upper sunlit asymmetric leaf crown
    _dummy.position.set(tx + 0.48 * s, ty + 4.95 * s, tz - 0.32 * s);
    _dummy.scale.set(0.86 * s, 0.78 * s, 0.86 * s);
    _dummy.updateMatrix();
    crownsTop.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(tx, ty + 0.14, tz);
    _dummy.scale.setScalar(s * 0.95);
    _dummy.updateMatrix();
    curbs.setMatrixAt(idx, _dummy.matrix);

    _color.setHex(palette[idx % palette.length]);
    crownsLow.setColorAt(idx, _color);
    _color.offsetHSL(0.02, 0.04, 0.09);
    crownsTop.setColorAt(idx, _color);

    // Solid tree trunk collider so players never walk straight through trees!
    const tr = 0.46 * s;
    colliders.push({ minX: tx - tr, maxX: tx + tr, minZ: tz - tr, maxZ: tz + tr });
  });
  trunks.instanceMatrix.needsUpdate = true;
  crownsLow.instanceMatrix.needsUpdate = true;
  crownsTop.instanceMatrix.needsUpdate = true;
  curbs.instanceMatrix.needsUpdate = true;
  if (crownsLow.instanceColor) crownsLow.instanceColor.needsUpdate = true;
  if (crownsTop.instanceColor) crownsTop.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crownsLow.computeBoundingSphere();
  crownsTop.computeBoundingSphere();
  curbs.computeBoundingSphere();
  group.add(trunks, crownsLow, crownsTop, curbs);

  // Decorative flowering shrubs tucked along South Park, Sanctuary Hills & Downtime Cafe approach
  for (const [bx, bz, col] of [
    [-12, 34, 0x9ef6ff],
    [12, 34, 0xffb8d9],
    [48, -11, 0x9ef6ff],
    [49, 11.5, 0xffd9a0],
    [-20, 46, 0xffb8d9],
    [20, 46, 0xffe49c],
    [29, 36, 0xffb8d9],
    [-29, 36, 0x9ef6ff],
  ] as [number, number, number][]) {
    const bush = createFloweringBush(1.15, col);
    bush.position.set(bx, groundHeightAt(bx, bz) - baseY, bz);
    group.add(bush);
  }

  // --- 1B. ANCIENT MAGITECH SANCTUARY RUINS & STEPPING-STONE PATHWAYS (Rolling Park Hills!) ---
  const mossRockMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0x62707a, roughness: 0.88, flatShading: true }),
    { rimColor: 0x8ae8ff, rimPower: 3.1, rimStrength: 0.28, toonStrength: 0.62 },
  );
  for (const side of [-1, 1]) {
    const rx = side * 25;
    const rz = 38;
    const ry = groundHeightAt(rx, rz) - baseY;
    const ruinGroup = new THREE.Group();
    ruinGroup.position.set(rx, ry, rz);
    ruinGroup.rotation.y = side > 0 ? -0.42 : 0.42;

    // Stepped ancient altar dais
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.65, 0.34, 8), stoneMat);
    dais.position.y = 0.12;
    dais.receiveShadow = true;
    dais.castShadow = true;
    ruinGroup.add(dais);

    // Twin weathered stone archway columns + carved lintel & glowing Aether keystone
    for (const px of [-2.1, 2.1]) {
      const col = new THREE.Mesh(createFlutedPedestalGeometry(0.46, 0.34, 3.3), stoneMat);
      col.position.set(px, 0.25, 0);
      col.castShadow = true;
      col.receiveShadow = true;
      ruinGroup.add(col);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.54, 0.82), stoneMat);
    lintel.position.set(0, 3.72, 0);
    lintel.castShadow = true;
    ruinGroup.add(lintel);

    const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.3, 0.58), darkMetal);
    upperBeam.position.set(0, 4.1, 0);
    ruinGroup.add(upperBeam);

    const sigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), cyanMat);
    sigil.position.set(0, 3.18, 0);
    ruinGroup.add(sigil);

    // Sculpted mossy rune rocks & weathered broken half-pillar
    const brokenCol = new THREE.Mesh(createFlutedPedestalGeometry(0.4, 0.3, 1.65), stoneMat);
    brokenCol.position.set(side * -2.9, 0.05, 1.7);
    brokenCol.rotation.z = side * 0.12;
    brokenCol.castShadow = true;
    ruinGroup.add(brokenCol);

    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), mossRockMat);
    boulder.scale.set(1.2, 0.72, 1.0);
    boulder.position.set(side * 2.8, 0.24, -1.6);
    boulder.castShadow = true;
    ruinGroup.add(boulder);

    group.add(mergeStaticGroupByMaterial(ruinGroup));

    // Solid colliders for the archway pillars
    const ang = ruinGroup.rotation.y;
    for (const px of [-2.1, 2.1]) {
      const wx = rx + Math.cos(ang) * px;
      const wz = rz - Math.sin(ang) * px;
      colliders.push({ minX: wx - 0.55, maxX: wx + 0.55, minZ: wz - 0.55, maxZ: wz + 0.55 });
    }

    // Carved stone stepping-stones winding gently from the South Promenade sidewalk up to the ruins!
    for (let st = 0; st < 7; st++) {
      const tNorm = st / 6;
      const sx = THREE.MathUtils.lerp(side * 8.2, rx - side * 2.4, tNorm);
      const sz = THREE.MathUtils.lerp(34.5, 37.6, tNorm) + Math.sin(st * 1.1) * 0.65;
      const sy = groundHeightAt(sx, sz) - baseY;
      const paver = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.76, 0.16, 7),
        st % 3 === 1 ? darkMetal : stoneMat,
      );
      paver.position.set(sx, sy + 0.04, sz);
      paver.rotation.y = st * 0.55;
      paver.receiveShadow = true;
      group.add(paver);
      if (st % 2 === 1) {
        const runeGlow = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 12), cyanMat);
        runeGlow.rotation.x = -Math.PI / 2;
        runeGlow.position.set(sx, sy + 0.13, sz);
        group.add(runeGlow);
      }
    }
  }

  // --- 2. INSTANCED SWAN-NECK ORNATE MAGITECH STREETLAMPS ---
  const lampSpots: [number, number, number][] = [];
  for (let x = 28; x <= 96; x += 17) {
    lampSpots.push([x, 6.4, Math.PI]);
    // Skip x = 62 north side because Downtime Cafe occupies (x: 59..77, z: -16..0)
    if (x !== 62) lampSpots.push([x, -6.4, 0]);
  }
  for (let x = -28; x >= -96; x -= 17) {
    lampSpots.push([x, 6.4, Math.PI]);
    // Skip x = -96 north side because Tower 2 occupies (x: -106..-90, z: -23..-5)
    if (x !== -96) lampSpots.push([x, -6.4, 0]);
  }
  for (let z = 30; z <= 98; z += 17) {
    lampSpots.push([6.4, z, -Math.PI / 2], [-6.4, z, Math.PI / 2]);
  }
  for (let z = -30; z >= -90; z -= 17) {
    lampSpots.push([6.4, z, -Math.PI / 2], [-6.4, z, Math.PI / 2]);
  }

  const basePedGeo = createFlutedPedestalGeometry(0.28, 0.14, 0.72);
  const poleGeo = new THREE.CylinderGeometry(0.075, 0.12, 5.2, 10);
  const armGeo = createCurvedLampArmGeometry();
  const lanternCapGeo = new THREE.ConeGeometry(0.32, 0.36, 6);
  const bulbGeo = new THREE.OctahedronGeometry(0.24, 0);

  const bases = new THREE.InstancedMesh(basePedGeo, darkMetal, lampSpots.length);
  const poles = new THREE.InstancedMesh(poleGeo, darkMetal, lampSpots.length);
  const arms = new THREE.InstancedMesh(armGeo, darkMetal, lampSpots.length);
  const caps = new THREE.InstancedMesh(lanternCapGeo, darkMetal, lampSpots.length);
  const bulbs = new THREE.InstancedMesh(bulbGeo, warmGlow, lampSpots.length);

  lampSpots.forEach(([lx, lz, rot], idx) => {
    _dummy.position.set(lx, 0, lz);
    _dummy.rotation.set(0, rot, 0);
    _dummy.scale.setScalar(1);
    _dummy.updateMatrix();
    bases.setMatrixAt(idx, _dummy.matrix);
    arms.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(lx, 2.7, lz);
    _dummy.updateMatrix();
    poles.setMatrixAt(idx, _dummy.matrix);

    const dx = Math.sin(rot) * 1.18;
    const dz = Math.cos(rot) * 1.18;
    _dummy.position.set(lx + dx, 5.95, lz + dz);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    caps.setMatrixAt(idx, _dummy.matrix);

    _dummy.position.set(lx + dx, 5.58, lz + dz);
    _dummy.scale.set(0.85, 1.25, 0.85);
    _dummy.updateMatrix();
    bulbs.setMatrixAt(idx, _dummy.matrix);
  });
  bases.instanceMatrix.needsUpdate = true;
  poles.instanceMatrix.needsUpdate = true;
  arms.instanceMatrix.needsUpdate = true;
  caps.instanceMatrix.needsUpdate = true;
  bulbs.instanceMatrix.needsUpdate = true;
  bases.computeBoundingSphere();
  poles.computeBoundingSphere();
  arms.computeBoundingSphere();
  caps.computeBoundingSphere();
  bulbs.computeBoundingSphere();
  group.add(bases, poles, arms, caps, bulbs);

  // --- 3. SCULPTED CURVED PARK BENCHES (grounded, clear of lamps/trees/roads, facing walkways & fountain) ---
  const benchBrass = new THREE.MeshStandardMaterial({ color: 0xd9b05a, roughness: 0.22, metalness: 0.92 });
  const benchSpots: [number, number, number][] = [
    // Nexus Central Plaza inner ring facing directly toward the fountain core (0, 0)
    [-10.5, 10.5, Math.atan2(10.5, -10.5)],
    [10.5, 10.5, Math.atan2(-10.5, -10.5)],
    [-10.5, -10.5, Math.atan2(10.5, 10.5)],
    [10.5, -10.5, Math.atan2(-10.5, 10.5)],
    // South Promenade Park alcoves midway between streetlamps (z = 30, 47, 64, 81) facing the promenade
    [-7.8, 38.5, Math.PI / 2],
    [7.8, 38.5, -Math.PI / 2],
    [-7.8, 55.5, Math.PI / 2],
    [7.8, 55.5, -Math.PI / 2],
    // East Avenue approach to Downtime Cafe (past the tree line at x = 45, clear of cafe patio & portal at x = 53.5)
    [49.5, 7.8, Math.PI],
    [49.5, -7.8, 0],
  ];
  for (const [bx, bz, rot] of benchSpots) {
    const bench = createSculptedParkBench(darkMetal, woodMat, benchBrass);
    bench.position.set(bx, 0, bz);
    bench.rotation.y = rot;
    group.add(mergeStaticGroupByMaterial(bench));
    // Solid oriented bench collider with walkable/jumpable seat surface!
    const c = Math.abs(Math.cos(rot));
    const s = Math.abs(Math.sin(rot));
    const halfX = c * 1.15 + s * 0.42;
    const halfZ = s * 1.15 + c * 0.42;
    colliders.push({
      minX: bx - halfX,
      maxX: bx + halfX,
      minZ: bz - halfZ,
      maxZ: bz + halfZ,
      topY: baseY + 0.52,
    });
  }

  // --- 4. MID-RISE COMMERCIAL AVENUE SHOPS (Between Nexus Plaza & Downtime Cafe!) ---
  const shopTexA = createTowerFacadeTextures('#233852', 3);
  const shopMatA = new THREE.MeshStandardMaterial({
    map: shopTexA.map,
    emissive: 0xffffff,
    emissiveMap: shopTexA.emissiveMap,
    emissiveIntensity: 1.0,
    roughnessMap: shopTexA.roughnessMap,
    roughness: 0.85,
    metalness: 0.38,
  });
  // Shared warm storefront window material across all 6 commercial shops (zero duplicate shader compiles!)
  const sharedShopWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffd79a,
    emissive: 0xd69445,
    emissiveIntensity: 0.62,
    roughness: 0.16,
    metalness: 0.28,
    transparent: true,
    opacity: 0.78,
  });
  const shops: { x: number; z: number; w: number; h: number; d: number; label: string; accent: string; side: number }[] = [
    { x: 36, z: -22, w: 14, h: 14, d: 11, label: 'AETHER TECH', accent: '#48D5F5', side: 1 },
    { x: 36, z: 22, w: 15, h: 11, d: 11, label: 'SOLARIS GALLERY', accent: '#F0BC56', side: -1 },
    { x: 54, z: 22, w: 14, h: 15, d: 11, label: 'NOVA ATELIER', accent: '#75E3B3', side: -1 },
    { x: -34, z: -38, w: 16, h: 16, d: 12, label: 'CIVIC ARCHIVES', accent: '#62BCE8', side: 1 },
    { x: 32, z: 54, w: 14, h: 10, d: 12, label: 'BAY MARKET', accent: '#F29F4B', side: -1 },
    { x: -32, z: 54, w: 14, h: 11, d: 12, label: 'BOTANIC LAB', accent: '#62DB8D', side: 1 },
  ];

  for (const s of shops) {
    const sg = new THREE.Group();
    sg.position.set(s.x, 0, s.z);

    // Ground stone podium with warmly backlit storefront window band
    const base = new THREE.Mesh(new THREE.BoxGeometry(s.w, 4.2, s.d), stoneMat);
    base.position.y = 2.1;
    base.castShadow = true;
    base.receiveShadow = true;
    sg.add(base);

    const windowBand = new THREE.Mesh(
      new THREE.BoxGeometry(s.w - 1.2, 2.8, s.d + 0.14),
      sharedShopWindowMat,
    );
    windowBand.position.y = 2.0;
    sg.add(windowBand);

    // Upper facade tower massing
    const upper = new THREE.Mesh(new THREE.BoxGeometry(s.w - 0.8, s.h - 4.2, s.d - 0.8), shopMatA);
    upper.position.y = 4.2 + (s.h - 4.2) / 2;
    upper.castShadow = true;
    upper.receiveShadow = true;
    sg.add(upper);

    // Roof crown & solar array box
    const crown = new THREE.Mesh(new THREE.BoxGeometry(s.w, 0.7, s.d), darkMetal);
    crown.position.y = s.h + 0.35;
    sg.add(crown);
    const solar = new THREE.Mesh(new THREE.BoxGeometry(s.w * 0.55, 0.35, s.d * 0.5), glassMat);
    solar.position.set(0, s.h + 0.9, 0);
    solar.rotation.x = 0.22;
    sg.add(solar);

    // Facing awning + crisp luminous backlit sign facing the boulevard
    const faceZ = s.side * (s.d / 2 + 0.15);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(s.w - 1.6, 0.24, 1.8), darkMetal);
    awning.position.set(0, 3.85, s.side * (s.d / 2 + 0.85));
    sg.add(awning);

    const shopTex = createShopSignTexture(s.label, s.accent);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(s.w * 0.72, 1.65),
      new THREE.MeshStandardMaterial({
        map: shopTex,
        emissive: 0xffffff,
        emissiveMap: shopTex,
        emissiveIntensity: 0.85,
      }),
    );
    sign.position.set(0, 4.95, faceZ);
    sign.rotation.y = s.side > 0 ? 0 : Math.PI;
    sg.add(sign);

    group.add(mergeStaticGroupByMaterial(sg));
    // Solid collider encompassing the entire building footprint
    colliders.push({
      minX: s.x - s.w / 2 - 0.1,
      maxX: s.x + s.w / 2 + 0.1,
      minZ: s.z - s.d / 2 - 0.1,
      maxZ: s.z + s.d / 2 + 0.1,
    });
  }

  // --- 5. GRAND SCULPTED ROMAN-MAGITECH CIVIC ARCHES framing Nexus Central Plaza (merged + solid columns!) ---
  for (const [cx, cz, ry] of [
    [25, 0, Math.PI / 2],
    [-25, 0, Math.PI / 2],
    [0, -25, 0],
    [0, 25, 0],
  ]) {
    const arch = createSculptedCivicArch(stoneMat, darkMetal, benchBrass, cyanMat, warmGlow);
    arch.position.set(cx, 0, cz);
    arch.rotation.y = ry;
    group.add(mergeStaticGroupByMaterial(arch));
    // Solid colliders on both archway pillars so players walk under the arch, never through columns!
    for (const side of [-6.9, 6.9]) {
      const px = cx + Math.cos(ry) * side;
      const pz = cz - Math.sin(ry) * side;
      colliders.push({ minX: px - 1.15, maxX: px + 1.15, minZ: pz - 1.15, maxZ: pz + 1.15 });
    }
  }

  // --- 6. PARKED SLEEK 2055 HOVER-VEHICLES ALONG AVENUE BAYS (merged + properly oriented colliders!) ---
  const parkedCars: [number, number, number, number][] = [
    [32, 3.3, Math.PI / 2, 0xe8edf2],
    [45, -3.3, -Math.PI / 2, 0x26547c],
    [54, 3.3, Math.PI / 2, 0xc7443e],
    [-34, -3.3, -Math.PI / 2, 0x3b6e58],
    [-42, 3.3, Math.PI / 2, 0xd9a441],
    [3.3, -44, 0, 0x2d3b4c],
    [-3.3, 46, Math.PI, 0xe6e0d4],
  ];
  for (const [vx, vz, vyaw, color] of parkedCars) {
    const car = createHoverVehicle(color, shadowTex);
    car.position.set(vx, 0, vz);
    car.rotation.y = vyaw;
    group.add(mergeStaticGroupByMaterial(car));
    // Properly oriented car bounding box (4.8m length x 2.3m width) with jumpable/walkable roof surface!
    const c = Math.abs(Math.cos(vyaw));
    const s = Math.abs(Math.sin(vyaw));
    const halfX = c * 1.15 + s * 2.4;
    const halfZ = s * 1.15 + c * 2.4;
    colliders.push({
      minX: vx - halfX,
      maxX: vx + halfX,
      minZ: vz - halfZ,
      maxZ: vz + halfZ,
      topY: baseY + 1.28,
    });
  }

  // --- 7. HOLOGRAPHIC WAYFINDING KIOSKS (solid colliders!) ---
  const kioskSpecs: [number, number, number, string, string, string][] = [
    [21, 7.6, -Math.PI / 2, 'DOWNTIME CAFE', 'Casino · 2F · Portal · 68m', '→'],
    [-7.6, -22, 0, 'CITADEL SPIRE', 'North District · 96m', '↑'],
    [-21, -7.6, Math.PI / 2, 'RESIDENTIAL', 'Solis Villa · Harbor Loft', '←'],
    [7.6, 22, Math.PI, 'HARBOR PIER', 'South Park · Marina Bay', '↓'],
  ];
  for (const [kx, kz, kyaw, title, sub, arr] of kioskSpecs) {
    const k = createWayfindingKiosk(title, sub, arr, kyaw);
    k.position.set(kx, 0, kz);
    group.add(mergeStaticGroupByMaterial(k));
    const c = Math.abs(Math.cos(kyaw));
    const s = Math.abs(Math.sin(kyaw));
    const halfX = c * 1.2 + s * 0.45;
    const halfZ = s * 1.2 + c * 0.45;
    colliders.push({ minX: kx - halfX, maxX: kx + halfX, minZ: kz - halfZ, maxZ: kz + halfZ });
  }

  return { group, colliders };
}
