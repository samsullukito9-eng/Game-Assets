// Enlarged 2055 Magitech Open-World Metropolis:
// - Nexus Central Plaza (radius 24, bump-mapped compass paving, fountain with water jets, split-monolith obelisk, banners)
// - Wide 216m asphalt/travertine boulevards radiating N/S/E/W with crosswalks & glowing lane guides
// - Monumental Citadel Spire (0, -104), 16 skyscrapers, double sky-bridges, 6 animated shuttles, mountain horizon
// - Upgraded enterable modern 2055 houses with travertine/wood PBR maps, glass accents & rooftop solar panels
// - Extended South Promenade Harbor Pier (z = 112..136) with moored hover-skiff
import * as THREE from 'three';
import { applyAnimeToonRim } from './animeShader';
import type { WallBox } from './buildings';
import {
  createFountainWaterShaderMaterial,
  createMistTexture,
} from './atmosphere';
import {
  createBoulevardRoadTextures,
  createNexusBannerTexture,
  createNexusPlazaFloorTextures,
  createTowerFacadeTextures,
  createTravertineTextures,
  createWoodSlatTextures,
  groundHeightAt,
} from './terrain';
import {
  createCrescentFinGeometry,
  createDeltaShuttleGeometry,
  createFloweringBush,
  createFlutedPedestalGeometry,
  createFountainBowlGeometry,
  createSculptedBoatHullGeometry,
  createSculptedTrunkGeometry,
  createSoftFoliagePuffGeometry,
  mergeStaticGroupByMaterial,
} from './stylizedAssets';
import { createPottedPlant } from './worldProps';

function addBox(
  group: THREE.Group,
  colliders: WallBox[],
  ox: number,
  oz: number,
  lx: number,
  ly: number,
  lz: number,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  register = true,
) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(lx, ly, lz);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  if (register) {
    // Ensure thin wall slabs register at least 0.56m thickness to prevent clipping
    const cw = w < 0.6 ? 0.56 : w;
    const cd = d < 0.6 ? 0.56 : d;
    colliders.push({
      minX: ox + lx - cw / 2,
      maxX: ox + lx + cw / 2,
      minZ: oz + lz - cd / 2,
      maxZ: oz + lz + cd / 2,
    });
  }
  return m;
}

/**
 * Nexus Central Plaza at (0, 0) — monumental town center with fountain water arcs & 216m boulevards.
 */
export function createNexusCentralPlaza(
  maxAnisotropy: number,
  shadowTex: THREE.CanvasTexture,
): {
  group: THREE.Group;
  colliders: WallBox[];
  coreCrystal: THREE.Mesh;
  coreHalo: THREE.Mesh;
  fountainJets: THREE.Mesh[];
  fountainWaterUniforms: { uTime: { value: number } };
  mistSprites: { sprite: THREE.Sprite; baseAngle: number; radius: number; phase: number; speed: number }[];
} {
  const group = new THREE.Group();
  const colliders: WallBox[] = [];
  const fountainJets: THREE.Mesh[] = [];
  const mistSprites: { sprite: THREE.Sprite; baseAngle: number; radius: number; phase: number; speed: number }[] = [];
  const baseY = groundHeightAt(0, 0);
  group.position.set(0, baseY, 0);

  const trav = createTravertineTextures(maxAnisotropy);
  const stoneMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({
      map: trav.map,
      bumpMap: trav.bumpMap,
      bumpScale: 0.045,
      roughness: 0.68,
      metalness: 0.06,
    }),
    { rimColor: 0x8be4ff, rimPower: 3.3, rimStrength: 0.28, toonStrength: 0.52 },
  );
  const darkSlate = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0x242e3b, roughness: 0.48, metalness: 0.34 }),
    { rimColor: 0x7be0ff, rimPower: 3.2, rimStrength: 0.26, toonStrength: 0.46 },
  );
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9b05a, roughness: 0.2, metalness: 0.92 });
  const { material: fountainWaterMat, uniforms: fountainWaterUniforms } = createFountainWaterShaderMaterial();
  const jetMat = new THREE.MeshStandardMaterial({
    color: 0xc2f6ff,
    emissive: 0x45d8f8,
    emissiveIntensity: 0.95,
    roughness: 0.14,
    metalness: 0.18,
    transparent: true,
    opacity: 0.72,
  });
  const glowCyan = new THREE.MeshStandardMaterial({
    color: 0xb2f7ff,
    emissive: 0x35d9ff,
    emissiveIntensity: 1.9,
    roughness: 0.12,
  });
  const warmLamp = new THREE.MeshStandardMaterial({
    color: 0xfff0c2,
    emissive: 0xffba48,
    emissiveIntensity: 2.1,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    map: createNexusBannerTexture(),
    emissive: 0x0b1a2a,
    emissiveIntensity: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.62,
  });
  const foliageMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0x37663b, roughness: 0.86, flatShading: false }),
    { rimColor: 0x8ef5c8, rimPower: 2.8, rimStrength: 0.35, toonStrength: 0.62, windAmp: 0.08 },
  );
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4e3b2a, roughness: 0.92 });

  // Grand compass-inlaid plaza disk (radius 24m) with glowing dusk rune veins
  const plazaTex = createNexusPlazaFloorTextures(maxAnisotropy);
  const plazaDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(23.8, 24.5, 0.2, 64),
    applyAnimeToonRim(
      new THREE.MeshStandardMaterial({
        map: plazaTex.map,
        bumpMap: plazaTex.bumpMap,
        bumpScale: 0.035,
        emissive: 0xffffff,
        emissiveMap: plazaTex.emissiveMap,
        emissiveIntensity: 0.92,
        roughness: 0.34,
        metalness: 0.24,
      }),
      { rimColor: 0x6dd9ff, rimPower: 3.8, rimStrength: 0.22, toonStrength: 0.45 },
    ),
  );
  plazaDisk.position.y = -0.02;
  plazaDisk.receiveShadow = true;
  group.add(plazaDisk);

  // Subtle raised beveled dark-slate perimeter curb ring around the plaza
  const plazaCurb = new THREE.Mesh(
    new THREE.TorusGeometry(23.95, 0.26, 8, 64),
    darkSlate,
  );
  plazaCurb.rotation.x = Math.PI / 2;
  plazaCurb.position.y = 0.06;
  group.add(plazaCurb);

  // Soft shadow under central fountain
  const fShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(15.2, 15.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 }),
  );
  fShadow.rotation.x = -Math.PI / 2;
  fShadow.position.y = 0.09;
  group.add(fShadow);

  // Central multi-tiered carved fountain basin
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(6.35, 6.8, 0.32, 48), darkSlate);
  step1.position.y = 0.16;
  step1.receiveShadow = true;
  group.add(step1);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(5.65, 5.95, 0.24, 48), stoneMat);
  step2.position.y = 0.42;
  step2.receiveShadow = true;
  group.add(step2);

  const basinRim = new THREE.Mesh(createFountainBowlGeometry(), stoneMat);
  basinRim.castShadow = true;
  basinRim.receiveShadow = true;
  group.add(basinRim);

  const brassCollar = new THREE.Mesh(new THREE.TorusGeometry(5.16, 0.11, 10, 48), brassMat);
  brassCollar.rotation.x = Math.PI / 2;
  brassCollar.position.y = 1.14;
  group.add(brassCollar);

  const waterLedRing = new THREE.Mesh(new THREE.TorusGeometry(4.72, 0.06, 8, 48), glowCyan);
  waterLedRing.rotation.x = Math.PI / 2;
  waterLedRing.position.y = 1.01;
  group.add(waterLedRing);

  const waterPool = new THREE.Mesh(new THREE.CircleGeometry(4.88, 48), fountainWaterMat);
  waterPool.rotation.x = -Math.PI / 2;
  waterPool.position.y = 1.03;
  group.add(waterPool);

  colliders.push({ minX: -5.0, maxX: 5.0, minZ: -5.0, maxZ: 5.0, topY: baseY + 1.12 });

  // 8 Parabolic Fountain Water Jets (TubeGeometry) arching toward the monolith
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 4.25, 1.08, Math.sin(a) * 4.25),
      new THREE.Vector3(Math.cos(a) * 2.9, 3.25, Math.sin(a) * 2.9),
      new THREE.Vector3(Math.cos(a) * 1.4, 1.18, Math.sin(a) * 1.4),
    ]);
    const jet = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.085, 6, false), jetMat);
    group.add(jet);
    fountainJets.push(jet);
  }

  // Rising fountain mist sprites hovering softly around the basin
  const mistTex = createMistTexture();
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const r = 1.8 + (i % 3) * 1.05;
    const spMat = new THREE.SpriteMaterial({
      map: mistTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(spMat);
    sp.scale.set(2.2, 1.6, 1);
    sp.position.set(Math.cos(ang) * r, 1.45, Math.sin(ang) * r);
    group.add(sp);
    mistSprites.push({
      sprite: sp,
      baseAngle: ang,
      radius: r,
      phase: i * 0.7,
      speed: 0.65 + (i % 4) * 0.14,
    });
  }

  // Sculpted Genshin-Waypoint-inspired crescent obelisk monument rising from the fountain
  const plinth = new THREE.Mesh(createFlutedPedestalGeometry(2.35, 1.45, 2.2), darkSlate);
  plinth.position.y = 0.85;
  plinth.castShadow = true;
  group.add(plinth);

  const finGeo = createCrescentFinGeometry();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const fin = new THREE.Group();
    fin.rotation.y = a;
    const blade = new THREE.Mesh(finGeo, stoneMat);
    blade.position.set(1.05, 1.7, 0);
    blade.castShadow = true;
    fin.add(blade);
    const runeArc = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.08, 8, 22, 0.9), glowCyan);
    runeArc.position.set(-1.35, 6.2, 0);
    runeArc.rotation.z = -0.35;
    fin.add(runeArc);
    group.add(fin);
  }

  // Floating double-diamond crown + astrolabe crystal core
  const crownRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.09, 10, 36), brassMat);
  crownRing.rotation.x = Math.PI / 2;
  crownRing.position.y = 10.6;
  group.add(crownRing);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.68, 4.2, 8), brassMat);
  spire.position.y = 12.6;
  spire.castShadow = true;
  group.add(spire);

  const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 0), glowCyan);
  coreCrystal.position.y = 6.2;
  group.add(coreCrystal);

  const coreHalo = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.06, 10, 36), brassMat);
  coreHalo.position.y = 6.2;
  coreHalo.rotation.x = Math.PI / 3;
  group.add(coreHalo);

  // Ornate perimeter banner lampposts with curved pedestals & hexagonal lantern heads
  const bannerAngles = [0.42, 1.15, 1.98, 2.7, 3.56, 4.28, 5.12, 5.84];
  const bannerBaseGeo = createFlutedPedestalGeometry(0.36, 0.2, 0.9);
  for (const ang of bannerAngles) {
    const r = 19.2;
    const px = Math.cos(ang) * r;
    const pz = Math.sin(ang) * r;
    const lamp = new THREE.Group();
    lamp.position.set(px, 0, pz);
    lamp.lookAt(0, 0, 0);

    const poleBase = new THREE.Mesh(bannerBaseGeo, darkSlate);
    lamp.add(poleBase);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 6.4, 10), darkSlate);
    pole.position.y = 3.8;
    lamp.add(pole);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 8, 12), brassMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 6.4;
    lamp.add(collar);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 1.25, 6), darkSlate);
    head.position.y = 7.1;
    lamp.add(head);

    const slit = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), warmLamp);
    slit.scale.set(0.85, 1.4, 0.85);
    slit.position.y = 7.1;
    lamp.add(slit);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.48, 6), brassMat);
    cap.position.y = 7.92;
    lamp.add(cap);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.65, 8), brassMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(0, 5.6, 0.78);
    lamp.add(arm);

    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.9), bannerMat);
    banner.position.set(0, 4.0, 1.22);
    banner.rotation.y = Math.PI / 2;
    lamp.add(banner);

    group.add(lamp);
    colliders.push({
      minX: px - 0.5,
      maxX: px + 0.5,
      minZ: pz - 0.5,
      maxZ: pz + 0.5,
    });
  }

  // Raised corner stone planters with stylized cloud trees & glowing flowering shrubs
  const cornerTrunkGeo = createSculptedTrunkGeometry(2.7);
  const cornerPuff1 = createSoftFoliagePuffGeometry(1.85, 1);
  const cornerPuff2 = createSoftFoliagePuffGeometry(1.38, 2);
  const cornerPuff3 = createSoftFoliagePuffGeometry(1.12, 3);
  for (const [tx, tz] of [
    [-14.5, -14.5],
    [14.5, -14.5],
    [-14.5, 14.5],
    [14.5, 14.5],
  ]) {
    addBox(group, colliders, 0, 0, tx, 0.45, tz, 4.0, 0.85, 4.0, darkSlate, false);
    colliders.push({
      minX: tx - 2.15,
      maxX: tx + 2.15,
      minZ: tz - 2.15,
      maxZ: tz + 2.15,
      topY: baseY + 1.0,
    });
    const coping = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.2, 4.36), stoneMat);
    coping.position.set(tx, 0.9, tz);
    coping.receiveShadow = true;
    group.add(coping);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 3.4), trunkMat);
    soil.position.set(tx, 0.92, tz);
    group.add(soil);
    const trunk = new THREE.Mesh(cornerTrunkGeo, trunkMat);
    trunk.position.set(tx, 0.9, tz);
    trunk.castShadow = true;
    group.add(trunk);

    const crown1 = new THREE.Mesh(cornerPuff1, foliageMat);
    crown1.position.set(tx, 3.85, tz);
    crown1.castShadow = true;
    group.add(crown1);
    const crown2 = new THREE.Mesh(cornerPuff2, foliageMat);
    crown2.position.set(tx + 0.72, 4.85, tz - 0.35);
    crown2.castShadow = true;
    group.add(crown2);
    const crown3 = new THREE.Mesh(cornerPuff3, foliageMat);
    crown3.position.set(tx - 0.65, 4.55, tz + 0.45);
    crown3.castShadow = true;
    group.add(crown3);

    const bush = createFloweringBush(0.95, 0x99f2ff);
    bush.position.set(tx + 1.05, 0.92, tz + 0.95);
    group.add(bush);
  }

  // Wide 216m asphalt/travertine boulevards with bump depth & glowing cyan lane guides
  const roadTex = createBoulevardRoadTextures(maxAnisotropy);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex.map,
    bumpMap: roadTex.bumpMap,
    bumpScale: 0.04,
    emissive: 0xffffff,
    emissiveMap: roadTex.emissiveMap,
    emissiveIntensity: 1.02,
    roughness: 0.4,
    metalness: 0.22,
  });
  const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(216, 0.14, 11.4), roadMat);
  ewRoad.position.set(0, -0.04, 0);
  ewRoad.receiveShadow = true;
  group.add(ewRoad);

  const nsRoadGeo = new THREE.BoxGeometry(216, 0.14, 11.4);
  const nsRoad = new THREE.Mesh(nsRoadGeo, roadMat);
  nsRoad.rotation.y = Math.PI / 2;
  nsRoad.position.set(0, -0.045, 0);
  nsRoad.receiveShadow = true;
  group.add(nsRoad);

  // Subtle glowing crosswalk strips at all 4 plaza entrances
  const cwMat = new THREE.MeshStandardMaterial({
    color: 0xdce7f2,
    emissive: 0x3b6588,
    emissiveIntensity: 0.25,
    roughness: 0.7,
  });
  for (let s = -3.2; s <= 3.2; s += 1.28) {
    const cwE = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.04, 0.56), cwMat);
    cwE.position.set(25.8, 0.05, s);
    const cwW = cwE.clone();
    cwW.position.x = -25.8;
    const cwN = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 2.1), cwMat);
    cwN.position.set(s, 0.05, -25.8);
    const cwS = cwN.clone();
    cwS.position.z = 25.8;
    group.add(cwE, cwW, cwN, cwS);
  }

  return { group, colliders, coreCrystal, coreHalo, fountainJets, fountainWaterUniforms, mistSprites };
}

/**
 * Enlarged futuristic 2055 skyline spires, double sky-bridges, 6 animated shuttles,
 * and distant mountain horizon surrounding the metropolis.
 */
export function createSciFiSkylineAndBridges(): {
  group: THREE.Group;
  shuttles: { mesh: THREE.Group; radius: number; speed: number; height: number; phase: number }[];
  beacons: THREE.Mesh[];
  colliders: WallBox[];
} {
  const group = new THREE.Group();
  const colliders: WallBox[] = [];
  const beacons: THREE.Mesh[] = [];
  const baseY = groundHeightAt(0, 0);
  group.position.set(0, baseY, 0);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9aa3b0, roughness: 0.72, metalness: 0.08 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1e2836, roughness: 0.36, metalness: 0.65 });
  const towerTexBlue = createTowerFacadeTextures('#1E3452', 1);
  const towerTexSlate = createTowerFacadeTextures('#293647', 5);
  const towerTexTeal = createTowerFacadeTextures('#1B3F4F', 9);
  const towerMatA = new THREE.MeshStandardMaterial({
    map: towerTexBlue.map,
    emissive: 0xffffff,
    emissiveMap: towerTexBlue.emissiveMap,
    emissiveIntensity: 1.05,
    roughnessMap: towerTexBlue.roughnessMap,
    roughness: 0.85,
    metalness: 0.45,
  });
  const towerMatB = new THREE.MeshStandardMaterial({
    map: towerTexSlate.map,
    emissive: 0xffffff,
    emissiveMap: towerTexSlate.emissiveMap,
    emissiveIntensity: 0.95,
    roughnessMap: towerTexSlate.roughnessMap,
    roughness: 0.85,
    metalness: 0.42,
  });
  const towerMatC = new THREE.MeshStandardMaterial({
    map: towerTexTeal.map,
    emissive: 0xffffff,
    emissiveMap: towerTexTeal.emissiveMap,
    emissiveIntensity: 1.0,
    roughnessMap: towerTexTeal.roughnessMap,
    roughness: 0.85,
    metalness: 0.44,
  });
  const cyanGlow = new THREE.MeshStandardMaterial({
    color: 0xaaf7ff,
    emissive: 0x35d6ff,
    emissiveIntensity: 1.75,
  });
  const warmAccent = new THREE.MeshStandardMaterial({
    color: 0xffefc0,
    emissive: 0xffb347,
    emissiveIntensity: 1.6,
  });
  const redBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff9494,
    emissive: 0xff2b40,
    emissiveIntensity: 2.2,
  });

  // Grand monumental Citadel Spire framing the far north axis (0, -104) with sweeping flying buttresses
  const citadel = new THREE.Group();
  citadel.position.set(0, 0, -104);
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(16, 20, 34, 8), stoneMat);
  cBase.position.y = 17;
  citadel.add(cBase);
  // Sweeping gothic-scifi flying buttress arches
  for (let i = 0; i < 4; i++) {
    const ba = (i * Math.PI) / 2 + Math.PI / 4;
    const buttressGrp = new THREE.Group();
    buttressGrp.rotation.y = ba;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(19, 0, 0),
      new THREE.Vector3(16.5, 28, 0),
      new THREE.Vector3(10.5, 52, 0),
      new THREE.Vector3(8.5, 62, 0),
    ]);
    const archRib = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 1.45, 8, false), darkSteel);
    buttressGrp.add(archRib);
    const glowRib = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.45, 6, false), cyanGlow);
    glowRib.position.y = 0.6;
    buttressGrp.add(glowRib);
    citadel.add(buttressGrp);
  }
  const cMid = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 11.5, 58, 8), towerMatA);
  cMid.position.y = 50;
  citadel.add(cMid);
  const cTop = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 7.6, 34, 8), stoneMat);
  cTop.position.y = 86;
  citadel.add(cTop);
  const cHalo = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.42, 10, 48), cyanGlow);
  cHalo.rotation.x = Math.PI / 2;
  cHalo.position.y = 92;
  citadel.add(cHalo);
  const cHalo2 = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.28, 10, 40), warmAccent);
  cHalo2.rotation.x = Math.PI / 2;
  cHalo2.position.y = 104;
  citadel.add(cHalo2);
  const cFinial = new THREE.Mesh(new THREE.ConeGeometry(4.2, 30, 8), darkSteel);
  cFinial.position.y = 117;
  citadel.add(cFinial);
  const cBeacon = new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), cyanGlow);
  cBeacon.position.y = 132.5;
  citadel.add(cBeacon);
  beacons.push(cBeacon);
  const cStripe = new THREE.Mesh(new THREE.BoxGeometry(1.4, 76, 17.6), cyanGlow);
  cStripe.position.y = 46;
  citadel.add(cStripe);
  group.add(citadel);
  colliders.push({ minX: -15.5, maxX: 15.5, minZ: -114.5, maxZ: -93.5 });

  // 16 outer skyline towers with stepped tapered setbacks & faceted architectural crowns
  const towers: [number, number, number, number, number, number][] = [
    [-86, -80, 20, 56, 20, 0],
    [-92, -46, 18, 44, 18, 1],
    [-98, -14, 16, 36, 18, 2],
    [-92, 34, 20, 42, 18, 0],
    [-82, 74, 18, 34, 18, 1],
    [88, -76, 22, 62, 20, 0],
    [94, -40, 18, 48, 18, 2],
    [96, 18, 20, 46, 18, 1],
    [88, 56, 18, 38, 18, 0],
    [62, 78, 18, 32, 16, 2],
    [-54, -84, 20, 52, 16, 1],
    [54, -84, 20, 58, 16, 0],
    [-52, 84, 18, 34, 16, 2],
    [32, -88, 16, 46, 16, 1],
    [-32, -88, 16, 42, 16, 0],
    [76, -34, 16, 34, 14, 2],
  ];
  // Batch static outer skyline structures (excluding animated beacons & shuttles)
  const staticSkyline = new THREE.Group();
  const mats = [towerMatA, towerMatB, towerMatC];
  towers.forEach(([tx, tz, w, h, d, mIdx], idx) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);

    // Lower podium tier
    const podH = h * 0.24;
    const podium = new THREE.Mesh(new THREE.BoxGeometry(w, podH, d), stoneMat);
    podium.position.y = podH / 2;
    podium.receiveShadow = true;
    tGroup.add(podium);

    // Chamfered/octagonal-feeling mid shaft with tapered setback
    const midH = h * 0.62;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, midH, d * 0.88), mats[mIdx]);
    shaft.position.y = podH + midH / 2;
    shaft.receiveShadow = true;
    tGroup.add(shaft);

    // Corner sculpted vertical fins giving anime-sci-fi silhouette
    for (const [fx, fz] of [
      [-w * 0.44, -d * 0.44],
      [w * 0.44, -d * 0.44],
      [-w * 0.44, d * 0.44],
      [w * 0.44, d * 0.44],
    ]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(1.15, h * 0.9, 1.15), darkSteel);
      fin.position.set(fx, h * 0.45, fz);
      tGroup.add(fin);
    }

    // Upper tapered glass setback
    const topH = h * 0.2;
    const topTier = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.34, w * 0.46, topH, 8), mats[mIdx]);
    topTier.position.y = podH + midH + topH / 2 - 1.2;
    tGroup.add(topTier);

    const crownLight = new THREE.Mesh(
      new THREE.TorusGeometry(w * 0.4, 0.28, 8, 24),
      idx % 3 === 0 ? warmAccent : cyanGlow,
    );
    crownLight.rotation.x = Math.PI / 2;
    crownLight.position.y = podH + midH + 0.1;
    tGroup.add(crownLight);

    // Sculpted arched crown cap + tapered spire mast
    const spireCap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.32, 6.5, 8), darkSteel);
    spireCap.position.y = h + 3.2;
    tGroup.add(spireCap);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 7.2, 8), darkSteel);
    mast.position.y = h + 9.5;
    tGroup.add(mast);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.58, 8, 8),
      idx % 2 === 0 ? redBeaconMat : cyanGlow,
    );
    beacon.position.set(tx, h + 13.3, tz);
    group.add(beacon);
    beacons.push(beacon);

    staticSkyline.add(tGroup);
    colliders.push({
      minX: tx - w / 2,
      maxX: tx + w / 2,
      minZ: tz - d / 2,
      maxZ: tz + d / 2,
    });
  });

  // Dramatic Double Elevated Sky-Bridges spanning North Avenue with illuminated soffits
  const bridgeLow = new THREE.Mesh(new THREE.BoxGeometry(108, 2.8, 5.6), stoneMat);
  bridgeLow.position.set(0, 22, -74);
  staticSkyline.add(bridgeLow);
  const bridgeRail = new THREE.Mesh(new THREE.BoxGeometry(108, 0.5, 6.1), cyanGlow);
  bridgeRail.position.set(0, 23.6, -74);
  staticSkyline.add(bridgeRail);
  const bridgeUnder = new THREE.Mesh(new THREE.BoxGeometry(104, 0.3, 1.4), warmAccent);
  bridgeUnder.position.set(0, 20.5, -74);
  staticSkyline.add(bridgeUnder);

  const bridgeHigh = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, 96), darkSteel);
  bridgeHigh.position.set(93, 28, -28);
  staticSkyline.add(bridgeHigh);
  const bridgeHighRail = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.45, 96), cyanGlow);
  bridgeHighRail.position.set(93, 29.4, -28);
  staticSkyline.add(bridgeHighRail);

  // Distant scenic mountain silhouettes beyond the harbor bay (smooth blue-hour alpine peaks)
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x1d2e47,
    roughness: 0.94,
    metalness: 0.04,
  });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const dist = 240 + (i % 3) * 34;
    const mh = 66 + (i % 4) * 26;
    const m = new THREE.Mesh(new THREE.ConeGeometry(58 + (i % 3) * 20, mh, 12), mountainMat);
    m.position.set(Math.cos(a) * dist, mh / 2 - 6, Math.sin(a) * dist);
    staticSkyline.add(m);
  }
  group.add(mergeStaticGroupByMaterial(staticSkyline));

  // 6 Animated sleek swept-wing delta flying 2055 shuttles cruising high above the avenues
  const shuttles: { mesh: THREE.Group; radius: number; speed: number; height: number; phase: number }[] = [];
  const shuttleBodyMat = new THREE.MeshStandardMaterial({
    color: 0xdce7f2,
    roughness: 0.2,
    metalness: 0.78,
  });
  const shuttleGeo = createDeltaShuttleGeometry();
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Group();
    const hull = new THREE.Mesh(shuttleGeo, shuttleBodyMat);
    s.add(hull);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), darkSteel);
    canopy.scale.set(1.0, 0.52, 2.2);
    canopy.position.set(0, 0.36, 0.45);
    s.add(canopy);
    for (const sx of [-0.65, 0.65]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), cyanGlow);
      ring.position.set(sx, 0.18, -1.45);
      s.add(ring);
    }
    const headNav = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), warmAccent);
    headNav.position.set(0, 0.18, 2.15);
    s.add(headNav);
    group.add(s);
    shuttles.push({
      mesh: s,
      radius: 56 + i * 11,
      speed: 0.11 + (i % 3) * 0.04,
      height: 36 + i * 7,
      phase: i * 1.15,
    });
  }

  return { group, shuttles, beacons, colliders };
}

/**
 * Upgraded enterable modern 2055 residential house with travertine/wood PBR maps,
 * cantilevered glowing roof, rooftop garden & solar panel, exterior planter, and furnished interior.
 */
export function createEnterableModernHouse(
  ox: number,
  oz: number,
  accentColor: number,
  shadowTex: THREE.CanvasTexture,
  isSoftwareGl: boolean,
): { group: THREE.Group; colliders: WallBox[] } {
  const group = new THREE.Group();
  const colliders: WallBox[] = [];
  const baseY = groundHeightAt(ox, oz);
  group.position.set(ox, baseY, oz);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(12.2, 11.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.48 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  const trav = createTravertineTextures(4);
  const wood = createWoodSlatTextures(4);
  const wallMat = new THREE.MeshStandardMaterial({
    map: trav.map,
    bumpMap: trav.bumpMap,
    bumpScale: 0.03,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const slatMat = new THREE.MeshStandardMaterial({
    map: wood.map,
    bumpMap: wood.bumpMap,
    bumpScale: 0.04,
    roughness: 0.62,
  });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x2a3542, roughness: 0.48, metalness: 0.3 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xb79b78, roughness: 0.72 });
  const sofaMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.85 });
  const cyanMat = new THREE.MeshStandardMaterial({ color: 0x9ef6ff, emissive: 0x2dc8eb, emissiveIntensity: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xaedff0,
    roughness: 0.1,
    metalness: 0.35,
    transparent: true,
    opacity: 0.36,
  });

  const W = 8.4;
  const D = 7.4;
  const H = 3.9;
  const T = 0.36;

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.16, D + 0.3), floorMat);
  floor.position.y = 0.02;
  floor.receiveShadow = true;
  group.add(floor);

  addBox(group, colliders, ox, oz, -W / 2 + T / 2, H / 2, 0, T, H, D, wallMat);
  addBox(group, colliders, ox, oz, 0, H / 2, -D / 2 + T / 2, W, H, T, wallMat);
  addBox(group, colliders, ox, oz, 0, H / 2, D / 2 - T / 2, W, H, T, wallMat);

  const doorW = 2.8;
  const sideD = (D - doorW) / 2;
  addBox(group, colliders, ox, oz, W / 2 - T / 2, H / 2, -(doorW / 2 + sideD / 2), T, H, sideD, slatMat);
  addBox(group, colliders, ox, oz, W / 2 - T / 2, H / 2, doorW / 2 + sideD / 2, T, H, sideD, slatMat);
  addBox(group, colliders, ox, oz, W / 2 - T / 2, 3.3, 0, T, 1.2, doorW, slateMat, false);

  // Exterior curved porch accents & flowering bushes
  const porchArch = new THREE.Mesh(
    new THREE.TorusGeometry(doorW / 2, 0.1, 8, 22, Math.PI),
    cyanMat,
  );
  porchArch.rotation.y = Math.PI / 2;
  porchArch.position.set(W / 2 + 0.14, 2.7, 0);
  group.add(porchArch);

  const plantL = createPottedPlant(0.95);
  plantL.position.set(W / 2 + 0.65, 0.02, -2.0);
  const plantR = createPottedPlant(0.95);
  plantR.position.set(W / 2 + 0.65, 0.02, 2.0);
  const bushL = createFloweringBush(0.72, 0x9ef6ff);
  bushL.position.set(W / 2 + 0.85, 0.02, -3.1);
  const bushR = createFloweringBush(0.72, 0xffe49c);
  bushR.position.set(W / 2 + 0.85, 0.02, 3.1);
  group.add(plantL, plantR, bushL, bushR);

  // Cantilevered roof with cyan accent + solar panel array + lush flowering rooftop garden
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 1.8, 0.4, D + 1.4), slateMat);
  roof.position.set(0.4, H + 0.2, 0);
  roof.castShadow = true;
  group.add(roof);

  const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, D + 0.8), cyanMat);
  glowStrip.position.set(W / 2 + 1.05, H + 0.04, 0);
  group.add(glowStrip);

  const solar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 2.2), glassMat);
  solar.position.set(1.6, H + 0.68, 1.1);
  solar.rotation.z = -0.2;
  group.add(solar);

  const planter = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.42, 2.4),
    slateMat,
  );
  planter.position.set(-1.6, H + 0.52, -1.2);
  const roofBush = createFloweringBush(1.25, 0x9ef6ff);
  roofBush.position.set(-1.6, H + 0.72, -1.2);
  group.add(planter, roofBush);

  // Softly sculpted interior furnishings
  addBox(group, colliders, ox, oz, -2.1, 0.36, 1.8, 2.2, 0.46, 0.92, sofaMat, true);
  const sofaBack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.16, 12), sofaMat);
  sofaBack.rotation.z = Math.PI / 2;
  sofaBack.position.set(-2.1, 0.68, 2.14);
  group.add(sofaBack);
  const tablePed = new THREE.Mesh(createFlutedPedestalGeometry(0.32, 0.1, 0.42), slateMat);
  tablePed.position.set(-2.1, 0.1, 0.6);
  const roundTable = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.64, 0.08, 20), slatMat);
  roundTable.position.set(-2.1, 0.52, 0.6);
  colliders.push({ minX: ox - 2.75, maxX: ox - 1.45, minZ: oz - 0.05, maxZ: oz + 1.25 });
  group.add(tablePed, roundTable);

  addBox(group, colliders, ox, oz, -2.4, 0.78, -2.0, 2.0, 0.12, 0.9, slateMat, true);
  const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 0.06), cyanMat);
  monitor.position.set(-2.4, 1.25, -2.15);
  group.add(monitor);
  addBox(group, colliders, ox, oz, 1.2, 0.38, -2.1, 2.2, 0.48, 1.5, sofaMat, true);
  const pillow = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.22, 12), wallMat);
  pillow.rotation.x = Math.PI / 2;
  pillow.position.set(1.9, 0.72, -2.1);
  group.add(pillow);

  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xfff0c2, emissive: 0xffc663, emissiveIntensity: 1.4 }),
  );
  lamp.position.set(0, 3.35, 0);
  group.add(lamp);

  if (!isSoftwareGl) {
    const pt = new THREE.PointLight(0xffd088, 12, 15, 1.5);
    pt.position.set(0, 2.8, 0);
    group.add(pt);
  }

  return { group, colliders };
}

/**
 * Extended South Promenade Harbor Pier (z = 112..136) with moored futuristic hover-skiff.
 */
export function createHarborPromenadePier(): {
  group: THREE.Group;
  boat: THREE.Group;
} {
  const group = new THREE.Group();
  const baseY = groundHeightAt(0, 110);
  group.position.set(0, Math.max(baseY, 1.0), 112);

  const deckMat = new THREE.MeshStandardMaterial({ color: 0xb0b8c2, roughness: 0.62, metalness: 0.1 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1f2833, roughness: 0.42, metalness: 0.55 });
  const cyanMat = new THREE.MeshStandardMaterial({ color: 0xaaf7ff, emissive: 0x35d6ff, emissiveIntensity: 1.7 });
  const warmMat = new THREE.MeshStandardMaterial({ color: 0xffefc0, emissive: 0xffb84a, emissiveIntensity: 2.0 });

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.35, 24), deckMat);
  walkway.position.set(0, 0.05, 12);
  walkway.receiveShadow = true;
  group.add(walkway);

  for (const sx of [-3.45, 3.45]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 24), cyanMat);
    edge.position.set(sx, 0.25, 12);
    group.add(edge);
  }
  for (let bz = 3; bz <= 22; bz += 6) {
    for (const sx of [-3.4, 3.4]) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.9, 8), trimMat);
      bollard.position.set(sx, 0.55, bz);
      group.add(bollard);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.18, 8), warmMat);
      cap.position.set(sx, 1.02, bz);
      group.add(cap);
    }
  }

  const boat = new THREE.Group();
  boat.position.set(6.2, -1.85, 15);
  const hullGeo = createSculptedBoatHullGeometry();
  const hull = new THREE.Mesh(hullGeo, trimMat);
  hull.castShadow = true;
  boat.add(hull);
  const deckTrim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 8, 20), cyanMat);
  deckTrim.rotation.x = Math.PI / 2;
  deckTrim.position.set(0, 0.78, -0.2);
  boat.add(deckTrim);
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0x3ec8e8,
      emissive: 0x165e78,
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.45,
    }),
  );
  canopy.scale.set(0.95, 0.75, 1.65);
  canopy.position.set(0, 0.78, -0.2);
  boat.add(canopy);
  for (const sx of [-0.65, 0.65]) {
    const pod = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 14), cyanMat);
    pod.position.set(sx, 0.42, -3.15);
    boat.add(pod);
  }
  group.add(boat);

  return { group, boat };
}
