// Multi-part procedural 3D asset builders for the interactive island map.
import * as THREE from 'three';
import {
  DEFAULT_APPEARANCE,
  GEM_COLOR_MAP,
  HAIR_COLOR_MAP,
  MARKER_COLOR_MAP,
  decodeAppearance,
  encodeAppearance,
  resolveMarkerShape,
  type AvatarAppearance,
  type MapItem,
} from '../types/map';
import {
  createAnimeEyeTexture,
  createHairStrandGeometry,
  createOrnateKeyBowGeometry,
} from './stylizedAssets';
import { applyAnimeToonRim } from './animeShader';
import {
  WATER_LEVEL,
  createCompassDialTexture,
  createContactShadowTexture,
  createGrassTextures,
  createLighthouseStripeTexture,
  createWoodPlankTexture,
  groundHeightAt,
} from './terrain';

function createContactShadow(radius: number, shadowTex: THREE.CanvasTexture): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.04;
  return mesh;
}

/**
 * Builds the continuous coastal island terrain mesh with vertex biome coloring.
 */
export function createIslandMesh(): THREE.Mesh {
  const size = 320;
  const segments = 160;
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  const sandShallow = new THREE.Color('#958B76');
  const sandDry = new THREE.Color('#B5A992');
  const meadow = new THREE.Color('#4B784B');
  const upland = new THREE.Color('#3B6644');
  const stone = new THREE.Color('#5F6B7A');
  const seabed = new THREE.Color('#2B4A58');

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = groundHeightAt(x, z);
    pos.setY(i, h);

    // Subtle organic tint variation
    const n = Math.sin(x * 0.25 + z * 0.18) * 0.08 + Math.cos(x * 0.12 - z * 0.29) * 0.06;

    if (h < -0.5) {
      c.copy(seabed);
    } else if (h < 0.75) {
      const t = THREE.MathUtils.clamp((h + 0.5) / 1.25, 0, 1);
      c.lerpColors(sandShallow, sandDry, t);
    } else if (h < 2.2) {
      const t = THREE.MathUtils.clamp((h - 0.75) / 1.45, 0, 1);
      c.lerpColors(sandDry, meadow, t);
    } else if (h < 4.5) {
      const t = THREE.MathUtils.clamp((h - 2.2) / 2.3, 0, 1);
      c.lerpColors(meadow, upland, t);
    } else {
      const t = THREE.MathUtils.clamp((h - 4.5) / 2.0, 0, 1);
      c.lerpColors(upland, stone, t * 0.65);
    }

    c.offsetHSL(0, n * 0.15, n * 0.35);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const grassTex = createGrassTextures(8);
  const mat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({
      map: grassTex.map,
      bumpMap: grassTex.bumpMap,
      bumpScale: 0.14,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.02,
      flatShading: false,
    }),
    {
      rimColor: 0x6dd9ff,
      rimPower: 4.0,
      rimStrength: 0.24,
      toonStrength: 0.58,
    },
  );

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'island_terrain';
  return mesh;
}

/**
 * Builds the extended ocean plane out to the horizon fog.
 */
export function createWaterPlane(): { mesh: THREE.Mesh; basePositions: Float32Array } {
  const geo = new THREE.PlaneGeometry(840, 840, 64, 64);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const basePositions = new Float32Array(pos.array.length);
  basePositions.set(pos.array);

  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x3b8ea5,
    roughness: 0.16,
    metalness: 0.08,
    transparent: true,
    opacity: 0.86,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WATER_LEVEL;
  mesh.receiveShadow = true;
  mesh.name = 'ocean_water';
  return { mesh, basePositions };
}

/**
 * Composite 10-part Lighthouse group grounded on the West bluff.
 */
export function createLighthouseGroup(maxAnisotropy: number, shadowTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const x = -19;
  const z = 11;
  const y = groundHeightAt(x, z);
  group.position.set(x, y - 0.15, z);

  group.add(createContactShadow(4.2, shadowTex));

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7e786e, roughness: 0.88, metalness: 0.05 });
  const stripeTex = createLighthouseStripeTexture(maxAnisotropy);
  const towerMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.58, metalness: 0.04 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x262d30, roughness: 0.32, metalness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xb63930, roughness: 0.42, metalness: 0.18 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfff0b5,
    emissive: 0xffc857,
    emissiveIntensity: 0.9,
    roughness: 0.12,
    metalness: 0.1,
  });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.78, metalness: 0.05 });

  // Stone foundation plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.95, 1.3, 12), stoneMat);
  base.position.y = 0.65;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Tapered striped tower
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 2.1, 8.6, 18), towerMat);
  tower.position.y = 5.4;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  // Gallery deck & railing ring
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 1.65, 0.38, 16), darkMetal);
  gallery.position.y = 9.75;
  gallery.castShadow = true;
  group.add(gallery);

  const rail = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.06, 8, 24), darkMetal);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 10.35;
  group.add(rail);

  // Lantern glass core
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 1.55, 12), glassMat);
  lantern.position.y = 10.7;
  group.add(lantern);

  // Conical roof & brass finial
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.42, 1.45, 16), roofMat);
  roof.position.y = 12.15;
  roof.castShadow = true;
  group.add(roof);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshStandardMaterial({
    color: 0xe3b341,
    roughness: 0.22,
    metalness: 0.92,
  }));
  finial.position.y = 12.95;
  group.add(finial);

  // Timber entry door frame
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.3), doorMat);
  door.position.set(1.95, 1.7, 0);
  door.rotation.y = Math.PI / 2;
  door.castShadow = true;
  group.add(door);

  return group;
}

/**
 * Composite Stone Watchtower group on the North highland ridge.
 */
export function createWatchtowerGroup(shadowTex: THREE.CanvasTexture): {
  group: THREE.Group;
  flag: THREE.Mesh;
} {
  const group = new THREE.Group();
  const x = 7;
  const z = -18;
  const y = groundHeightAt(x, z);
  group.position.set(x, y - 0.12, z);

  group.add(createContactShadow(4.0, shadowTex));

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a857b, roughness: 0.88, metalness: 0.04 });
  const darkStone = new THREE.MeshStandardMaterial({ color: 0x6b675f, roughness: 0.9, metalness: 0.05 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x694c31, roughness: 0.82, metalness: 0.04 });
  const slateRoof = new THREE.MeshStandardMaterial({ color: 0x3b4d5a, roughness: 0.52, metalness: 0.14 });
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xd9821e, roughness: 0.72, side: THREE.DoubleSide });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.0, 5.2), darkStone);
  foundation.position.y = 0.5;
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  group.add(foundation);

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.0, 6.2, 4.0), stoneMat);
  body.position.y = 3.9;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Overhanging parapet deck
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.9, 4.8), darkStone);
  parapet.position.y = 7.35;
  parapet.castShadow = true;
  group.add(parapet);

  // 4 corner crenellations
  const merlonGeo = new THREE.BoxGeometry(1.15, 0.85, 1.15);
  const offsets = [
    [-1.8, -1.8],
    [1.8, -1.8],
    [-1.8, 1.8],
    [1.8, 1.8],
  ];
  for (const [ox, oz] of offsets) {
    const m = new THREE.Mesh(merlonGeo, stoneMat);
    m.position.set(ox, 8.2, oz);
    m.castShadow = true;
    group.add(m);
  }

  // Timber roof shelter
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.1, 4), slateRoof);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 8.95;
  roof.castShadow = true;
  group.add(roof);

  // Door facing south
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.1, 0.25), woodMat);
  door.position.set(0, 1.9, 2.02);
  group.add(door);

  // Window slit
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.2, 0.2), new THREE.MeshStandardMaterial({
    color: 0x222628,
    roughness: 0.5,
  }));
  slit.position.set(0, 5.0, 2.02);
  group.add(slit);

  // Flagpole + waving pennant
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), woodMat);
  pole.position.set(1.8, 9.8, 1.8);
  group.add(pole);

  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.85, 4, 1), flagMat);
  flag.position.set(2.7, 10.9, 1.8);
  group.add(flag);

  return { group, flag };
}

/**
 * Composite Compass Shrine group at the central island ridge.
 */
export function createCompassShrineGroup(maxAnisotropy: number, shadowTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const x = 0;
  const z = 1;
  const y = groundHeightAt(x, z);
  group.position.set(x, y - 0.05, z);

  group.add(createContactShadow(4.8, shadowTex));

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcbc2b0, roughness: 0.84, metalness: 0.05 });
  const darkStone = new THREE.MeshStandardMaterial({ color: 0x8d8475, roughness: 0.88, metalness: 0.06 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd49c36, roughness: 0.26, metalness: 0.9 });

  // Outer stepped stone ring
  const lowerStep = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.75, 0.36, 24), darkStone);
  lowerStep.position.y = 0.18;
  lowerStep.receiveShadow = true;
  lowerStep.castShadow = true;
  group.add(lowerStep);

  // Engraved compass dial floor (offset Y to avoid Z-fighting)
  const dialTex = createCompassDialTexture(maxAnisotropy);
  const dialFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(3.85, 3.9, 0.18, 32),
    new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.65, metalness: 0.08 }),
  );
  dialFloor.position.y = 0.42;
  dialFloor.receiveShadow = true;
  group.add(dialFloor);

  // Twin carved arch pillars & lintel
  const pillarGeo = new THREE.BoxGeometry(0.85, 4.2, 0.85);
  const pLeft = new THREE.Mesh(pillarGeo, stoneMat);
  pLeft.position.set(-2.5, 2.4, -2.1);
  pLeft.castShadow = true;
  pLeft.receiveShadow = true;
  group.add(pLeft);

  const pRight = new THREE.Mesh(pillarGeo, stoneMat);
  pRight.position.set(2.5, 2.4, -2.1);
  pRight.castShadow = true;
  pRight.receiveShadow = true;
  group.add(pRight);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.72, 1.1), darkStone);
  lintel.position.set(0, 4.65, -2.1);
  lintel.castShadow = true;
  group.add(lintel);

  // Brass astrolabe ring hanging under the arch
  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 10, 28), brassMat);
  ringOuter.position.set(0, 3.4, -2.1);
  group.add(ringOuter);

  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 8, 22), brassMat);
  ringInner.rotation.y = Math.PI / 2;
  ringInner.position.set(0, 3.4, -2.1);
  group.add(ringInner);

  return group;
}

/**
 * Composite Explorer's Campfire Camp on the East meadow.
 */
export function createCampGroup(shadowTex: THREE.CanvasTexture): {
  group: THREE.Group;
  flame: THREE.Mesh;
} {
  const group = new THREE.Group();
  const x = 17;
  const z = 6;
  const y = groundHeightAt(x, z);
  group.position.set(x, y - 0.05, z);

  group.add(createContactShadow(4.5, shadowTex));

  const canvasMat = new THREE.MeshStandardMaterial({ color: 0xe6d8be, roughness: 0.9, metalness: 0.0 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4b2e, roughness: 0.86, metalness: 0.02 });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7c7872, roughness: 0.9 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x997044, roughness: 0.8 });

  // A-frame canvas tent
  const tentGeo = new THREE.ConeGeometry(2.15, 2.5, 4);
  tentGeo.rotateY(Math.PI / 4);
  const tent = new THREE.Mesh(tentGeo, canvasMat);
  tent.scale.set(1.25, 1.0, 1.0);
  tent.position.set(2.1, 1.25, -1.6);
  tent.rotation.y = -0.5;
  tent.castShadow = true;
  tent.receiveShadow = true;
  group.add(tent);

  // Supply crate
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 0.85), crateMat);
  crate.position.set(0.3, 0.45, -2.7);
  crate.rotation.y = 0.25;
  crate.castShadow = true;
  group.add(crate);

  // Campfire stone ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), rockMat);
    stone.position.set(Math.cos(a) * 0.95, 0.16, Math.sin(a) * 0.95);
    stone.scale.set(1.1, 0.65, 1.0);
    group.add(stone);
  }

  // Crossed logs
  const logGeo = new THREE.CylinderGeometry(0.09, 0.1, 1.1, 8);
  const log1 = new THREE.Mesh(logGeo, woodMat);
  log1.rotation.z = Math.PI / 2;
  log1.position.y = 0.14;
  group.add(log1);

  const log2 = new THREE.Mesh(logGeo, woodMat);
  log2.rotation.x = Math.PI / 2;
  log2.rotation.z = 0.4;
  log2.position.y = 0.16;
  group.add(log2);

  // Warm stylized flame cone
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 0.95, 6),
    new THREE.MeshStandardMaterial({
      color: 0xffa62b,
      emissive: 0xff6b1a,
      emissiveIntensity: 1.25,
      roughness: 0.4,
    }),
  );
  flame.position.y = 0.56;
  group.add(flame);

  // Seated log bench
  const bench = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 2.2, 8), woodMat);
  bench.rotation.z = Math.PI / 2;
  bench.rotation.y = 0.4;
  bench.position.set(-1.3, 0.25, 1.8);
  bench.castShadow = true;
  group.add(bench);

  return { group, flame };
}

/**
 * Composite Wooden Pier and moored Rowboat in the southern cove.
 */
export function createPierAndBoatGroup(maxAnisotropy: number): {
  group: THREE.Group;
  boat: THREE.Group;
} {
  const group = new THREE.Group();
  const x = 10;
  const z = 25;
  group.position.set(x, WATER_LEVEL, z);

  const plankTex = createWoodPlankTexture(maxAnisotropy);
  const deckMat = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.78, metalness: 0.04 });
  const pilingMat = new THREE.MeshStandardMaterial({ color: 0x5c432c, roughness: 0.9, metalness: 0.02 });
  const boatMat = new THREE.MeshStandardMaterial({ color: 0x9f4a3c, roughness: 0.55, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xeadfc9, roughness: 0.65 });

  // Main wooden walkway extending south over the water
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 13.5), deckMat);
  deck.position.set(0, 0.95, 4.5);
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Pilings in pairs
  const pilingGeo = new THREE.CylinderGeometry(0.18, 0.2, 3.0, 8);
  for (let i = 0; i < 5; i++) {
    const pz = -1.0 + i * 2.8;
    for (const px of [-1.35, 1.35]) {
      const post = new THREE.Mesh(pilingGeo, pilingMat);
      post.position.set(px, 0.25, pz);
      post.castShadow = true;
      group.add(post);
    }
  }

  // Moored rowboat bobbing slightly beside the pier
  const boat = new THREE.Group();
  boat.position.set(3.6, 0.12, 8.2);
  boat.rotation.y = 0.25;

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.55, 3.4), boatMat);
  hull.castShadow = true;
  boat.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.08, 1.3, 4), boatMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1.0, 0.5, 1.0);
  bow.position.set(0, 0.05, 2.2);
  boat.add(bow);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.45), trimMat);
  bench.position.set(0, 0.3, -0.2);
  boat.add(bench);

  group.add(boat);
  return { group, boat };
}

/**
 * Instanced stylized pine forest and coastal boulders seated flush on the terrain.
 */
export function createForestAndRocks(): THREE.Group {
  const group = new THREE.Group();

  // Deterministic pseudo-random generator
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Avoid placing trees directly on landmarks or paths
  const isClearOfLandmarks = (x: number, z: number): boolean => {
    const clearZones = [
      [0, 1, 7.8],
      [-19, 11, 7.2],
      [-12.8, 11.5, 7.4],
      [7, -18, 8.6],
      [21, -8, 10.6],
      [17, 6, 7.0],
      [10, 24, 7.2],
    ];
    for (const [lx, lz, lr] of clearZones) {
      if (Math.hypot(x - lx, z - lz) < lr) return false;
    }
    return true;
  };

  const treeCoords: { x: number; y: number; z: number; s: number; r: number }[] = [];
  for (let i = 0; i < 240 && treeCoords.length < 78; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 7 + Math.sqrt(rand()) * 27;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const y = groundHeightAt(x, z);
    if (y > 1.5 && isClearOfLandmarks(x, z)) {
      let tooClose = false;
      for (const t of treeCoords) {
        if (Math.hypot(x - t.x, z - t.z) < 2.9) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) {
        treeCoords.push({
          x,
          y,
          z,
          s: 0.78 + rand() * 0.48,
          r: rand() * Math.PI * 2,
        });
      }
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.5, 7);
  trunkGeo.translate(0, 0.75, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x624831, roughness: 0.92 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  trunks.castShadow = true;
  trunks.receiveShadow = true;

  const boughGeo1 = new THREE.ConeGeometry(1.45, 2.3, 7);
  boughGeo1.translate(0, 2.25, 0);
  const boughGeo2 = new THREE.ConeGeometry(1.12, 1.95, 7);
  boughGeo2.translate(0, 3.45, 0);
  const boughGeo3 = new THREE.ConeGeometry(0.75, 1.5, 7);
  boughGeo3.translate(0, 4.45, 0);

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.0,
    flatShading: true,
  });

  const foliage1 = new THREE.InstancedMesh(boughGeo1, foliageMat, treeCoords.length);
  const foliage2 = new THREE.InstancedMesh(boughGeo2, foliageMat, treeCoords.length);
  const foliage3 = new THREE.InstancedMesh(boughGeo3, foliageMat, treeCoords.length);
  foliage1.castShadow = true;
  foliage2.castShadow = true;
  foliage3.castShadow = true;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const greens = [0x3b6941, 0x457446, 0x2f5b3a, 0x527d47];

  treeCoords.forEach((t, i) => {
    dummy.position.set(t.x, t.y - 0.08, t.z);
    dummy.rotation.set(0, t.r, 0);
    dummy.scale.setScalar(t.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    foliage1.setMatrixAt(i, dummy.matrix);
    foliage2.setMatrixAt(i, dummy.matrix);
    foliage3.setMatrixAt(i, dummy.matrix);

    tint.setHex(greens[i % greens.length]);
    tint.offsetHSL(0, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.06);
    foliage1.setColorAt(i, tint);
    foliage2.setColorAt(i, tint);
    foliage3.setColorAt(i, tint);
  });

  trunks.computeBoundingSphere();
  foliage1.computeBoundingSphere();
  foliage2.computeBoundingSphere();
  foliage3.computeBoundingSphere();

  group.add(trunks, foliage1, foliage2, foliage3);

  // Coastal & ridge boulders
  const rockCoords: { x: number; y: number; z: number; sx: number; sy: number; sz: number; r: number }[] = [];
  for (let i = 0; i < 120 && rockCoords.length < 38; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 12 + rand() * 25;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const y = groundHeightAt(x, z);
    if (y > -0.35 && isClearOfLandmarks(x, z)) {
      rockCoords.push({
        x,
        y,
        z,
        sx: 0.65 + rand() * 1.15,
        sy: 0.45 + rand() * 0.65,
        sz: 0.65 + rand() * 1.1,
        r: rand() * Math.PI * 2,
      });
    }
  }

  const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.04,
    flatShading: true,
  });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCoords.length);
  rocks.castShadow = true;
  rocks.receiveShadow = true;

  const rockColors = [0x8b867d, 0x7b7770, 0x979085];
  rockCoords.forEach((rk, i) => {
    dummy.position.set(rk.x, rk.y + rk.sy * 0.25, rk.z);
    dummy.rotation.set(rand() * 0.4, rk.r, rand() * 0.4);
    dummy.scale.set(rk.sx, rk.sy, rk.sz);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    tint.setHex(rockColors[i % rockColors.length]);
    rocks.setColorAt(i, tint);
  });
  rocks.computeBoundingSphere();
  group.add(rocks);

  return group;
}

export interface MarkerVisual {
  id: string;
  root: THREE.Group;
  floatPart: THREE.Group;
  ring: THREE.Mesh;
  hitProxy: THREE.Mesh;
  baseColorNum: number;
  isClaimed: boolean;
  isGrounded: boolean;
  restY: number;
  restRotX: number;
  restRotZ: number;
  physY: number;
  physVy: number;
  physSpinX: number;
  physSpinZ: number;
  settled: boolean;
}

function createPaperNoteTexture(accentHex: string, isClaimed: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Warm aged parchment sheet
    ctx.fillStyle = isClaimed ? '#D2D6D8' : '#F4E9CE';
    ctx.fillRect(0, 0, 256, 320);

    // Subtle border frame
    ctx.strokeStyle = isClaimed ? '#98A1A6' : '#C3AF82';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 232, 296);

    // Faint corner fold tint
    ctx.fillStyle = isClaimed ? 'rgba(90,100,105,0.12)' : 'rgba(138,108,58,0.14)';
    ctx.beginPath();
    ctx.moveTo(204, 0);
    ctx.lineTo(256, 52);
    ctx.lineTo(204, 52);
    ctx.closePath();
    ctx.fill();

    // Hand-inked writing lines
    ctx.fillStyle = isClaimed ? '#778287' : '#53412B';
    const widths = [148, 176, 162, 182, 134, 168, 118];
    widths.forEach((w, idx) => {
      ctx.fillRect(36, 56 + idx * 28, w, 7);
    });

    // Small wax seal near bottom right
    ctx.fillStyle = isClaimed ? '#7E888C' : accentHex;
    ctx.beginPath();
    ctx.arc(190, 260, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isClaimed ? '#687175' : 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(190, 260, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Multi-part 3D marker visual for an Item or Hint (supports paper, key, scroll, chest, crystal, lantern).
 * Unclaimed markers shine vibrantly; claimed markers shift to muted frosted slate.
 */
export function createMarkerVisual(
  item: MapItem,
  isClaimed: boolean,
  shadowTex: THREE.CanvasTexture,
): MarkerVisual {
  const palette = MARKER_COLOR_MAP[item.color] ?? MARKER_COLOR_MAP.amber;
  const colorNum = isClaimed ? 0x8d999e : palette.num;

  const root = new THREE.Group();
  root.position.set(item.x, item.y, item.z);
  const scaleFactor =
    typeof item.scale === 'number' && Number.isFinite(item.scale)
      ? THREE.MathUtils.clamp(item.scale, 0.4, 3.0)
      : 1.0;
  root.scale.setScalar(scaleFactor);

  const isGrounded = item.placementStyle === 'grounded';
  const shape = resolveMarkerShape(item.type, item.shape);

  root.add(createContactShadow(isGrounded ? 0.9 : 1.45, shadowTex));

  // Ground pedestal base (only for classic floating beacons)
  if (!isGrounded) {
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.85, 0.28, 12),
      new THREE.MeshStandardMaterial({
        color: isClaimed ? 0xbec5c7 : 0xe6dfd0,
        roughness: 0.8,
        metalness: 0.08,
      }),
    );
    plinth.position.y = 0.14;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    root.add(plinth);
  }

  // Colored ground ring (subtle low-profile halo for grounded physical objects)
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(isGrounded ? 0.72 : 1.02, isGrounded ? 0.04 : 0.085, 8, 28),
    new THREE.MeshStandardMaterial({
      color: colorNum,
      emissive: colorNum,
      emissiveIntensity: isClaimed ? 0.04 : isGrounded ? 0.2 : 0.48,
      roughness: 0.35,
      transparent: isGrounded,
      opacity: isGrounded ? 0.5 : 1.0,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  // Floating or grounded physics object container
  const floatPart = new THREE.Group();
  const restY = isGrounded
    ? shape === 'paper'
      ? 0.08
      : shape === 'key'
        ? 0.11
        : shape === 'scroll'
          ? 0.25
          : shape === 'chest'
            ? 0.42
            : shape === 'crystal'
              ? 0.48
              : 0.55
    : isClaimed
      ? 1.25
      : 1.65;
  const restRotX = isGrounded
    ? shape === 'paper'
      ? -Math.PI / 2 + 0.04
      : shape === 'key'
        ? -Math.PI / 2
        : 0
    : 0;
  const restRotZ = isGrounded
    ? shape === 'paper'
      ? 0.18
      : shape === 'key'
        ? 0.35
        : 0
    : 0;

  // Grounded physical objects stay firmly seated right where placed (no repeating drop loop!)
  const physY = restY;
  floatPart.position.y = physY;
  floatPart.rotation.x = restRotX;
  floatPart.rotation.z = restRotZ;

  const brassMat = new THREE.MeshStandardMaterial({
    color: isClaimed ? 0x7c868a : 0xe3b14d,
    roughness: isClaimed ? 0.65 : 0.22,
    metalness: isClaimed ? 0.35 : 0.9,
  });

  // Marker visual shape selector (defined above)

  if (shape === 'paper') {
    const paperGroup = new THREE.Group();
    const paperTex = createPaperNoteTexture(palette.hex, isClaimed);
    const sheetMat = new THREE.MeshStandardMaterial({
      map: paperTex,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
      emissive: isClaimed ? 0x000000 : colorNum,
      emissiveIntensity: isClaimed ? 0 : 0.14,
      transparent: isClaimed,
      opacity: isClaimed ? 0.72 : 1.0,
    });
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.18, 0.045), sheetMat);
    sheet.castShadow = true;
    paperGroup.add(sheet);

    // Subtle curled parchment top & bottom rolls
    const curlMat = new THREE.MeshStandardMaterial({
      color: isClaimed ? 0xc2c8ca : 0xe5d3ab,
      roughness: 0.82,
      transparent: isClaimed,
      opacity: isClaimed ? 0.72 : 1.0,
    });
    const topCurl = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.94, 10), curlMat);
    topCurl.rotation.z = Math.PI / 2;
    topCurl.position.set(0, 0.59, 0.03);
    paperGroup.add(topCurl);

    const botCurl = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.94, 10), curlMat);
    botCurl.rotation.z = Math.PI / 2;
    botCurl.position.set(0, -0.59, -0.03);
    paperGroup.add(botCurl);

    // Raised wax seal coin on front face
    const seal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.04, 12),
      new THREE.MeshStandardMaterial({
        color: colorNum,
        emissive: colorNum,
        emissiveIntensity: isClaimed ? 0.04 : 0.35,
        roughness: 0.4,
      }),
    );
    seal.rotation.x = Math.PI / 2;
    seal.position.set(0.22, -0.34, 0.04);
    paperGroup.add(seal);

    paperGroup.rotation.x = -0.18;
    paperGroup.rotation.z = 0.08;
    floatPart.add(paperGroup);
  } else if (shape === 'key') {
    const keyGroup = new THREE.Group();
    const keyMat = new THREE.MeshStandardMaterial({
      color: isClaimed ? 0x8d999e : colorNum === 0xd9821e ? 0xe5b140 : colorNum,
      emissive: colorNum,
      emissiveIntensity: isClaimed ? 0.04 : 0.3,
      roughness: isClaimed ? 0.65 : 0.24,
      metalness: isClaimed ? 0.3 : 0.88,
      transparent: isClaimed,
      opacity: isClaimed ? 0.72 : 1.0,
    });

    // True hollow-bow extruded filigree skeleton key handle (real cutout geometry!)
    const bow = new THREE.Mesh(createOrnateKeyBowGeometry(), keyMat);
    bow.position.set(0, 0.56, 0);
    bow.castShadow = true;
    keyGroup.add(bow);

    const bowGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), brassMat);
    bowGem.position.set(0, 0.94, 0);
    keyGroup.add(bowGem);

    // Flared collar beneath bow
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.14, 14), brassMat);
    collar.position.set(0, 0.2, 0);
    keyGroup.add(collar);

    // Tapered ornate key shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 1.05, 12), keyMat);
    shaft.position.set(0, -0.32, 0);
    shaft.castShadow = true;
    keyGroup.add(shaft);

    // Rounded finial tip bulb
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), brassMat);
    tip.position.set(0, -0.84, 0);
    keyGroup.add(tip);

    // Rounded sculpted bit teeth
    for (const [ty, tw] of [
      [-0.68, 0.34],
      [-0.49, 0.24],
      [-0.32, 0.18],
    ]) {
      const tooth = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, Math.max(0.06, tw - 0.08), 6, 10), keyMat);
      tooth.rotation.z = Math.PI / 2;
      tooth.position.set(tw / 2, ty, 0);
      keyGroup.add(tooth);
    }

    keyGroup.rotation.z = -0.38;
    floatPart.add(keyGroup);
  } else if (shape === 'scroll') {
    const scrollGroup = new THREE.Group();
    const parchmentMat = new THREE.MeshStandardMaterial({
      color: isClaimed ? 0xc2c8ca : 0xf2e4c2,
      emissive: isClaimed ? 0x000000 : colorNum,
      emissiveIntensity: isClaimed ? 0 : 0.14,
      roughness: 0.85,
      transparent: isClaimed,
      opacity: isClaimed ? 0.7 : 1.0,
    });
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.15, 18), parchmentMat);
    roll.rotation.z = Math.PI / 2;
    roll.castShadow = true;
    scrollGroup.add(roll);

    // Ornate turned brass roller end caps with finial orbs
    for (const sx of [-0.62, 0.62]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.2, 12), brassMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(sx, 0, 0);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), brassMat);
      finial.position.set(sx + Math.sign(sx) * 0.12, 0, 0);
      scrollGroup.add(cap, finial);
    }

    // Accent ribbon band + seal emblem around center
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.245, 0.045, 8, 22),
      new THREE.MeshStandardMaterial({
        color: colorNum,
        emissive: colorNum,
        emissiveIntensity: isClaimed ? 0.04 : 0.48,
        roughness: 0.4,
      }),
    );
    band.rotation.y = Math.PI / 2;
    scrollGroup.add(band);

    scrollGroup.rotation.z = 0.28;
    scrollGroup.rotation.y = 0.4;
    floatPart.add(scrollGroup);
  } else if (shape === 'chest') {
    const chestGroup = new THREE.Group();
    const woodBodyMat = new THREE.MeshStandardMaterial({
      color: isClaimed ? 0x7b8488 : 0x7a4b29,
      roughness: 0.68,
      metalness: 0.1,
      transparent: isClaimed,
      opacity: isClaimed ? 0.72 : 1.0,
    });
    const baseBox = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.54, 0.72), woodBodyMat);
    baseBox.position.y = -0.14;
    baseBox.castShadow = true;
    chestGroup.add(baseBox);

    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 1.06, 18, 1, false, 0, Math.PI),
      woodBodyMat,
    );
    lid.rotation.z = Math.PI / 2;
    lid.rotation.x = -Math.PI / 2;
    lid.position.y = 0.13;
    lid.castShadow = true;
    chestGroup.add(lid);

    // Curved brass arch straps wrapping cleanly around dome lid
    for (const sx of [-0.36, 0.36]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.76), brassMat);
      strap.position.set(sx, -0.13, 0);
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.038, 8, 20, Math.PI), brassMat);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx, 0.13, 0);
      chestGroup.add(strap, arch);
    }

    // Glowing diamond lock clasp framed in brass
    const claspFrame = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 16), brassMat);
    claspFrame.position.set(0, 0.06, 0.38);
    const claspGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshStandardMaterial({
        color: colorNum,
        emissive: colorNum,
        emissiveIntensity: isClaimed ? 0.05 : 0.9,
        roughness: 0.18,
        metalness: 0.45,
      }),
    );
    claspGem.position.set(0, 0.06, 0.41);
    chestGroup.add(claspFrame, claspGem);

    floatPart.add(chestGroup);
  } else if (shape === 'crystal') {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(isClaimed ? 0.48 : 0.62, 0),
      new THREE.MeshStandardMaterial({
        color: colorNum,
        emissive: colorNum,
        emissiveIntensity: isClaimed ? 0.04 : 0.75,
        roughness: isClaimed ? 0.72 : 0.12,
        metalness: isClaimed ? 0.15 : 0.35,
        transparent: isClaimed,
        opacity: isClaimed ? 0.65 : 1.0,
      }),
    );
    core.scale.set(0.84, 1.28, 0.84);
    core.castShadow = true;
    floatPart.add(core);

    const frame = new THREE.Mesh(new THREE.TorusGeometry(isClaimed ? 0.68 : 0.84, 0.048, 10, 28), brassMat);
    frame.rotation.x = Math.PI / 3;
    const frame2 = new THREE.Mesh(new THREE.TorusGeometry(isClaimed ? 0.56 : 0.68, 0.032, 8, 24), brassMat);
    frame2.rotation.y = Math.PI / 3;
    frame2.rotation.x = -Math.PI / 5;
    floatPart.add(frame, frame2);
  } else {
    // Soft glowing globe lantern with curved brass ribs & pointed pagoda caps
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 12),
      new THREE.MeshStandardMaterial({
        color: colorNum,
        emissive: colorNum,
        emissiveIntensity: isClaimed ? 0.05 : 0.85,
        roughness: isClaimed ? 0.75 : 0.18,
        metalness: 0.12,
        transparent: isClaimed,
        opacity: isClaimed ? 0.65 : 1.0,
      }),
    );
    beacon.scale.set(0.92, 1.18, 0.92);
    beacon.castShadow = true;
    floatPart.add(beacon);

    const ribRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.032, 8, 22), brassMat);
    ribRing.rotation.x = Math.PI / 2;
    floatPart.add(ribRing);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.42, 8), brassMat);
    cap.position.y = 0.62;
    floatPart.add(cap);

    const bottomCap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 8), brassMat);
    bottomCap.rotation.x = Math.PI;
    bottomCap.position.y = -0.62;
    floatPart.add(bottomCap);
  }

  // Tall thin sky needle beam only for floating beacons (grounded real objects stay clean!)
  if (!isGrounded) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.15, isClaimed ? 2.2 : 5.2, 8),
      new THREE.MeshBasicMaterial({
        color: colorNum,
        transparent: true,
        opacity: isClaimed ? 0.08 : 0.3,
        depthWrite: false,
      }),
    );
    beam.position.y = isClaimed ? 1.8 : 3.4;
    root.add(beam);
  }

  root.add(floatPart);

  // Invisible generous raycast hit proxy cylinder for effortless clicking
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(isGrounded ? 1.0 : 1.35, isGrounded ? 1.0 : 1.35, isGrounded ? 2.2 : 4.5, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = isGrounded ? 0.9 : 2.0;
  hitProxy.userData.itemId = item.id;
  root.add(hitProxy);

  return {
    id: item.id,
    root,
    floatPart,
    ring,
    hitProxy,
    baseColorNum: colorNum,
    isClaimed,
    isGrounded,
    restY,
    restRotX,
    restRotZ,
    physY,
    physVy: 0,
    physSpinX: 0,
    physSpinZ: 0,
    settled: true,
  };
}

function createNameTagSprite(text: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const label = text.slice(0, 24);
    ctx.font = 'bold 42px "Plus Jakarta Sans", sans-serif';
    const textW = Math.min(460, ctx.measureText(label).width + 52);
    const x = (canvas.width - textW) / 2;
    const y = 20;
    const h = 72;
    const r = 18;

    ctx.fillStyle = 'rgba(250, 248, 243, 0.94)';
    ctx.strokeStyle = 'rgba(24, 33, 29, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + textW - r, y);
    ctx.quadraticCurveTo(x + textW, y, x + textW, y + r);
    ctx.lineTo(x + textW, y + h - r);
    ctx.quadraticCurveTo(x + textW, y + h, x + textW - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#18211D';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, canvas.width / 2, y + h / 2 + 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }),
  );
  sprite.scale.set(2.4, 0.52, 1);
  sprite.position.set(0, 2.55, 0);
  sprite.renderOrder = 10;
  return sprite;
}

export interface PlayerAvatarVisual {
  uid: string;
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  targetPos: THREE.Vector3;
  vel: THREE.Vector3;
  lastSnapTime: number;
  targetYaw: number;
  labelName: string;
  nameSprite: THREE.Sprite | null;
  colorKey: string;
  styleKey: string;
}

/**
 * Charming stylized customizable 3D explorer avatar with tapered curved hair,
 * headgear, capes, coat colors, and glowing elemental Vision gem.
 */
export function createPlayerAvatarGroup(
  uid: string,
  displayName: string,
  colorKey: keyof typeof MARKER_COLOR_MAP,
  shadowTex: THREE.CanvasTexture | null,
  appearanceOrStyle?: AvatarAppearance | string,
  showNameTag = true,
): PlayerAvatarVisual {
  const palette = MARKER_COLOR_MAP[colorKey] ?? MARKER_COLOR_MAP.cobalt;
  const appearance: AvatarAppearance =
    typeof appearanceOrStyle === 'string'
      ? decodeAppearance(appearanceOrStyle)
      : appearanceOrStyle ?? DEFAULT_APPEARANCE;
  const styleKey = encodeAppearance(appearance);
  const hairInfo = HAIR_COLOR_MAP[appearance.hairColor] ?? HAIR_COLOR_MAP.espresso;
  const gemInfo = GEM_COLOR_MAP[appearance.gemColor] ?? GEM_COLOR_MAP.cyan;

  const root = new THREE.Group();
  const shadowMesh = shadowTex ? createContactShadow(0.76, shadowTex) : null;
  if (shadowMesh) root.add(shadowMesh);

  const coatMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: palette.num, roughness: 0.46, metalness: 0.08 }),
    { rimColor: 0x9ceeff, rimPower: 2.6, rimStrength: 0.42, toonStrength: 0.74 },
  );
  const trimGoldMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0xe6be63, roughness: 0.24, metalness: 0.88 }),
    { rimColor: 0xffeaa8, rimPower: 2.8, rimStrength: 0.34, toonStrength: 0.55 },
  );
  const creamMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.6 }),
    { rimColor: 0xc2f2ff, rimPower: 2.7, rimStrength: 0.36, toonStrength: 0.72 },
  );
  const skinMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0xf7dac0, roughness: 0.62 }),
    { rimColor: 0xffdfc4, rimPower: 2.6, rimStrength: 0.32, toonStrength: 0.72 },
  );
  const hairMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: hairInfo.num, roughness: 0.34, metalness: 0.12 }),
    { rimColor: 0xb8f3ff, rimPower: 2.5, rimStrength: 0.45, toonStrength: 0.74 },
  );
  const bootMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0x35261f, roughness: 0.48, metalness: 0.14 }),
    { rimColor: 0x8be2ff, rimPower: 2.9, rimStrength: 0.3, toonStrength: 0.68 },
  );
  const pantsMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0x2a3342, roughness: 0.7 }),
    { rimColor: 0x8be2ff, rimPower: 2.9, rimStrength: 0.32, toonStrength: 0.7 },
  );
  const packMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0x7c5434, roughness: 0.65 }),
    { rimColor: 0xffd79e, rimPower: 2.8, rimStrength: 0.3, toonStrength: 0.68 },
  );
  const hatMat = applyAnimeToonRim(
    new THREE.MeshStandardMaterial({ color: 0x263143, roughness: 0.5 }),
    { rimColor: 0x9ceeff, rimPower: 2.6, rimStrength: 0.4, toonStrength: 0.72 },
  );
  const visionMat = new THREE.MeshStandardMaterial({
    color: gemInfo.num,
    emissive: gemInfo.num,
    emissiveIntensity: 1.9,
    roughness: 0.12,
  });

  // Smooth capsule legs + cuffed explorer boots
  const legGeo = new THREE.CapsuleGeometry(0.088, 0.42, 6, 12);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.135, 0.38, 0);
  leftLeg.castShadow = true;
  root.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.135, 0.38, 0);
  rightLeg.castShadow = true;
  root.add(rightLeg);

  const bootGeo = new THREE.CapsuleGeometry(0.095, 0.13, 6, 10);
  const cuffGeo = new THREE.TorusGeometry(0.098, 0.022, 8, 16);
  for (const leg of [leftLeg, rightLeg]) {
    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, -0.28, 0.06);
    const cuff = new THREE.Mesh(cuffGeo, trimGoldMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.17, 0);
    leg.add(boot, cuff);
  }

  // Tapered anime explorer torso with flared skirt/coattails & gold belt sash
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.35, 0.34, 18), coatMat);
  skirt.position.y = 0.72;
  skirt.castShadow = true;
  root.add(skirt);

  const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 8, 24), trimGoldMat);
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.position.y = 0.56;
  root.add(skirtTrim);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.48, 18), coatMat);
  torso.position.y = 1.1;
  torso.castShadow = true;
  root.add(torso);

  const shirtFront = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10), creamMat);
  shirtFront.scale.set(0.9, 1.05, 0.52);
  shirtFront.position.set(0, 1.14, 0.15);
  root.add(shirtFront);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.036, 8, 22), trimGoldMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.87;
  root.add(belt);

  // Chest buckle / elemental brooch
  const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), visionMat);
  brooch.position.set(0, 1.24, 0.24);
  root.add(brooch);

  // Customizable Cape / Scarf style
  if (appearance.capeStyle !== 'none') {
    const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.056, 8, 22), creamMat);
    scarfCollar.rotation.x = Math.PI / 2;
    scarfCollar.position.y = 1.32;
    root.add(scarfCollar);

    if (appearance.capeStyle === 'traveler') {
      const cape = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.34, 0.68, 12, 1, true, Math.PI * 0.65, Math.PI * 0.7),
        coatMat,
      );
      cape.position.set(0, 0.98, -0.06);
      cape.rotation.x = 0.2;
      cape.material = coatMat.clone();
      cape.material.side = THREE.DoubleSide;
      root.add(cape);
    } else if (appearance.capeStyle === 'royal') {
      const cloakMat = coatMat.clone();
      cloakMat.side = THREE.DoubleSide;
      const cloak = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.44, 1.12, 14, 1, true, Math.PI * 0.58, Math.PI * 0.84),
        cloakMat,
      );
      cloak.position.set(0, 0.76, -0.08);
      cloak.rotation.x = 0.22;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.022, 8, 18, Math.PI * 0.84), trimGoldMat);
      trim.rotation.x = Math.PI / 2;
      trim.rotation.z = Math.PI * 0.58;
      trim.position.set(0, 0.22, -0.2);
      root.add(cloak, trim);
    } else if (appearance.capeStyle === 'scarf') {
      const tail1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.48, 6, 8), visionMat);
      tail1.position.set(-0.08, 1.06, -0.24);
      tail1.rotation.x = 0.36;
      tail1.rotation.z = 0.14;
      const tail2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.36, 6, 8), creamMat);
      tail2.position.set(0.08, 1.1, -0.26);
      tail2.rotation.x = 0.48;
      tail2.rotation.z = -0.18;
      root.add(tail1, tail2);
    }
  }

  // Rounded leather satchel backpack with glowing Vision charm
  const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.2, 8, 12), packMat);
  pack.scale.set(1.22, 1.0, 0.72);
  pack.position.set(0, 1.08, -0.22);
  pack.castShadow = true;
  root.add(pack);

  const visionRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 8, 16), trimGoldMat);
  visionRing.position.set(0.17, 0.94, -0.26);
  const visionGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), visionMat);
  visionGem.position.set(0.17, 0.94, -0.26);
  root.add(visionRing, visionGem);

  // Smooth tapered capsule arms with gold cuffs & rounded hands
  const armGeo = new THREE.CapsuleGeometry(0.07, 0.36, 6, 10);
  const leftArm = new THREE.Mesh(armGeo, coatMat);
  leftArm.position.set(-0.33, 1.06, 0);
  leftArm.rotation.z = 0.14;
  leftArm.castShadow = true;
  root.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, coatMat);
  rightArm.position.set(0.33, 1.06, 0);
  rightArm.rotation.z = -0.14;
  rightArm.castShadow = true;
  root.add(rightArm);

  const handGeo = new THREE.SphereGeometry(0.064, 10, 8);
  const cuffArmGeo = new THREE.TorusGeometry(0.076, 0.02, 8, 14);
  for (const arm of [leftArm, rightArm]) {
    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(0, -0.22, 0);
    const armCuff = new THREE.Mesh(cuffArmGeo, trimGoldMat);
    armCuff.rotation.x = Math.PI / 2;
    armCuff.position.set(0, -0.14, 0);
    arm.add(hand, armCuff);
  }

  // Smooth expressive anime-proportioned head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.275, 20, 16), skinMat);
  head.scale.set(1.0, 0.96, 0.94);
  head.position.y = 1.62;
  head.castShadow = true;
  root.add(head);

  // Painted expressive anime eyes facing (+Z)
  const eyeTex = createAnimeEyeTexture(gemInfo.hex);
  const eyeMat = new THREE.MeshBasicMaterial({ map: eyeTex, transparent: true });
  const eyePlaneGeo = new THREE.PlaneGeometry(0.115, 0.115);
  const lEye = new THREE.Mesh(eyePlaneGeo, eyeMat);
  lEye.position.set(-0.092, 1.605, 0.256);
  lEye.rotation.y = -0.22;
  const rEye = new THREE.Mesh(eyePlaneGeo, eyeMat);
  rEye.position.set(0.092, 1.605, 0.256);
  rEye.rotation.y = 0.22;
  root.add(lEye, rEye);

  // Soft blush dots on cheeks
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xffa0a0, transparent: true, opacity: 0.42 });
  for (const sx of [-0.145, 0.145]) {
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.032, 10), blushMat);
    blush.position.set(sx, 1.545, 0.242);
    blush.rotation.y = sx < 0 ? -0.45 : 0.45;
    root.add(blush);
  }

  // Sculpted real-strand stylized anime hair (curved tapered locks — zero cones/capsules!)
  const hairGroup = new THREE.Group();
  root.add(hairGroup);

  const addStrand = (
    pts: [number, number, number][],
    w0: number,
    w1: number,
    th: number,
    normHint: [number, number, number] = [0, 0, 1],
    segs = 8,
  ) => {
    const geo = createHairStrandGeometry(
      pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
      w0,
      w1,
      th,
      segs,
      new THREE.Vector3(normHint[0], normHint[1], normHint[2]),
    );
    const lock = new THREE.Mesh(geo, hairMat);
    hairGroup.add(lock);
  };

  // Fitted inner hair scalp shell so zero skin gaps ever peek between strands
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.285, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.set(0, 1.64, -0.025);
  hairCap.rotation.x = -0.18;
  hairGroup.add(hairCap);

  // Layered curved forehead bangs framing the anime eyes cleanly
  addStrand(
    [
      [-0.02, 1.9, 0.14],
      [-0.05, 1.79, 0.27],
      [-0.01, 1.67, 0.285],
    ],
    0.13,
    0.015,
    0.06,
    [0, 0.2, 1],
  );
  addStrand(
    [
      [0.08, 1.89, 0.12],
      [0.12, 1.77, 0.255],
      [0.08, 1.64, 0.278],
    ],
    0.12,
    0.015,
    0.058,
    [0.3, 0.15, 1],
  );
  addStrand(
    [
      [-0.12, 1.88, 0.1],
      [-0.17, 1.75, 0.235],
      [-0.13, 1.61, 0.265],
    ],
    0.115,
    0.015,
    0.055,
    [-0.35, 0.15, 1],
  );
  // Side temple face-framing locks curving gently past the cheeks
  for (const sx of [-1, 1]) {
    addStrand(
      [
        [sx * 0.19, 1.83, 0.04],
        [sx * 0.27, 1.67, 0.11],
        [sx * 0.24, 1.49, 0.13],
        [sx * 0.19, 1.38, 0.11],
      ],
      0.13,
      0.015,
      0.07,
      [sx, 0, 0.45],
      9,
    );
    addStrand(
      [
        [sx * 0.21, 1.78, -0.05],
        [sx * 0.29, 1.6, 0.0],
        [sx * 0.25, 1.42, 0.01],
      ],
      0.125,
      0.015,
      0.068,
      [sx, 0, -0.2],
      7,
    );
  }

  // Crown ridge swept ahoge curl (adds unmistakable anime silhouette!)
  const addAhoge = (dirX = 1) => {
    addStrand(
      [
        [0, 1.9, 0.02],
        [dirX * 0.08, 2.02, 0.06],
        [dirX * 0.19, 1.98, 0.02],
        [dirX * 0.22, 1.89, -0.03],
      ],
      0.065,
      0.01,
      0.042,
      [0, 0.2, 1],
      8,
    );
  };

  if (appearance.hairStyle === 'adventurer') {
    // Layered hero windswept back locks fanning slightly outward
    const angles = [-0.82, -0.52, -0.26, 0, 0.26, 0.52, 0.82];
    angles.forEach((a, i) => {
      const len = i % 2 === 0 ? 0.42 : 0.34;
      const sx = Math.sin(a);
      const sz = -Math.cos(a);
      addStrand(
        [
          [sx * 0.2, 1.8, sz * 0.16],
          [sx * 0.28, 1.6, sz * 0.27],
          [sx * 0.31, 1.6 - len * 0.6, sz * (0.31 + len * 0.16)],
          [sx * 0.28, 1.6 - len, sz * (0.34 + len * 0.28)],
        ],
        0.15,
        0.018,
        0.075,
        [sx, 0, sz],
        8,
      );
    });
    if (appearance.hatStyle === 'none' || appearance.hatStyle === 'crown') addAhoge(1);
  } else if (appearance.hairStyle === 'bob') {
    // Graceful inward-curled chin-length bob wrapping the jawline
    const count = 9;
    for (let i = 0; i < count; i++) {
      const a = THREE.MathUtils.lerp(-1.28, 1.28, i / (count - 1));
      const sx = Math.sin(a);
      const sz = -Math.cos(a);
      addStrand(
        [
          [sx * 0.2, 1.8, sz * 0.17],
          [sx * 0.31, 1.62, sz * 0.27],
          [sx * 0.31, 1.48, sz * 0.27],
          [sx * 0.23, 1.38, sz * 0.2],
        ],
        0.17,
        0.04,
        0.08,
        [sx, 0, sz],
        8,
      );
    }
  } else if (appearance.hairStyle === 'ponytail') {
    // Swept nape locks gathering into an ornate gold hair-tie
    for (const a of [-0.58, -0.28, 0, 0.28, 0.58]) {
      const sx = Math.sin(a);
      const sz = -Math.cos(a);
      addStrand(
        [
          [sx * 0.18, 1.82, sz * 0.16],
          [sx * 0.16, 1.68, -0.25],
          [sx * 0.04, 1.65, -0.31],
        ],
        0.14,
        0.06,
        0.068,
        [sx, 0.2, sz],
        7,
      );
    }
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.022, 8, 16), trimGoldMat);
    tie.position.set(0, 1.65, -0.31);
    hairGroup.add(tie);
    // 7 billowing curved cascading ponytail ribbons fanning gracefully down the back
    const tailSpecs: [number, number, number][] = [
      [0, 0.0, 0.86],
      [-0.08, -0.04, 0.78],
      [0.08, -0.04, 0.78],
      [-0.14, 0.03, 0.68],
      [0.14, 0.03, 0.68],
      [-0.05, 0.06, 0.7],
      [0.05, 0.06, 0.7],
    ];
    for (const [ox, oz, len] of tailSpecs) {
      addStrand(
        [
          [ox * 0.35, 1.65, -0.31],
          [ox * 1.15, 1.68 - len * 0.12, -0.44 + oz],
          [ox * 1.45, 1.6 - len * 0.52, -0.52 + oz],
          [ox * 0.9, 1.6 - len, -0.48 + oz],
        ],
        0.14,
        0.015,
        0.082,
        [ox * 2, 0.1, -1],
        10,
      );
    }
  } else if (appearance.hairStyle === 'twin') {
    // Neat swept back nape + dual gold hair-rings with cascading multi-strand twin tails
    for (const a of [-0.5, 0, 0.5]) {
      const sx = Math.sin(a);
      const sz = -Math.cos(a);
      addStrand(
        [
          [sx * 0.18, 1.78, sz * 0.17],
          [sx * 0.24, 1.56, sz * 0.26],
          [sx * 0.2, 1.44, sz * 0.22],
        ],
        0.16,
        0.03,
        0.072,
        [sx, 0, sz],
        6,
      );
    }
    for (const side of [-1, 1]) {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.02, 8, 14), trimGoldMat);
      tie.rotation.y = Math.PI / 2;
      tie.position.set(side * 0.29, 1.68, -0.14);
      hairGroup.add(tie);
      const curls: [number, number, number][] = [
        [0, 0, 0.78],
        [-0.07, -0.05, 0.72],
        [0.07, 0.04, 0.68],
        [0.04, -0.08, 0.62],
        [-0.05, 0.07, 0.58],
      ];
      for (const [dz, oy, len] of curls) {
        addStrand(
          [
            [side * 0.29, 1.68, -0.14],
            [side * 0.44, 1.64 + oy, -0.19 + dz],
            [side * 0.5 + side * 0.03, 1.6 - len * 0.52 + oy, -0.22 + dz * 1.4],
            [side * 0.42, 1.6 - len + oy, -0.2 + dz * 1.2],
          ],
          0.13,
          0.015,
          0.076,
          [side, 0, -0.35],
          10,
        );
      }
    }
  } else if (appearance.hairStyle === 'knight') {
    // Dramatic long layered flowing shoulder-mantle locks + windswept crest
    const angles = [-0.95, -0.7, -0.46, -0.22, 0, 0.22, 0.46, 0.7, 0.95];
    angles.forEach((a, i) => {
      const sx = Math.sin(a);
      const sz = -Math.cos(a);
      const len = i === 4 ? 0.88 : i === 3 || i === 5 ? 0.82 : i % 2 === 0 ? 0.72 : 0.64;
      addStrand(
        [
          [sx * 0.2, 1.82, sz * 0.16],
          [sx * 0.29, 1.6, sz * 0.27],
          [sx * 0.34, 1.56 - len * 0.48, sz * (0.31 + len * 0.12)],
          [sx * 0.36, 1.56 - len, sz * (0.33 + len * 0.22)],
        ],
        0.165,
        0.02,
        0.08,
        [sx, 0, sz],
        10,
      );
    });
    if (appearance.hatStyle === 'none' || appearance.hatStyle === 'crown') addAhoge(-1);
  }

  // Customizable Headgear / Hat Style
  if (appearance.hatStyle === 'explorer') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.49, 0.05, 22), hatMat);
    brim.position.set(0, 1.84, -0.02);
    brim.rotation.x = -0.08;
    brim.castShadow = true;
    const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 22), trimGoldMat);
    hatBand.rotation.x = Math.PI / 2 - 0.08;
    hatBand.position.set(0, 1.89, -0.02);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.34, 16), hatMat);
    crown.position.set(0, 2.02, -0.04);
    crown.rotation.x = -0.14;
    const plume = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.28, 6, 8), creamMat);
    plume.position.set(0.24, 2.04, -0.08);
    plume.rotation.z = -0.58;
    plume.rotation.x = -0.35;
    root.add(brim, hatBand, crown, plume);
  } else if (appearance.hatStyle === 'beret') {
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 10), coatMat);
    beret.scale.set(1.08, 0.38, 1.08);
    beret.position.set(0.04, 1.88, -0.02);
    beret.rotation.z = -0.18;
    const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), trimGoldMat);
    pin.position.set(0.22, 1.9, 0.14);
    root.add(beret, pin);
  } else if (appearance.hatStyle === 'crown') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.028, 8, 28), trimGoldMat);
    halo.rotation.x = Math.PI / 2 - 0.22;
    halo.position.set(0, 2.04, -0.06);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), visionMat);
    star.position.set(0, 2.02, 0.24);
    root.add(halo, star);
  } else if (appearance.hatStyle === 'hood') {
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.335, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.68),
      coatMat,
    );
    hood.position.set(0, 1.68, -0.05);
    hood.rotation.x = -0.25;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 8, 20, Math.PI * 1.25), trimGoldMat);
    trim.position.set(0, 1.68, 0.12);
    trim.rotation.z = -Math.PI * 0.12;
    root.add(hood, trim);
  }

  const nameSprite = showNameTag ? createNameTagSprite(displayName) : null;
  if (nameSprite) root.add(nameSprite);

  return {
    uid,
    root,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    targetPos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    lastSnapTime: performance.now(),
    targetYaw: 0,
    labelName: displayName,
    nameSprite,
    colorKey,
    styleKey,
  };
}
