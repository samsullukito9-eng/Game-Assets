// Original sculpted interactive 3D world systems & high-FPS dusk ambience for Vanguard Map:
// - Drivable 2055 Magitech Hover-Speeder (composite 12-part ExtrudeGeometry/LatheGeometry vehicle)
// - 5 Sculpted Magitech Launch Jump Pads (stepped octagon + animated levitation chevron ring)
// - 18 Collectible Aether Relic Orbs (hollow brass gyro-ring + faceted crystal core + contact halo)
// - Sittable Spots registry (10 park benches + Downtime Cafe patio/interior bistro chairs + casino bar stools)
// - Interactive Drink Station (Hyper-Brew speed boost), Fountain Wish trigger, Harbor View Brass Telescope
// - Ultra-fast baked dusk light pools (1 InstancedMesh draw call) + GPU-swaying dusk grass tufts (1 draw call)
// - Zero-GC pooled spark burst particle system for orb collects, jump pads, landings & wishes
import * as THREE from 'three';
import { applyAnimeToonRim } from './animeShader';
import { createLightPoolTexture } from './atmosphere';
import { CAFE_CENTER_X, CAFE_CENTER_Z, CAFE_FLOOR_Y } from './cafeCasino';
import { createFlutedPedestalGeometry } from './stylizedAssets';
import { groundHeightAt } from './terrain';

export interface InteractiveSpot {
  id: string;
  kind: 'seat' | 'speeder_mount' | 'drink_station' | 'fountain_wish' | 'telescope';
  label: string;
  x: number;
  y: number;
  z: number;
  yaw?: number;
  seatHeight?: number;
  radius: number;
}

export interface JumpPadHandle {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  boostVy: number;
  ring: THREE.Mesh;
  core: THREE.Mesh;
  cooldown: number;
}

export interface AetherOrbHandle {
  id: string;
  x: number;
  y: number;
  z: number;
  group: THREE.Group;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  core: THREE.Mesh;
  collected: boolean;
  phase: number;
}

export interface HoverSpeederHandle {
  group: THREE.Group;
  thrusters: THREE.Mesh[];
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  roll: number;
  pitch: number;
}

export interface BurstPoolHandle {
  points: THREE.Points;
  spawn: (x: number, y: number, z: number, colorHex: number, count?: number, spread?: number) => void;
  update: (dt: number) => void;
}

/**
 * Builds an original 12-part sculpted 2055 Magitech Hover-Speeder players can mount and ride!
 */
export function createHoverSpeederMesh(): { group: THREE.Group; thrusters: THREE.Mesh[] } {
  const g = new THREE.Group();
  const thrusters: THREE.Mesh[] = [];

  const bodyMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({
      color: 0xe6eef5,
      roughness: 0.18,
      metalness: 0.72,
    }),
    { rimColor: 0x8beeff, rimPower: 2.6, rimStrength: 0.38, toonStrength: 0.56 },
  );
  const accentMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({
      color: 0x165370,
      roughness: 0.28,
      metalness: 0.6,
    }),
    { rimColor: 0x8beeff, rimPower: 2.8, rimStrength: 0.36, toonStrength: 0.58 },
  );
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e2730,
    roughness: 0.42,
    metalness: 0.78,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3b261c,
    roughness: 0.74,
    metalness: 0.08,
  });
  const cyanGlow = new THREE.MeshStandardMaterial({
    color: 0xbef9ff,
    emissive: 0x2fd8ff,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe2b254,
    roughness: 0.22,
    metalness: 0.9,
  });

  // Main swept chassis spine (beveled ExtrudeGeometry)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.35, 0.42);
  hullShape.quadraticCurveTo(-1.55, 0.72, -1.0, 0.84);
  hullShape.lineTo(0.45, 0.9);
  hullShape.quadraticCurveTo(1.55, 0.86, 1.95, 0.52);
  hullShape.quadraticCurveTo(1.3, 0.3, -1.25, 0.3);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.06,
    bevelSegments: 3,
    curveSegments: 14,
  });
  hullGeo.translate(0, 0, -0.28);
  hullGeo.rotateY(-Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, bodyMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  // Twin sweeping front forks/prongs (iconic sci-fi hoverbike silhouette)
  for (const sx of [-0.36, 0.36]) {
    const forkShape = new THREE.Shape();
    forkShape.moveTo(0.4, 0.48);
    forkShape.quadraticCurveTo(1.55, 0.44, 2.25, 0.62);
    forkShape.quadraticCurveTo(1.9, 0.32, 0.45, 0.32);
    forkShape.closePath();
    const forkGeo = new THREE.ExtrudeGeometry(forkShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    forkGeo.translate(0, 0, -0.07);
    forkGeo.rotateY(-Math.PI / 2);
    const fork = new THREE.Mesh(forkGeo, accentMat);
    fork.position.x = sx;
    fork.castShadow = true;
    g.add(fork);

    const tipGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), cyanGlow);
    tipGlow.scale.set(0.8, 0.55, 2.0);
    tipGlow.position.set(sx, 0.56, 2.08);
    g.add(tipGlow);
  }

  // Sculpted saddle seat + gold trim collar
  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.62, 6, 10), leatherMat);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1.05, 1.0, 0.55);
  seat.position.set(0, 0.96, -0.22);
  g.add(seat);

  // Angled handlebar stem, grips & glowing cyan HUD windscreen visor
  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.38, 0.32, 12, 1, true, -Math.PI * 0.4, Math.PI * 0.8),
    new THREE.MeshStandardMaterial({
      color: 0x62e8ff,
      emissive: 0x26b4e0,
      emissiveIntensity: 0.95,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  visor.position.set(0, 1.16, 0.62);
  visor.rotation.x = -0.55;
  g.add(visor);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.94, 8), darkMetal);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.14, 0.44);
  g.add(bar);

  for (const sx of [-0.46, 0.46]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.22, 8), goldMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(sx, 1.14, 0.42);
    g.add(grip);
  }

  // Rear twin angled aero turbine nacelles + pulsing cyan thruster rings
  for (const sx of [-0.44, 0.44]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.15, 12), darkMetal);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(sx, 0.62, -1.18);
    pod.castShadow = true;
    g.add(pod);

    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.58), goldMat);
    winglet.position.set(sx * 1.45, 0.68, -1.08);
    winglet.rotation.z = sx < 0 ? 0.28 : -0.28;
    g.add(winglet);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 16), cyanGlow);
    ring.position.set(sx, 0.62, -1.78);
    g.add(ring);
    thrusters.push(ring);
  }

  // Under-chassis hover pad glow ring
  const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.045, 8, 22), cyanGlow);
  hoverRing.rotation.x = Math.PI / 2;
  hoverRing.position.set(0, 0.26, 0.15);
  g.add(hoverRing);
  thrusters.push(hoverRing);

  // Soft baked cyan underglow skirt
  const poolTex = createLightPoolTexture();
  const skirt = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 5.2),
    new THREE.MeshBasicMaterial({
      map: poolTex,
      color: 0x3ae0ff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.set(0, 0.05, 0.1);
  g.add(skirt);

  return { group: g, thrusters };
}

/**
 * Builds an ornate brass Harbor View Telescope overlooking the southern ocean bay.
 */
function createHarborTelescope(): THREE.Group {
  const g = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x222c38, roughness: 0.36, metalness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdfb252, roughness: 0.2, metalness: 0.92 });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x9ef6ff,
    emissive: 0x2ac8f2,
    emissiveIntensity: 0.85,
    roughness: 0.08,
  });

  const ped = new THREE.Mesh(createFlutedPedestalGeometry(0.42, 0.14, 1.15), darkMetal);
  ped.castShadow = true;
  g.add(ped);

  const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 16, Math.PI), brassMat);
  yoke.position.y = 1.24;
  yoke.rotation.z = Math.PI;
  g.add(yoke);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.075, 0.98, 14), brassMat);
  barrel.rotation.x = Math.PI / 2 - 0.12;
  barrel.position.set(0, 1.38, 0.08);
  barrel.castShadow = true;
  g.add(barrel);

  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.22, 14), darkMetal);
  hood.rotation.x = Math.PI / 2 - 0.12;
  hood.position.set(0, 1.44, 0.56);
  g.add(hood);

  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14), lensMat);
  lens.position.set(0, 1.45, 0.67);
  g.add(lens);

  return g;
}

/**
 * Builds the interactive world assets:
 * - Drivable Hover-Speeder
 * - 5 Magitech Jump Pads
 * - 18 Collectible Aether Relic Orbs
 * - Harbor Telescope
 * - Interactive Seat / Drink / Wish / Mount registry
 * - Ultra-fast baked dusk light pools (1 draw call)
 * - GPU vertex-animated swaying park grass tufts (1 draw call)
 * - Zero-GC particle burst pool
 */
export function createInteractiveWorldSystems(collectedIds: Set<string>): {
  group: THREE.Group;
  spots: InteractiveSpot[];
  jumpPads: JumpPadHandle[];
  orbs: AetherOrbHandle[];
  speeder: HoverSpeederHandle;
  bursts: BurstPoolHandle;
  grassUniforms: { uTime: { value: number } };
} {
  const group = new THREE.Group();
  const baseY = groundHeightAt(0, 0);
  const spots: InteractiveSpot[] = [];

  // Shared materials for zero shader bloat
  const padSlate = new THREE.MeshStandardMaterial({ color: 0x1c2734, roughness: 0.42, metalness: 0.62 });
  const padBrass = new THREE.MeshStandardMaterial({ color: 0xe0b254, roughness: 0.22, metalness: 0.9 });
  const padCyan = new THREE.MeshStandardMaterial({
    color: 0xaaf7ff,
    emissive: 0x2fd8ff,
    emissiveIntensity: 2.0,
    roughness: 0.12,
  });
  const orbGold = new THREE.MeshStandardMaterial({
    color: 0xf7d074,
    emissive: 0x6b450b,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.92,
  });
  const orbCyan = new THREE.MeshStandardMaterial({
    color: 0x9ff8ff,
    emissive: 0x28d6ff,
    emissiveIntensity: 1.85,
    roughness: 0.12,
  });
  const orbRose = new THREE.MeshStandardMaterial({
    color: 0xffd29e,
    emissive: 0xff9f38,
    emissiveIntensity: 1.75,
    roughness: 0.14,
  });

  // --- 1. DRIVABLE 2055 MAGITECH HOVER-SPEEDER ---
  const speederVisual = createHoverSpeederMesh();
  const startSpeederX = 11.5;
  const startSpeederZ = 19.5;
  const startSpeederYaw = -Math.PI * 0.42;
  speederVisual.group.position.set(startSpeederX, baseY + 0.08, startSpeederZ);
  speederVisual.group.rotation.y = startSpeederYaw;
  group.add(speederVisual.group);

  const speeder: HoverSpeederHandle = {
    group: speederVisual.group,
    thrusters: speederVisual.thrusters,
    x: startSpeederX,
    y: baseY + 0.08,
    z: startSpeederZ,
    yaw: startSpeederYaw,
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: true,
    roll: 0,
    pitch: 0,
  };

  // --- 2. 5 SCULPTED MAGITECH LAUNCH JUMP PADS ---
  const jumpPadCoords: [string, number, number, number][] = [
    ['pad_plaza_se', 15.5, 19.5, 17.6],
    ['pad_east_cars', 30.5, 13.0, 16.5],
    ['pad_cafe_side', 50.0, -15.5, 18.2],
    ['pad_west_homes', -38.0, 13.5, 17.5],
    ['pad_pier_launch', 0, 106.5, 17.0],
  ];
  const jumpPads: JumpPadHandle[] = [];
  const padBaseGeo = new THREE.CylinderGeometry(1.45, 1.72, 0.24, 8);
  const padCollarGeo = new THREE.TorusGeometry(1.26, 0.08, 8, 8);
  const padRingGeo = new THREE.TorusGeometry(1.02, 0.06, 8, 24);
  const padCoreGeo = new THREE.CylinderGeometry(0.92, 0.92, 0.08, 16);

  for (const [id, px, pz, boostVy] of jumpPadCoords) {
    const py = groundHeightAt(px, pz);
    const pg = new THREE.Group();
    pg.position.set(px, py + 0.05, pz);

    const b = new THREE.Mesh(padBaseGeo, padSlate);
    b.position.y = 0.12;
    b.receiveShadow = true;
    const col = new THREE.Mesh(padCollarGeo, padBrass);
    col.rotation.x = Math.PI / 2;
    col.position.y = 0.24;
    const core = new THREE.Mesh(padCoreGeo, padCyan);
    core.position.y = 0.25;
    const ring = new THREE.Mesh(padRingGeo, padCyan);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.55;

    pg.add(b, col, core, ring);
    group.add(pg);
    jumpPads.push({ id, x: px, y: py + 0.05, z: pz, radius: 1.75, boostVy, ring, core, cooldown: 0 });
  }

  // --- 3. 18 COLLECTIBLE AETHER RELIC ORBS (on top of vehicles, planters, jump-arcs & landmarks!) ---
  const orbSpecs: [string, number, number, number, boolean][] = [
    // Right in front of player spawn welcoming exploration!
    ['orb_plaza_intro', 0, baseY + 1.45, 11.2, false],
    ['orb_plaza_fountain_n', 0, baseY + 2.55, -4.4, true],
    ['orb_planter_nw', -12.9, baseY + 2.15, -12.9, false],
    ['orb_planter_ne', 12.9, baseY + 2.15, -12.9, true],
    // Parkour orbs hovering directly above parked hover-vehicles!
    ['orb_car_e1', 32, baseY + 2.75, 3.3, false],
    ['orb_car_e2', 45, baseY + 2.75, -3.3, true],
    ['orb_car_e3', 54, baseY + 2.75, 3.3, false],
    ['orb_car_w1', -34, baseY + 2.75, -3.3, false],
    ['orb_car_w2', -42, baseY + 2.75, 3.3, true],
    ['orb_car_n', 3.3, baseY + 2.75, -44, false],
    ['orb_car_s', -3.3, baseY + 2.75, 46, true],
    // High aerial arcs directly above jump pads!
    ['orb_air_plaza', 15.5, baseY + 6.4, 19.5, true],
    ['orb_air_east', 30.5, baseY + 5.8, 13.0, false],
    ['orb_air_cafe', 50.0, baseY + 6.6, -15.5, true],
    // District & Interior exploration orbs
    ['orb_cafe_patio', CAFE_CENTER_X - 11.4, CAFE_FLOOR_Y + 1.25, CAFE_CENTER_Z, false],
    ['orb_cafe_lounge', CAFE_CENTER_X + 0.5, CAFE_FLOOR_Y + 1.25, CAFE_CENTER_Z + 0.2, true],
    ['orb_villa_porch', -48.5, baseY + 1.45, 14.0, false],
    ['orb_pier_tip', 0, 1.42 + 1.55, 131.5, true],
  ];

  const orbs: AetherOrbHandle[] = [];
  const orbOuterGeo = new THREE.TorusGeometry(0.46, 0.045, 8, 22);
  const orbInnerGeo = new THREE.TorusGeometry(0.32, 0.032, 6, 18);
  const orbCoreGeo = new THREE.OctahedronGeometry(0.24, 0);

  orbSpecs.forEach(([id, ox, oy, oz, isGold], idx) => {
    const og = new THREE.Group();
    og.position.set(ox, oy, oz);
    const ringA = new THREE.Mesh(orbOuterGeo, orbGold);
    const ringB = new THREE.Mesh(orbInnerGeo, isGold ? orbRose : orbCyan);
    ringB.rotation.x = Math.PI / 2;
    const core = new THREE.Mesh(orbCoreGeo, isGold ? orbRose : orbCyan);
    og.add(ringA, ringB, core);
    const already = collectedIds.has(id);
    og.visible = !already;
    group.add(og);

    orbs.push({ id, x: ox, y: oy, z: oz, group: og, ringA, ringB, core, collected: already, phase: idx * 0.7 });
  });

  // --- 4. HARBOR VIEW BRASS TELESCOPE ---
  const telescope = createHarborTelescope();
  telescope.position.set(0, 1.42, 133.2);
  group.add(telescope);
  spots.push({
    id: 'harbor_telescope',
    kind: 'telescope',
    label: 'Look Across Harbor Bay',
    x: 0,
    y: 1.42,
    z: 132.2,
    yaw: Math.PI,
    radius: 2.8,
  });

  // --- 5. INTERACTIVE SEATS (All 10 Park Benches + Downtime Cafe Bistro Chairs + Casino Stools) ---
  const benchSeats: [string, number, number, number][] = [
    ['bench_plaza_sw', -10.5, 10.5, Math.atan2(10.5, -10.5)],
    ['bench_plaza_se', 10.5, 10.5, Math.atan2(-10.5, -10.5)],
    ['bench_plaza_nw', -10.5, -10.5, Math.atan2(10.5, 10.5)],
    ['bench_plaza_ne', 10.5, -10.5, Math.atan2(-10.5, 10.5)],
    ['bench_park_w1', -7.8, 38.5, Math.PI / 2],
    ['bench_park_e1', 7.8, 38.5, -Math.PI / 2],
    ['bench_park_w2', -7.8, 55.5, Math.PI / 2],
    ['bench_park_e2', 7.8, 55.5, -Math.PI / 2],
    ['bench_east_s', 49.5, 7.8, Math.PI],
    ['bench_east_n', 49.5, -7.8, 0],
  ];
  for (const [id, bx, bz, yaw] of benchSeats) {
    spots.push({
      id,
      kind: 'seat',
      label: 'Sit on Bench',
      x: bx,
      y: baseY,
      z: bz,
      yaw,
      seatHeight: 0.45,
      radius: 2.55,
    });
  }

  // Outdoor & Interior Cafe Bistro Seats
  for (const pz of [-5.0, 5.0]) {
    spots.push({
      id: `cafe_patio_${pz > 0 ? 's' : 'n'}`,
      kind: 'seat',
      label: 'Sit at Cafe Patio',
      x: CAFE_CENTER_X - 11.6,
      y: baseY + 0.1,
      z: CAFE_CENTER_Z + pz - 0.92,
      yaw: 0,
      seatHeight: 0.46,
      radius: 2.4,
    });
  }
  spots.push({
    id: 'cafe_inside_seat',
    kind: 'seat',
    label: 'Sit inside Downtime Cafe',
    x: CAFE_CENTER_X - 6.12,
    y: CAFE_FLOOR_Y,
    z: CAFE_CENTER_Z - 2.2,
    yaw: Math.PI / 2,
    seatHeight: 0.46,
    radius: 2.2,
  });

  // Espresso Bar Hyper-Brew Speed Boost Station
  spots.push({
    id: 'cafe_hyperbrew',
    kind: 'drink_station',
    label: 'Order Hyper-Brew (+Speed & Jump)',
    x: CAFE_CENTER_X - 4.6,
    y: CAFE_FLOOR_Y,
    z: CAFE_CENTER_Z + 3.4,
    radius: 2.8,
  });

  // Nexus Fountain Wishing Spot
  spots.push({
    id: 'plaza_fountain_wish',
    kind: 'fountain_wish',
    label: 'Toss Aether Wish into Fountain',
    x: 0,
    y: baseY,
    z: 6.1,
    radius: 2.6,
  });

  // --- 6. ULTRA-FAST BAKED DUSK LIGHT POOLS (1 InstancedMesh draw call!) ---
  const poolTex = createLightPoolTexture();
  const poolGeo = new THREE.PlaneGeometry(1, 1);
  poolGeo.rotateX(-Math.PI / 2);

  const poolSpecs: [number, number, number, number][] = [];
  // Warm amber streetlamp pools lining all boulevards
  for (let x = 28; x <= 96; x += 17) {
    poolSpecs.push([x, 5.4, 7.6, 0xffbd5c]);
    if (x !== 62) poolSpecs.push([x, -5.4, 7.6, 0xffbd5c]);
  }
  for (let x = -28; x >= -96; x -= 17) {
    poolSpecs.push([x, 5.4, 7.6, 0xffbd5c]);
    if (x !== -96) poolSpecs.push([x, -5.4, 7.6, 0xffbd5c]);
  }
  for (let z = 30; z <= 98; z += 17) {
    poolSpecs.push([5.4, z, 7.6, 0xffbd5c], [-5.4, z, 7.6, 0xffbd5c]);
  }
  for (let z = -30; z >= -90; z -= 17) {
    poolSpecs.push([5.4, z, 7.6, 0xffbd5c], [-5.4, z, 7.6, 0xffbd5c]);
  }
  // Nexus Plaza banner lamps
  for (const ang of [0.42, 1.15, 1.98, 2.7, 3.56, 4.28, 5.12, 5.84]) {
    poolSpecs.push([Math.cos(ang) * 19.2, Math.sin(ang) * 19.2, 8.2, 0xffc66b]);
  }
  // Cyan magitech pools under the 4 plaza civic arches & parked cars & cafe entrance
  for (const [cx, cz] of [
    [25, 0],
    [-25, 0],
    [0, -25],
    [0, 25],
  ]) {
    poolSpecs.push([cx, cz, 12.0, 0x3ad8ff]);
  }
  for (const [vx, vz] of [
    [32, 3.3],
    [45, -3.3],
    [54, 3.3],
    [-34, -3.3],
    [-42, 3.3],
    [3.3, -44],
    [-3.3, 46],
  ]) {
    poolSpecs.push([vx, vz, 6.2, 0x38d8ff]);
  }
  poolSpecs.push([CAFE_CENTER_X - 11.4, CAFE_CENTER_Z, 12.5, 0xffc873]);

  const poolMat = new THREE.MeshBasicMaterial({
    map: poolTex,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const poolMesh = new THREE.InstancedMesh(poolGeo, poolMat, poolSpecs.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  poolSpecs.forEach(([lx, lz, sz, hex], i) => {
    dummy.position.set(lx, baseY + 0.08, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sz, 1, sz);
    dummy.updateMatrix();
    poolMesh.setMatrixAt(i, dummy.matrix);
    color.setHex(hex);
    poolMesh.setColorAt(i, color);
  });
  poolMesh.instanceMatrix.needsUpdate = true;
  if (poolMesh.instanceColor) poolMesh.instanceColor.needsUpdate = true;
  poolMesh.computeBoundingSphere();
  group.add(poolMesh);

  // --- 7. GPU VERTEX-ANIMATED SWAYING PARK GRASS TUFTS (1 InstancedMesh draw call!) ---
  const grassBladeGeo = new THREE.ConeGeometry(0.14, 0.72, 3);
  grassBladeGeo.translate(0, 0.36, 0);
  const grassUniforms = { uTime: { value: 0 } };
  const grassMat = new THREE.ShaderMaterial({
    uniforms: grassUniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying float vHeight;
      varying vec3 vColor;
      void main() {
        vHeight = clamp(position.y / 0.72, 0.0, 1.0);
        #ifdef USE_INSTANCING_COLOR
          vColor = instanceColor;
        #else
          vColor = vec3(0.28, 0.56, 0.36);
        #endif
        vec3 p = position;
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uTime * 1.9 + worldBase.x * 0.28 + worldBase.z * 0.22) * 0.14;
        p.x += sway * vHeight * vHeight;
        p.z += cos(uTime * 1.5 + worldBase.x * 0.21) * 0.08 * vHeight * vHeight;
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vHeight;
      varying vec3 vColor;
      void main() {
        vec3 bottom = vColor * 0.48;
        vec3 tip = mix(vColor, vec3(0.45, 0.88, 0.72), 0.38);
        vec3 col = mix(bottom, tip, vHeight);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const grassCoords: [number, number, number][] = [];
  let seed = 31337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 540 && grassCoords.length < 340; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = 27 + Math.sqrt(rand()) * 76;
    const gx = Math.cos(ang) * dist;
    const gz = Math.sin(ang) * dist;
    // Keep clear of boulevards, Downtime Cafe, and house footprints
    if (Math.abs(gx) < 9 || Math.abs(gz) < 9) continue;
    if (Math.abs(gx - CAFE_CENTER_X) < 15 && Math.abs(gz - CAFE_CENTER_Z) < 14) continue;
    if (Math.abs(gx - -54) < 8 && Math.abs(gz - 14) < 7) continue;
    if (Math.abs(gx - -54) < 8 && Math.abs(gz - -22) < 7) continue;
    if (Math.abs(gx - -82) < 8 && Math.abs(gz - 16) < 7) continue;
    grassCoords.push([gx, gz, 0.78 + rand() * 0.92]);
  }
  const grassMesh = new THREE.InstancedMesh(grassBladeGeo, grassMat, grassCoords.length);
  const grassColors = [0x3d8250, 0x4f995c, 0x326f4c, 0x62ab70];
  grassCoords.forEach(([gx, gz, s], idx) => {
    const gy = groundHeightAt(gx, gz);
    dummy.position.set(gx, gy, gz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(s * 1.15, s, s * 1.15);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(idx, dummy.matrix);
    color.setHex(grassColors[idx % grassColors.length]);
    grassMesh.setColorAt(idx, color);
  });
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  grassMesh.computeBoundingSphere();
  group.add(grassMesh);

  // --- 8. ZERO-GC POOLED PARTICLE BURST SYSTEM ---
  const MAX_PARTICLES = 160;
  const pPos = new Float32Array(MAX_PARTICLES * 3);
  const pCol = new Float32Array(MAX_PARTICLES * 3);
  const pVel = new Float32Array(MAX_PARTICLES * 3);
  const pLife = new Float32Array(MAX_PARTICLES);
  let cursor = 0;

  for (let i = 0; i < MAX_PARTICLES; i++) {
    pPos[i * 3 + 1] = -999;
  }
  const bGeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pPos, 3);
  const colAttr = new THREE.BufferAttribute(pCol, 3);
  bGeo.setAttribute('position', posAttr);
  bGeo.setAttribute('color', colAttr);

  const bMat = new THREE.PointsMaterial({
    size: 0.34,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(bGeo, bMat);
  points.frustumCulled = false;
  group.add(points);

  const _tmpCol = new THREE.Color();
  const bursts: BurstPoolHandle = {
    points,
    spawn(x, y, z, colorHex, count = 18, spread = 4.6) {
      _tmpCol.setHex(colorHex);
      for (let i = 0; i < count; i++) {
        const idx = cursor;
        cursor = (cursor + 1) % MAX_PARTICLES;
        const i3 = idx * 3;
        pPos[i3] = x;
        pPos[i3 + 1] = y;
        pPos[i3 + 2] = z;
        const a = Math.random() * Math.PI * 2;
        const sp = (0.35 + Math.random() * 0.65) * spread;
        pVel[i3] = Math.cos(a) * sp;
        pVel[i3 + 1] = 2.0 + Math.random() * spread * 0.85;
        pVel[i3 + 2] = Math.sin(a) * sp;
        pCol[i3] = _tmpCol.r;
        pCol[i3 + 1] = _tmpCol.g;
        pCol[i3 + 2] = _tmpCol.b;
        pLife[idx] = 0.65 + Math.random() * 0.45;
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    },
    update(dt) {
      let dirty = false;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        if (pLife[i] <= 0) continue;
        pLife[i] -= dt;
        const i3 = i * 3;
        if (pLife[i] <= 0) {
          pPos[i3 + 1] = -999;
        } else {
          pVel[i3 + 1] -= 9.8 * dt;
          pPos[i3] += pVel[i3] * dt;
          pPos[i3 + 1] += pVel[i3 + 1] * dt;
          pPos[i3 + 2] += pVel[i3 + 2] * dt;
        }
        dirty = true;
      }
      if (dirty) posAttr.needsUpdate = true;
    },
  };

  return { group, spots, jumpPads, orbs, speeder, bursts, grassUniforms };
}
