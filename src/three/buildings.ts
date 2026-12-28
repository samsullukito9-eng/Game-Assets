// Enterable 3D buildings with hollow walkable interiors, props, lighting, and AABB wall colliders.
import * as THREE from 'three';
import { createCurvedPagodaRoofGeometry, createFloweringBush } from './stylizedAssets';
import { groundHeightAt } from './terrain';

export interface WallBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Optional walkable top surface height (world Y). If set, players above this height stand on top of the box. */
  topY?: number;
}

function addWall(
  group: THREE.Group,
  colliders: WallBox[],
  originX: number,
  originZ: number,
  localX: number,
  localY: number,
  localZ: number,
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  registerCollider = true,
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(localX, localY, localZ);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  if (registerCollider) {
    colliders.push({
      minX: originX + localX - w / 2,
      maxX: originX + localX + w / 2,
      minZ: originZ + localZ - d / 2,
      maxZ: originZ + localZ + d / 2,
    });
  }
  return mesh;
}

/**
 * Enterable Stone Watchtower in the North Spire District (center: 30, -56).
 * Wide open south archway (2.8m wide x 3.1m tall) leads into a lit map room.
 */
export function createEnterableWatchtower(
  shadowTex: THREE.CanvasTexture,
  isSoftwareGl: boolean,
): {
  group: THREE.Group;
  flag: THREE.Mesh;
  colliders: WallBox[];
} {
  const group = new THREE.Group();
  const colliders: WallBox[] = [];
  const ox = 30;
  const oz = -56;
  const oy = groundHeightAt(ox, oz);
  group.position.set(ox, oy, oz);

  // Soft ground shadow under tower
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 11.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d877d, roughness: 0.88, metalness: 0.04, side: THREE.DoubleSide });
  const darkStone = new THREE.MeshStandardMaterial({ color: 0x676259, roughness: 0.9, metalness: 0.05 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x7c7569, roughness: 0.82, metalness: 0.05 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6d4c2f, roughness: 0.78, metalness: 0.04 });
  const rugMat = new THREE.MeshStandardMaterial({ color: 0x8f362e, roughness: 0.95 });
  const slateRoof = new THREE.MeshStandardMaterial({ color: 0x384a57, roughness: 0.55, metalness: 0.14 });
  const parchmentMat = new THREE.MeshStandardMaterial({ color: 0xefe2c0, roughness: 0.88 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.25, metalness: 0.88 });
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xd9821e, roughness: 0.72, side: THREE.DoubleSide });

  const W = 7.4; // outer width
  const H = 6.2; // wall height
  const T = 0.55; // wall thickness

  // Walkable stone floor slab (flush with plateau)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.2, W + 0.3), floorMat);
  floor.position.y = 0.02;
  floor.receiveShadow = true;
  group.add(floor);

  // Decorative woven rug inside
  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.04, 2.6), rugMat);
  rug.position.set(0, 0.14, 0);
  rug.receiveShadow = true;
  group.add(rug);

  // Back (North) wall
  addWall(group, colliders, ox, oz, 0, H / 2, -W / 2 + T / 2, W, H, T, stoneMat);
  // West wall
  addWall(group, colliders, ox, oz, -W / 2 + T / 2, H / 2, 0, T, H, W - T * 2, stoneMat);
  // East wall
  addWall(group, colliders, ox, oz, W / 2 - T / 2, H / 2, 0, T, H, W - T * 2, stoneMat);

  // Front (South) wall split cleanly for a 2.8m wide open doorway
  const doorW = 2.8;
  const sideW = (W - doorW) / 2;
  addWall(group, colliders, ox, oz, -(doorW / 2 + sideW / 2), H / 2, W / 2 - T / 2, sideW, H, T, stoneMat);
  addWall(group, colliders, ox, oz, doorW / 2 + sideW / 2, H / 2, W / 2 - T / 2, sideW, H, T, stoneMat);
  // Door lintel above entrance (no collider so players walk under it!)
  addWall(group, colliders, ox, oz, 0, 4.7, W / 2 - T / 2, doorW, 3.0, T, darkStone, false);

  // Wooden door frame trim flanking the entrance
  addWall(group, colliders, ox, oz, -doorW / 2, 1.6, W / 2 - T / 2, 0.18, 3.2, T + 0.12, woodMat, false);
  addWall(group, colliders, ox, oz, doorW / 2, 1.6, W / 2 - T / 2, 0.18, 3.2, T + 0.12, woodMat, false);
  addWall(group, colliders, ox, oz, 0, 3.2, W / 2 - T / 2, doorW + 0.36, 0.2, T + 0.14, woodMat, false);

  // Parapet deck & corner merlons above ceiling
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(W + 0.9, 0.85, W + 0.9), darkStone);
  parapet.position.y = H + 0.4;
  parapet.castShadow = true;
  parapet.receiveShadow = true;
  group.add(parapet);

  const merlonGeo = new THREE.BoxGeometry(1.4, 0.95, 1.4);
  for (const [mx, mz] of [
    [-W / 2 + 0.2, -W / 2 + 0.2],
    [W / 2 - 0.2, -W / 2 + 0.2],
    [-W / 2 + 0.2, W / 2 - 0.2],
    [W / 2 - 0.2, W / 2 - 0.2],
  ]) {
    const m = new THREE.Mesh(merlonGeo, stoneMat);
    m.position.set(mx, H + 1.25, mz);
    m.castShadow = true;
    group.add(m);
  }

  // Ornate curved stone archway trim + flanking brass lanterns over south entrance
  const doorArch = new THREE.Mesh(
    new THREE.TorusGeometry(doorW / 2, 0.16, 10, 24, Math.PI),
    darkStone,
  );
  doorArch.position.set(0, 2.95, W / 2 - T / 2 + 0.32);
  group.add(doorArch);
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffefc0,
    emissive: 0xffb347,
    emissiveIntensity: 1.8,
  });
  for (const sx of [-doorW / 2 - 0.55, doorW / 2 + 0.55]) {
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), doorGlowMat);
    lantern.position.set(sx, 2.65, W / 2 + 0.18);
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 6), brassMat);
    lCap.position.set(sx, 2.88, W / 2 + 0.18);
    group.add(lantern, lCap);
  }

  // Graceful curved pagoda-inspired slate spire roof + brass finial + corner eaves lanterns
  const roof = new THREE.Mesh(createCurvedPagodaRoofGeometry(4.9, 3.25, 4), slateRoof);
  roof.position.y = H + 0.85;
  roof.castShadow = true;
  group.add(roof);

  const spireFinial = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.35, 10), brassMat);
  spireFinial.position.y = H + 4.55;
  group.add(spireFinial);
  const spireOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), brassMat);
  spireOrb.position.y = H + 4.05;
  group.add(spireOrb);

  for (const [ex, ez] of [
    [-3.9, -3.9],
    [3.9, -3.9],
    [-3.9, 3.9],
    [3.9, 3.9],
  ]) {
    const eLantern = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), doorGlowMat);
    eLantern.position.set(ex, H + 0.65, ez);
    group.add(eLantern);
  }

  // Flagpole & pennant
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 8), woodMat);
  pole.position.set(2.9, H + 2.8, 2.9);
  group.add(pole);

  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.85, 4, 1), flagMat);
  flag.position.set(3.85, H + 3.9, 2.9);
  group.add(flag);

  // --- Interior Explorer Furniture ---
  // Central map table (with collider so players walk around it cleanly)
  const tableTop = addWall(group, colliders, ox, oz, 0, 0.92, -0.9, 2.2, 0.14, 1.25, woodMat, true);
  tableTop.castShadow = true;
  for (const [lx, lz] of [
    [-0.9, -0.45],
    [0.9, -0.45],
    [-0.9, 0.45],
    [0.9, 0.45],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 0.14), woodMat);
    leg.position.set(lx, 0.46, -0.9 + lz);
    group.add(leg);
  }
  // Open map scroll + brass lantern on table
  const scroll = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.03, 0.78), parchmentMat);
  scroll.position.set(-0.2, 1.01, -0.9);
  scroll.rotation.y = 0.08;
  group.add(scroll);

  const tableLantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffaa2b, emissiveIntensity: 1.2, roughness: 0.2 }),
  );
  tableLantern.position.set(0.7, 1.16, -0.82);
  group.add(tableLantern);

  // Bookshelf along west interior wall
  addWall(group, colliders, ox, oz, -2.65, 1.3, -1.6, 0.65, 2.5, 1.9, woodMat, true);
  const bookColors = [0x8f332c, 0x2d5b7c, 0x3f6e49, 0xc98b2b];
  for (let row = 0; row < 3; row++) {
    for (let b = 0; b < 4; b++) {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.32, 0.14),
        new THREE.MeshStandardMaterial({ color: bookColors[(row + b) % bookColors.length], roughness: 0.8 }),
      );
      book.position.set(-2.3, 0.72 + row * 0.65, -2.1 + b * 0.34);
      group.add(book);
    }
  }

  // Stacked supply crates in northeast corner
  addWall(group, colliders, ox, oz, 2.35, 0.52, -2.25, 1.0, 0.95, 1.0, woodMat, true);
  const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), woodMat);
  crate2.position.set(2.3, 1.34, -2.2);
  crate2.rotation.y = 0.35;
  group.add(crate2);

  // Hanging brass lantern orb inside ceiling
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), brassMat);
  chain.position.set(0, 5.2, 0);
  group.add(chain);

  const glowOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xffeab3,
      emissive: 0xffb347,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    }),
  );
  glowOrb.position.set(0, 4.4, 0);
  group.add(glowOrb);

  // Skip extra dynamic point light on software WebGL for steady performance
  if (!isSoftwareGl) {
    const interiorLight = new THREE.PointLight(0xffcb77, 16, 16, 1.5);
    interiorLight.position.set(0, 4.1, 0);
    group.add(interiorLight);
  }

  return { group, flag, colliders };
}

/**
 * Enterable Keeper's Cottage beside the Lighthouse (center: -12.8, 11.5).
 * Wide open east doorway faces the central island trail.
 */
export function createEnterableKeeperCottage(
  shadowTex: THREE.CanvasTexture,
  isSoftwareGl: boolean,
): {
  group: THREE.Group;
  colliders: WallBox[];
} {
  const group = new THREE.Group();
  const colliders: WallBox[] = [];
  const ox = -12.8;
  const oz = 11.5;
  const oy = groundHeightAt(ox, oz);
  group.position.set(ox, oy, oz);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(10.0, 9.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.52 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xece3d0, roughness: 0.85, side: THREE.DoubleSide });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x624329, roughness: 0.82 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x805d3b, roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xa63d33, roughness: 0.58, metalness: 0.08 });
  const hearthMat = new THREE.MeshStandardMaterial({ color: 0x6f6a62, roughness: 0.92 });
  const blanketMat = new THREE.MeshStandardMaterial({ color: 0xb5443a, roughness: 0.92 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.9 });

  const W = 6.6;
  const D = 5.8;
  const H = 3.8;
  const T = 0.4;

  // Walkable wooden floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 0.25, 0.18, D + 0.25), floorMat);
  floor.position.y = 0.02;
  floor.receiveShadow = true;
  group.add(floor);

  // North, South, West solid walls
  addWall(group, colliders, ox, oz, 0, H / 2, -D / 2 + T / 2, W, H, T, plasterMat);
  addWall(group, colliders, ox, oz, 0, H / 2, D / 2 - T / 2, W, H, T, plasterMat);
  addWall(group, colliders, ox, oz, -W / 2 + T / 2, H / 2, 0, T, H, D - T * 2, plasterMat);

  // East wall split for wide 2.4m doorway facing the island path
  const doorW = 2.4;
  const sideD = (D - doorW) / 2;
  addWall(group, colliders, ox, oz, W / 2 - T / 2, H / 2, -(doorW / 2 + sideD / 2), T, H, sideD, plasterMat);
  addWall(group, colliders, ox, oz, W / 2 - T / 2, H / 2, doorW / 2 + sideD / 2, T, H, sideD, plasterMat);
  // Lintel above doorway (pass-through)
  addWall(group, colliders, ox, oz, W / 2 - T / 2, 3.25, 0, T, 1.1, doorW, timberMat, false);

  // Timber door trim
  addWall(group, colliders, ox, oz, W / 2 - T / 2, 1.38, -doorW / 2, T + 0.1, 2.75, 0.16, timberMat, false);
  addWall(group, colliders, ox, oz, W / 2 - T / 2, 1.38, doorW / 2, T + 0.1, 2.75, 0.16, timberMat, false);

  // Flat timber ceiling + pitched roof pyramid
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.22, D + 0.6), timberMat);
  ceiling.position.y = H + 0.08;
  ceiling.castShadow = true;
  group.add(ceiling);

  const roof = new THREE.Mesh(createCurvedPagodaRoofGeometry(4.65, 2.7, 4), roofMat);
  roof.scale.set(1.06, 1.0, 0.94);
  roof.position.y = H + 0.16;
  roof.castShadow = true;
  group.add(roof);

  const bushL = createFloweringBush(0.75, 0xffe49c);
  bushL.position.set(W / 2 + 0.72, 0.02, -2.1);
  const bushR = createFloweringBush(0.75, 0xffe49c);
  bushR.position.set(W / 2 + 0.72, 0.02, 2.1);
  group.add(bushL, bushR);

  // Stone chimney rising above west fireplace
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.4, 1.1), hearthMat);
  chimney.position.set(-W / 2 + 0.45, H + 1.6, 0);
  chimney.castShadow = true;
  group.add(chimney);

  // --- Interior Cottage Props ---
  // Stone hearth fireplace on West wall with glowing embers
  addWall(group, colliders, ox, oz, -2.55, 1.1, 0, 0.85, 2.1, 1.8, hearthMat, true);
  const embers = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.35, 0.85),
    new THREE.MeshStandardMaterial({
      color: 0xffa62b,
      emissive: 0xff5a1a,
      emissiveIntensity: 1.4,
      roughness: 0.4,
    }),
  );
  embers.position.set(-2.1, 0.35, 0);
  group.add(embers);

  // Wooden cot/bed in northwest corner
  addWall(group, colliders, ox, oz, -1.0, 0.45, -1.9, 2.2, 0.6, 1.15, timberMat, true);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 1.05), blanketMat);
  blanket.position.set(-0.7, 0.82, -1.9);
  group.add(blanket);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.78), pillowMat);
  pillow.position.set(-1.75, 0.84, -1.9);
  group.add(pillow);

  // Writing desk in south corner
  addWall(group, colliders, ox, oz, 0.2, 0.78, 1.85, 1.65, 0.14, 0.9, timberMat, true);
  const deskLegGeo = new THREE.BoxGeometry(0.12, 0.76, 0.12);
  for (const [lx, lz] of [
    [-0.65, -0.32],
    [0.65, -0.32],
    [-0.65, 0.32],
    [0.65, 0.32],
  ]) {
    const leg = new THREE.Mesh(deskLegGeo, timberMat);
    leg.position.set(0.2 + lx, 0.38, 1.85 + lz);
    group.add(leg);
  }
  // Open keeper's journal on desk
  const journal = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.05, 0.38),
    new THREE.MeshStandardMaterial({ color: 0xf6eed6, roughness: 0.88 }),
  );
  journal.position.set(0.05, 0.88, 1.85);
  group.add(journal);

  // Warm hanging lamp
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffeab3, emissive: 0xffb347, emissiveIntensity: 1.4 }),
  );
  lamp.position.set(0.3, 3.15, 0);
  group.add(lamp);

  if (!isSoftwareGl) {
    const light = new THREE.PointLight(0xffb866, 13, 14, 1.5);
    light.position.set(-0.5, 2.5, 0);
    group.add(light);
  }

  return { group, colliders };
}
