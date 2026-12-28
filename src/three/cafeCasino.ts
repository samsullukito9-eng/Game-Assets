// Downtime Cafe (Image 2): Relocated far East into its own Commercial Quarter (68, -8)
// away from Nexus Central Plaza so exploring East Avenue feels like a real open-world city!
// Includes bump-mapped travertine/wood slats, curved glass corner bay, outdoor bistro patio,
// potted plants, glowing sidewalk rune rings, full Casino Lounge with stools,
// locked 2F VIP staircase + barrier, and the Omnipresent Door portal.
import * as THREE from 'three';
import type { CasinoInteractable } from '../types/map';
import type { WallBox } from './buildings';
import { createSidewalkRuneCircuitTexture } from './atmosphere';
import {
  CAFE_CENTER_X,
  CAFE_CENTER_Z,
  CAFE_FLOOR_Y,
  createTravertineTextures,
  createWoodSlatTextures,
  groundHeightAt,
} from './terrain';
import { createFloweringBush, createFlutedPedestalGeometry } from './stylizedAssets';
import { createBistroSet, createPottedPlant } from './worldProps';

export { CAFE_CENTER_X, CAFE_CENTER_Z, CAFE_FLOOR_Y };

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
    // Ensure thin walls register at least 0.56m thickness to prevent clipping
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

function createDowntimeSignTextures(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  const emCanvas = document.createElement('canvas');
  emCanvas.width = 768;
  emCanvas.height = 176;
  const etx = emCanvas.getContext('2d');

  if (ctx && etx) {
    ctx.fillStyle = '#181414';
    ctx.fillRect(0, 0, 768, 176);
    etx.fillStyle = '#000000';
    etx.fillRect(0, 0, 768, 176);

    const drawArt = (c: CanvasRenderingContext2D) => {
      // Ornate magitech cyan outer filigree frame
      c.strokeStyle = '#6AEBFF';
      c.lineWidth = 6;
      c.strokeRect(26, 20, 716, 136);

      // Inner antique gold frame
      c.strokeStyle = '#F5C96B';
      c.lineWidth = 3;
      c.strokeRect(38, 32, 692, 112);

      // Corner rune arcs
      for (const [cx, cy] of [
        [26, 88],
        [742, 88],
      ]) {
        c.strokeStyle = '#7CEEFF';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(cx, cy, 20, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = '#F5C96B';
        c.beginPath();
        c.arc(cx, cy, 6, 0, Math.PI * 2);
        c.fill();
      }

      // Glowing crisp lettering
      c.fillStyle = '#F2FDFF';
      c.font = 'bold 58px "Plus Jakarta Sans", Georgia, serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('DOWNTIME CAFE', 384, 90);
    };

    drawArt(ctx);
    drawArt(etx);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

function createPortalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 192, 12, 128, 192, 180);
    grad.addColorStop(0, '#E8FFFF');
    grad.addColorStop(0.3, '#5CE4FF');
    grad.addColorStop(0.68, '#1B5E85');
    grad.addColorStop(1, '#0A1E30');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 384);

    ctx.strokeStyle = 'rgba(247, 223, 151, 0.72)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(128, 192, 86, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(180, 248, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 192, 56, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorRuneTexture(): THREE.CanvasTexture {
  return createSidewalkRuneCircuitTexture();
}

function createSecondFloorSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#182430';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#E8B84A';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#FFE4A0';
    ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2F VIP — CLOSED', 256, 48);
    ctx.fillStyle = '#9EDFF0';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Not yet open to the public', 256, 88);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSlotScreenTexture(colorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#18181F';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#F5EFE1';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(18 + i * 76, 26, 64, 108);
      ctx.strokeStyle = '#D4A138';
      ctx.lineWidth = 4;
      ctx.strokeRect(18 + i * 76, 26, 64, 108);
    }
    ctx.fillStyle = colorHex;
    ctx.font = 'bold 48px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ['7', '♦', '★'].forEach((sym, i) => ctx.fillText(sym, 50 + i * 76, 82));
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDowntimeCafeWithCasino(
  shadowTex: THREE.CanvasTexture,
  isSoftwareGl: boolean,
): {
  group: THREE.Group;
  colliders: WallBox[];
  interactables: CasinoInteractable[];
  rouletteWheel: THREE.Mesh;
  armillarySphere: THREE.Group;
  portalRing: THREE.Mesh;
} {
  const group = new THREE.Group();
  const colliders: WallBox[] = [];
  const ox = CAFE_CENTER_X;
  const oz = CAFE_CENTER_Z;
  const oy = groundHeightAt(ox, oz);
  group.position.set(ox, oy, oz);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 23),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const trav = createTravertineTextures(8);
  const wood = createWoodSlatTextures(8);
  const limestone = new THREE.MeshStandardMaterial({
    map: trav.map,
    bumpMap: trav.bumpMap,
    bumpScale: 0.04,
    roughness: 0.7,
    side: THREE.DoubleSide,
  });
  const slatMat = new THREE.MeshStandardMaterial({
    map: wood.map,
    bumpMap: wood.bumpMap,
    bumpScale: 0.05,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  const darkFrame = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.34, metalness: 0.74 });
  const marbleBar = new THREE.MeshStandardMaterial({ color: 0xf4f0e7, roughness: 0.22, metalness: 0.08 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: 0.36, metalness: 0.08 });
  const woodChairMat = new THREE.MeshStandardMaterial({ color: 0x8a5b35, roughness: 0.65 });
  const crimsonCarpet = new THREE.MeshStandardMaterial({ color: 0x8d2028, roughness: 0.92 });
  const emeraldFelt = new THREE.MeshStandardMaterial({ color: 0x116646, roughness: 0.9 });
  const royalFelt = new THREE.MeshStandardMaterial({ color: 0x1c4a82, roughness: 0.9 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdba844, roughness: 0.22, metalness: 0.92 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbde6f5,
    roughness: 0.08,
    metalness: 0.35,
    transparent: true,
    opacity: 0.22,
  });
  const cyanGlow = new THREE.MeshStandardMaterial({
    color: 0xb8f8ff,
    emissive: 0x3ae0ff,
    emissiveIntensity: 2.0,
  });
  const goldGlow = new THREE.MeshStandardMaterial({
    color: 0xffeeb8,
    emissive: 0xf7c35c,
    emissiveIntensity: 1.75,
  });
  const warmGlow = new THREE.MeshStandardMaterial({
    color: 0xfff4d4,
    emissive: 0xffba4d,
    emissiveIntensity: 2.25,
  });

  const W = 18.0;
  const D = 16.0;
  const H1 = 4.6;
  const H2 = 4.2;
  const T = 0.4;

  // Ground floor marble slab + extended patio deck apron
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.2, D + 0.4), floorMat);
  floor.position.y = 0.02;
  floor.receiveShadow = true;
  group.add(floor);

  const patioApron = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.16, D + 2.0), limestone);
  patioApron.position.set(-W / 2 - 2.9, 0.02, 0);
  patioApron.receiveShadow = true;
  group.add(patioApron);

  // Exterior glowing sidewalk magitech rune circles + connecting circuit lines (echoing Image 2)
  const runeTex = createFloorRuneTexture();
  for (const [rx, rz, rs] of [
    [-W / 2 - 2.6, 0, 3.6],
    [-W / 2 - 2.4, 5.2, 2.5],
    [-W / 2 - 2.4, -5.2, 2.5],
  ]) {
    const rune = new THREE.Mesh(
      new THREE.PlaneGeometry(rs, rs),
      new THREE.MeshBasicMaterial({
        map: runeTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
      }),
    );
    rune.rotation.x = -Math.PI / 2;
    rune.position.set(rx, 0.115, rz);
    group.add(rune);
  }
  // Thin glowing energy trace connecting the sidewalk rune rings
  const trace = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.02, 10.6),
    new THREE.MeshBasicMaterial({
      color: 0x62ebff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
    }),
  );
  trace.position.set(-W / 2 - 2.4, 0.105, 0);
  group.add(trace);

  // Outer walls
  addBox(group, colliders, ox, oz, W / 2 - T / 2, H1 / 2, 0, T, H1, D, limestone);
  addBox(group, colliders, ox, oz, 0, H1 / 2, -D / 2 + T / 2, W, H1, T, limestone);
  addBox(group, colliders, ox, oz, 0, H1 / 2, D / 2 - T / 2, W, H1, T, limestone);

  // West glass storefront with wide open 4.2m entrance
  const doorW = 4.2;
  const sideD = (D - doorW) / 2;
  addBox(group, colliders, ox, oz, -W / 2 + T / 2, H1 / 2, -(doorW / 2 + sideD / 2), T, H1, sideD, glassMat, true);
  addBox(group, colliders, ox, oz, -W / 2 + T / 2, H1 / 2, doorW / 2 + sideD / 2, T, H1, sideD, glassMat, true);
  for (const mz of [-7.6, -5.0, -2.2, 2.2, 5.0, 7.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, H1, 0.16), darkFrame);
    post.position.set(-W / 2 + T / 2, H1 / 2, mz);
    group.add(post);
  }
  addBox(group, colliders, ox, oz, -W / 2 + T / 2, 3.85, 0, T, 1.5, doorW, darkFrame, false);
  // Subtle glowing rune header strip running along the top of the storefront glass
  const storefrontRune = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, D - 0.6), cyanGlow);
  storefrontRune.position.set(-W / 2 - 0.04, 4.18, 0);
  group.add(storefrontRune);

  // Curved glass corner accent bays with horizontal transom rings & vertical mullions (Image 2!)
  for (const cz of [-D / 2 + 0.1, D / 2 - 0.1]) {
    const cornerGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, H1, 20, 1, true),
      glassMat,
    );
    cornerGlass.position.set(-W / 2 + 0.5, H1 / 2, cz);
    group.add(cornerGlass);
    for (const ty of [0.14, 2.4, H1 - 0.14]) {
      const cornerTrim = new THREE.Mesh(
        new THREE.TorusGeometry(1.21, 0.07, 8, 24),
        darkFrame,
      );
      cornerTrim.rotation.x = Math.PI / 2;
      cornerTrim.position.set(-W / 2 + 0.5, ty, cz);
      group.add(cornerTrim);
    }
    for (let m = 0; m < 4; m++) {
      const ma = (m / 4) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, H1, 6), darkFrame);
      bar.position.set(-W / 2 + 0.5 + Math.cos(ma) * 1.19, H1 / 2, cz + Math.sin(ma) * 1.19);
      group.add(bar);
    }
    colliders.push({
      minX: ox - W / 2 + 0.5 - 1.18,
      maxX: ox - W / 2 + 0.5 + 1.18,
      minZ: oz + cz - 1.18,
      maxZ: oz + cz + 1.18,
    });
  }

  // Steel canopy awning with curved brass bullnose rim, warm soffit downlights & glowing "DOWNTIME CAFE" magitech sign
  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.28, 9.8), darkFrame);
  awning.position.set(-W / 2 - 1.8, 3.88, 0);
  awning.castShadow = true;
  group.add(awning);
  const awningRim = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 9.86, 12), brassMat);
  awningRim.rotation.x = Math.PI / 2;
  awningRim.position.set(-W / 2 - 3.7, 3.88, 0);
  group.add(awningRim);
  for (const dz of [-4.6, 0, 4.6]) {
    const ornament = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), dz === 0 ? cyanGlow : brassMat);
    ornament.position.set(-W / 2 - 3.72, 3.68, dz);
    group.add(ornament);
  }
  for (const dz of [-3.0, 0, 3.0]) {
    const downlight = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 10), warmGlow);
    downlight.position.set(-W / 2 - 1.9, 3.72, dz);
    group.add(downlight);
  }

  const signTex = createDowntimeSignTextures();
  const signPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 1.85, 8.8),
    new THREE.MeshStandardMaterial({
      map: signTex.map,
      emissive: 0xffffff,
      emissiveMap: signTex.emissiveMap,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    }),
  );
  signPanel.position.set(-W / 2 - 0.18, H1 + 1.45, 0);
  group.add(signPanel);

  // Hanging Brass Armillary Sphere Chandelier under awning
  const armillarySphere = new THREE.Group();
  armillarySphere.position.set(-W / 2 - 2.1, 2.85, 0);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.048, 10, 26), brassMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.042, 10, 22), brassMat);
  ring2.rotation.y = Math.PI / 2;
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.036, 10, 20), brassMat);
  ring3.rotation.x = Math.PI / 2;
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), cyanGlow);
  armillarySphere.add(ring1, ring2, ring3, orb);
  group.add(armillarySphere);

  // Upper band + Visible Restricted Second Floor (2F) walnut slats with rune inlays
  const upperBand = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.48, D + 0.8), limestone);
  upperBand.position.y = H1 + 0.22;
  group.add(upperBand);

  const f2Back = new THREE.Mesh(new THREE.BoxGeometry(T, H2, D), slatMat);
  f2Back.position.set(W / 2 - T / 2, H1 + H2 / 2, 0);
  const f2North = new THREE.Mesh(new THREE.BoxGeometry(W, H2, T), slatMat);
  f2North.position.set(0, H1 + H2 / 2, -D / 2 + T / 2);
  const f2South = new THREE.Mesh(new THREE.BoxGeometry(W, H2, T), slatMat);
  f2South.position.set(0, H1 + H2 / 2, D / 2 - T / 2);
  const f2West = new THREE.Mesh(new THREE.BoxGeometry(T, H2, D), slatMat);
  f2West.position.set(-W / 2 + T / 2, H1 + H2 / 2, 0);
  group.add(f2Back, f2North, f2South, f2West);

  // Vertical glowing cyan + gold rune channels inlaid across walnut upper facade (Image 2!)
  for (const tz of [-5.8, 5.8]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.14, H2 - 0.7, 0.14), cyanGlow);
    trim.position.set(-W / 2 - 0.08, H1 + H2 / 2, tz);
    const goldInlay = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.26), goldGlow);
    goldInlay.position.set(-W / 2 - 0.09, H1 + H2 / 2, tz);
    group.add(trim, goldInlay);
  }
  for (const tx of [-5.2, 2.2]) {
    const sideTrimN = new THREE.Mesh(new THREE.BoxGeometry(0.14, H2 - 0.8, 0.14), cyanGlow);
    sideTrimN.position.set(tx, H1 + H2 / 2, -D / 2 - 0.08);
    const sideTrimS = sideTrimN.clone();
    sideTrimS.position.z = D / 2 + 0.08;
    group.add(sideTrimN, sideTrimS);
  }

  // Travertine cornice + rooftop parapet planter shrubs + visible 3F office glass curtain band
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 0.58, D + 1.2), limestone);
  roof.position.y = H1 + H2 + 0.24;
  roof.castShadow = true;
  group.add(roof);

  // Subtle upper glass office tier above the walnut fascia (echoes Image 2 skyscraper crown!)
  const upperOffice = new THREE.Mesh(
    new THREE.BoxGeometry(W - 1.4, 3.2, D - 1.4),
    new THREE.MeshStandardMaterial({
      color: 0x20354e,
      emissive: 0x2f435a,
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.6,
    }),
  );
  upperOffice.position.y = H1 + H2 + 2.1;
  group.add(upperOffice);
  for (let ozm = -6; ozm <= 6; ozm += 2.4) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.25, 0.14), darkFrame);
    mullion.position.set(-W / 2 + 0.68, H1 + H2 + 2.1, ozm);
    group.add(mullion);
  }
  const officeCap = new THREE.Mesh(new THREE.BoxGeometry(W - 0.8, 0.45, D - 0.8), darkFrame);
  officeCap.position.y = H1 + H2 + 3.8;
  group.add(officeCap);

  // Rooftop parapet soft flowering greenery flanking the DOWNTIME CAFE sign
  for (const [rz, col] of [
    [-6.4, 0x9ef6ff],
    [-4.9, 0xffe49c],
    [4.9, 0xffe49c],
    [6.4, 0x9ef6ff],
  ] as [number, number][]) {
    const shrub = createFloweringBush(0.95, col);
    shrub.position.set(-W / 2 + 0.35, H1 + H2 + 0.45, rz);
    group.add(shrub);
  }

  // Outdoor patio bistro sets (table + 2 chairs + glowing lamp) & potted plants!
  for (const pz of [-5.0, 5.0]) {
    const set = createBistroSet(darkFrame, woodChairMat, warmGlow);
    set.position.set(-W / 2 - 2.6, 0.1, pz);
    set.rotation.y = Math.PI / 2;
    group.add(set);
    colliders.push({
      minX: ox - W / 2 - 2.6 - 0.85,
      maxX: ox - W / 2 - 2.6 + 0.85,
      minZ: oz + pz - 0.85,
      maxZ: oz + pz + 0.85,
    });
  }
  for (const [px, pz, py, sc] of [
    [-W / 2 - 1.1, -2.5, 0.1, 1.05],
    [-W / 2 - 1.1, 2.5, 0.1, 1.05],
    [-W / 2 + 1.1, -6.5, 0.12, 0.95],
    [-W / 2 + 1.1, 6.5, 0.12, 0.95],
  ]) {
    const p = createPottedPlant(sc);
    p.position.set(px, py, pz);
    group.add(p);
    colliders.push({
      minX: ox + px - 0.42,
      maxX: ox + px + 0.42,
      minZ: oz + pz - 0.42,
      maxZ: oz + pz + 0.42,
    });
  }

  // --- GROUND FLOOR INTERIOR ---
  // 1. Magitech Espresso Bar + backlit apothecary shelf + hanging pendant globes
  addBox(group, colliders, ox, oz, -4.6, 0.58, 4.6, 4.4, 1.08, 1.25, marbleBar, true);
  const siphonPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.28, 0.16),
    new THREE.Vector2(0.16, 0.32),
    new THREE.Vector2(0.26, 0.56),
    new THREE.Vector2(0.18, 0.78),
    new THREE.Vector2(0.05, 0.9),
  ];
  const siphonGeo = new THREE.LatheGeometry(siphonPts, 16);
  for (const bx of [-5.6, -3.6]) {
    const mach = new THREE.Mesh(siphonGeo, brassMat);
    mach.position.set(bx, 1.12, 4.6);
    mach.castShadow = true;
    group.add(mach);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 18), cyanGlow);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(bx, 1.68, 4.6);
    group.add(coil);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), warmGlow);
    bulb.position.set(bx, 2.08, 4.6);
    group.add(bulb);
  }
  addBox(group, colliders, ox, oz, -4.6, 1.8, 7.25, 4.8, 2.8, 0.5, slatMat, true);

  // Backlit glowing apothecary bottle shelf behind the espresso bar (Image 2 signature!)
  const shelfGlow = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.08, 0.42),
    warmGlow,
  );
  shelfGlow.position.set(-4.6, 2.1, 6.85);
  group.add(shelfGlow);
  for (let b = 0; b < 7; b++) {
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.36 + (b % 3) * 0.08, 8),
      b % 3 === 0 ? cyanGlow : goldGlow,
    );
    bottle.position.set(-6.2 + b * 0.54, 2.34, 6.85);
    group.add(bottle);
  }

  // Timber ceiling ribs inside cafe + warm hanging globe pendants over the bar
  for (let rz = -5.5; rz <= 5.5; rz += 2.75) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.18, 0.24), slatMat);
    rib.position.set(-4.8, H1 - 0.18, rz);
    group.add(rib);
  }
  for (const px of [-5.8, -4.6, -3.4]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 6), brassMat);
    stem.position.set(px, H1 - 0.65, 4.6);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), warmGlow);
    globe.position.set(px, H1 - 1.32, 4.6);
    group.add(stem, globe);
  }

  // Interior cafe bistro table near entrance
  const insideSet = createBistroSet(darkFrame, woodChairMat, warmGlow);
  insideSet.position.set(-5.2, 0.12, -2.2);
  group.add(insideSet);
  colliders.push({
    minX: ox - 5.2 - 0.78,
    maxX: ox - 5.2 + 0.78,
    minZ: oz - 2.2 - 0.78,
    maxZ: oz - 2.2 + 0.78,
  });

  // 2. Casino Lounge Carpet, Tables, Bar Stools, Slots & Roulette Wheel
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.04, 10.6), crimsonCarpet);
  carpet.position.set(3.2, 0.14, 0);
  carpet.receiveShadow = true;
  group.add(carpet);

  // Brass chandelier halo over the Casino Lounge
  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.08, 10, 32), brassMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.set(2.8, H1 - 0.65, 0);
  group.add(halo);

  const bjX = 1.6;
  const bjZ = -2.2;
  addBox(group, colliders, ox, oz, bjX, 0.48, bjZ, 2.8, 0.86, 1.55, darkFrame, true);
  const bjFelt = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 1.32), emeraldFelt);
  bjFelt.position.set(bjX, 0.94, bjZ);
  group.add(bjFelt);

  const hlX = 1.6;
  const hlZ = 2.4;
  addBox(group, colliders, ox, oz, hlX, 0.48, hlZ, 2.8, 0.86, 1.55, darkFrame, true);
  const hlFelt = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 1.32), royalFelt);
  hlFelt.position.set(hlX, 0.94, hlZ);
  group.add(hlFelt);

  // Velvet-topped sculpted brass bar stools with footrest rings around both card tables
  const stoolTopMat = new THREE.MeshStandardMaterial({ color: 0x6b1c22, roughness: 0.72 });
  const stoolFootGeo = new THREE.TorusGeometry(0.19, 0.02, 8, 16);
  const stoolBaseGeo = createFlutedPedestalGeometry(0.24, 0.055, 0.62);
  for (const tz of [bjZ, hlZ]) {
    for (const sx of [bjX - 0.85, bjX, bjX + 0.85]) {
      const leg = new THREE.Mesh(stoolBaseGeo, brassMat);
      leg.position.set(sx, 0.12, tz + 1.15);
      const footRing = new THREE.Mesh(stoolFootGeo, brassMat);
      footRing.rotation.x = Math.PI / 2;
      footRing.position.set(sx, 0.34, tz + 1.15);
      const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.13, 16), stoolTopMat);
      cushion.position.set(sx, 0.76, tz + 1.15);
      group.add(leg, footRing, cushion);
    }
  }

  // Golden 3-Machine Slot Row
  const slotColors = ['#D93636', '#E5A629', '#2573C9'];
  for (let i = 0; i < 3; i++) {
    const sx = 3.8 + i * 1.15;
    const sz = -6.7;
    addBox(group, colliders, ox, oz, sx, 1.05, sz, 0.9, 2.0, 0.78, darkFrame, true);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.74, 0.46),
      new THREE.MeshStandardMaterial({
        map: createSlotScreenTexture(slotColors[i]),
        emissive: 0x3b2c12,
        emissiveIntensity: 0.45,
      }),
    );
    screen.position.set(sx, 1.32, sz + 0.41);
    group.add(screen);
  }

  // Spinning Roulette Wheel
  const rlX = 6.2;
  const rlZ = -0.2;
  addBox(group, colliders, ox, oz, rlX, 0.46, rlZ, 2.0, 0.84, 2.0, darkFrame, true);
  const rouletteWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 0.16, 20),
    new THREE.MeshStandardMaterial({ color: 0x8f1f26, roughness: 0.35, metalness: 0.28 }),
  );
  rouletteWheel.position.set(rlX, 0.95, rlZ);
  group.add(rouletteWheel);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.24, 12), brassMat);
  hub.position.y = 0.1;
  rouletteWheel.add(hub);

  // 3. Restricted Second Floor Staircase & Barrier (South-East Corner)
  for (let s = 0; s < 6; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.75), slatMat);
    step.position.set(6.4, 0.2 + s * 0.34, 3.6 + s * 0.55);
    group.add(step);
  }
  addBox(
    group,
    colliders,
    ox,
    oz,
    6.4,
    1.25,
    3.1,
    2.5,
    2.2,
    0.18,
    new THREE.MeshStandardMaterial({
      color: 0xffd275,
      emissive: 0xe89b2d,
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.36,
    }),
    true,
  );
  const f2Sign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.56),
    new THREE.MeshStandardMaterial({ map: createSecondFloorSignTexture(), roughness: 0.3 }),
  );
  f2Sign.position.set(6.4, 1.75, 2.98);
  f2Sign.rotation.y = Math.PI;
  group.add(f2Sign);

  // 4. THE OMNIPRESENT DOOR (Ornate Arched Magitech Portal on North-West Interior Wall)
  const portalX = -4.2;
  const portalZ = -7.05;
  const portalArch = new THREE.Group();
  portalArch.position.set(portalX, 0.08, portalZ);

  // Glowing semicircular stepped threshold dais
  const threshold = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.95, 0.16, 24, 1, false, -Math.PI / 2, Math.PI),
    darkFrame,
  );
  threshold.position.set(0, 0.08, 0.1);
  const thresholdTrim = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.04, 8, 28, Math.PI), cyanGlow);
  thresholdTrim.rotation.x = Math.PI / 2;
  thresholdTrim.position.set(0, 0.16, 0.1);
  portalArch.add(threshold, thresholdTrim);

  // Fluted brass side columns with curved pedestals
  const pPedGeo = createFlutedPedestalGeometry(0.26, 0.16, 0.52);
  for (const sx of [-1.18, 1.18]) {
    const ped = new THREE.Mesh(pPedGeo, brassMat);
    ped.position.set(sx, 0, 0);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.85, 12), brassMat);
    col.position.set(sx, 1.44, 0);
    const cap = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 8, 16), brassMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(sx, 2.32, 0);
    portalArch.add(ped, col, cap);
    colliders.push({
      minX: ox + portalX + sx - 0.26,
      maxX: ox + portalX + sx + 0.26,
      minZ: oz + portalZ - 0.26,
      maxZ: oz + portalZ + 0.26,
    });
  }

  // Semicircular vaulted brass & cyan rune portal arch
  const archFrame = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.14, 10, 32, Math.PI), brassMat);
  archFrame.position.set(0, 2.32, 0);
  const archRune = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.045, 8, 32, Math.PI), cyanGlow);
  archRune.position.set(0, 2.32, 0.06);
  portalArch.add(archFrame, archRune);

  // Floating keystone diamond emblem at crown of arch
  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), cyanGlow);
  keystone.position.set(0, 3.62, 0.08);
  const keystoneRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 8, 20), brassMat);
  keystoneRing.position.set(0, 3.62, 0.08);
  portalArch.add(keystone, keystoneRing);

  // Arched swirling portal mirror plane
  const archShape = new THREE.Shape();
  archShape.moveTo(-1.1, 0);
  archShape.lineTo(-1.1, 2.24);
  archShape.absarc(0, 2.24, 1.1, Math.PI, 0, true);
  archShape.lineTo(1.1, 0);
  archShape.closePath();
  const archGeo = new THREE.ShapeGeometry(archShape, 24);
  // Normalize UVs cleanly across the arched shape so radial portal texture centers nicely
  const posAttr = archGeo.attributes.position as THREE.BufferAttribute;
  const uvAttr = archGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    uvAttr.setXY(i, (posAttr.getX(i) + 1.1) / 2.2, posAttr.getY(i) / 3.34);
  }
  const pSurface = new THREE.Mesh(
    archGeo,
    new THREE.MeshBasicMaterial({ map: createPortalTexture(), side: THREE.DoubleSide }),
  );
  pSurface.position.set(0, 0.08, 0.04);

  const portalRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.055, 10, 32), cyanGlow);
  portalRing.position.set(0, 1.72, 0.12);
  portalArch.add(pSurface, portalRing);
  group.add(portalArch);

  // Warm interior pendant globe lights
  for (const lx of [-4.2, 2.8]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), warmGlow);
    bulb.position.set(lx, H1 - 0.5, 0);
    group.add(bulb);
  }
  if (!isSoftwareGl) {
    const l1 = new THREE.PointLight(0xffc97a, 28, 22, 1.35);
    l1.position.set(-4.6, 3.6, 0.6);
    group.add(l1);
    const l2 = new THREE.PointLight(0xffd080, 26, 22, 1.35);
    l2.position.set(2.8, 3.6, 0);
    group.add(l2);
    const patioLight = new THREE.PointLight(0xffc573, 24, 16, 1.4);
    patioLight.position.set(-W / 2 - 2.3, 3.1, 0);
    group.add(patioLight);
  }

  const interactables: CasinoInteractable[] = [
    {
      id: 'omnipresent_door',
      game: 'portal',
      label: 'Open Omnipresent Door',
      x: ox + portalX,
      z: oz + portalZ + 1.0,
      radius: 3.1,
    },
    {
      id: 'blackjack_main',
      game: 'blackjack',
      label: 'Play Blackjack (Multiplayer)',
      x: ox + bjX,
      z: oz + bjZ,
      radius: 3.1,
    },
    {
      id: 'card_duel_main',
      game: 'hilo',
      label: 'Play Hi-Lo Card Duel (Multiplayer)',
      x: ox + hlX,
      z: oz + hlZ,
      radius: 3.1,
    },
    {
      id: 'slots_row',
      game: 'slots',
      label: 'Spin Golden Slots',
      x: ox + 4.9,
      z: oz - 6.0,
      radius: 3.0,
    },
  ];

  return { group, colliders, interactables, rouletteWheel, armillarySphere, portalRing };
}
