// Sculpted, stylized 3D open-world RPG asset builders (true multi-part silhouettes,
// hollow ExtrudeGeometry profiles with Path cutouts, curved LatheGeometry vessels,
// painted anime eye decals, dappled painterly foliage textures, and floating dusk fireflies).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { applyAnimeToonRim } from './animeShader';

/**
 * Generates a painted anime-style iris/eye canvas texture so character faces look expressive
 * like a stylized open-world RPG instead of plain black spheres.
 */
export function createAnimeEyeTexture(irisHex = '#3D78A8'): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    // Soft white sclera ellipse
    ctx.fillStyle = '#FBF9F6';
    ctx.beginPath();
    ctx.ellipse(64, 66, 48, 52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich vertical iris gradient
    const g = ctx.createLinearGradient(0, 22, 0, 112);
    g.addColorStop(0, '#131D2E');
    g.addColorStop(0.35, irisHex);
    g.addColorStop(0.88, '#9BE5FF');
    g.addColorStop(1, '#E6FBFF');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(64, 66, 36, 43, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deep pupil core
    ctx.fillStyle = '#0D131F';
    ctx.beginPath();
    ctx.ellipse(64, 66, 17, 23, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glossy specular catchlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(46, 44, 12, 14, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(82, 86, 6, 0, Math.PI * 2);
    ctx.fill();

    // Crisp curved upper eyelash arch
    ctx.strokeStyle = '#1C1618';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(64, 72, 46, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    // Delicate lower lash tint
    ctx.strokeStyle = 'rgba(28,22,24,0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(64, 64, 48, Math.PI * 0.25, Math.PI * 0.75);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a soft painterly dappled foliage texture for tree crowns & shrubs
 * (breaks up flat matte shading with subtle sunlit leaf clusters).
 */
export function createPainterlyFoliageTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#C8D8C2';
    ctx.fillRect(0, 0, size, size);
    let seed = 7331;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const tones = ['#96B38E', '#AEC8A3', '#DCEAD2', '#EEF7E6', '#83A37C'];
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = tones[i % tones.length];
      ctx.globalAlpha = 0.38 + rand() * 0.32;
      const x = rand() * size;
      const y = rand() * size;
      const rx = 8 + rand() * 18;
      const ry = 6 + rand() * 12;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Creates a soft luminous radial orb sprite for floating blue-hour fireflies / magitech motes.
 */
export function createMoteTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.28, 'rgba(135,238,255,0.75)');
    grad.addColorStop(1, 'rgba(80,200,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Gently displaces a sphere geometry smoothly (no harsh low-poly facets) to create
 * painterly, cloud-like anime tree canopies and lush flowering shrubs.
 */
export function createSoftFoliagePuffGeometry(
  radius: number,
  seed = 1,
  widthSegs = 14,
  heightSegs = 10,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, widthSegs, heightSegs);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const wave =
      Math.sin(x * 2.1 + seed * 1.7) * Math.cos(z * 2.0 - seed * 1.1) * 0.14 +
      Math.sin(y * 2.8 + seed * 2.3) * 0.08;
    const flattenBottom = y < 0 ? 0.72 : 1.05;
    const s = 1 + wave;
    pos.setXYZ(i, x * s, y * s * flattenBottom, z * s);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Tapered, root-flared stylized tree trunk built via LatheGeometry.
 */
export function createSculptedTrunkGeometry(height = 3.2): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.32, height * 0.18),
    new THREE.Vector2(0.24, height * 0.5),
    new THREE.Vector2(0.19, height * 0.85),
    new THREE.Vector2(0.15, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 12);
  geo.computeVertexNormals();
  return geo;
}

/**
 * True hollow-bow ornate extruded skeleton key geometry (Shape with trefoil & central hole cutouts).
 */
export function createOrnateKeyBowGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.36, 0, Math.PI * 2, false);

  const centerHole = new THREE.Path();
  centerHole.absarc(0, 0, 0.14, 0, Math.PI * 2, true);
  shape.holes.push(centerHole);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const lobe = new THREE.Path();
    lobe.absarc(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.055, 0, Math.PI * 2, true);
    shape.holes.push(lobe);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 24,
  });
  geo.translate(0, 0, -0.03);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Graceful curved stone pedestal / urn base built via LatheGeometry.
 */
export function createFlutedPedestalGeometry(baseR = 0.34, topR = 0.18, h = 0.85): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(baseR, 0),
    new THREE.Vector2(baseR * 0.94, h * 0.16),
    new THREE.Vector2(baseR * 0.62, h * 0.36),
    new THREE.Vector2(baseR * 0.7, h * 0.62),
    new THREE.Vector2(topR * 1.12, h * 0.86),
    new THREE.Vector2(topR, h),
  ];
  const geo = new THREE.LatheGeometry(pts, 14);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved crescent blade fin for the Nexus Central Plaza monolith.
 */
export function createCrescentFinGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(1.2, 2.2, 1.35, 5.4);
  shape.quadraticCurveTo(1.4, 8.2, 0.25, 10.6);
  shape.quadraticCurveTo(0.45, 7.8, 0.18, 4.9);
  shape.quadraticCurveTo(-0.15, 2.4, -0.55, 0.3);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.1,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.translate(0, 0, -0.22);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted rounded aero hover-vehicle hull profile (sleek teardrop coupe silhouette).
 */
export function createHoverCarHullGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-2.15, 0.42);
  shape.quadraticCurveTo(-2.35, 0.78, -1.85, 0.98);
  shape.lineTo(-0.85, 1.12);
  shape.quadraticCurveTo(0.2, 1.24, 1.35, 0.98);
  shape.quadraticCurveTo(2.38, 0.8, 2.3, 0.48);
  shape.quadraticCurveTo(1.9, 0.3, -1.75, 0.3);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.72,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.14,
    bevelSegments: 4,
    curveSegments: 18,
  });
  geo.translate(0, 0, -0.86);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * True sculpted rear aero spoiler wing profile for 2055 hover-coupes.
 */
export function createSpoilerWingGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.28, 0);
  shape.quadraticCurveTo(-0.08, 0.08, 0.22, 0.06);
  shape.lineTo(0.18, -0.02);
  shape.quadraticCurveTo(-0.08, -0.04, -0.28, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 1.76,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.88);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sleek swept-wing delta flying shuttle silhouette.
 */
export function createDeltaShuttleGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 2.2);
  shape.quadraticCurveTo(0.65, 0.8, 1.85, -1.1);
  shape.lineTo(1.45, -1.55);
  shape.lineTo(0.55, -1.25);
  shape.lineTo(0, -1.75);
  shape.lineTo(-0.55, -1.25);
  shape.lineTo(-1.45, -1.55);
  shape.lineTo(-1.85, -1.1);
  shape.quadraticCurveTo(-0.65, 0.8, 0, 2.2);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.12, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted streamlined curved boat/hover-skiff hull.
 */
export function createSculptedBoatHullGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 3.6);
  shape.quadraticCurveTo(1.45, 1.9, 1.38, -0.6);
  shape.quadraticCurveTo(1.3, -2.5, 0.9, -3.1);
  shape.lineTo(-0.9, -3.1);
  shape.quadraticCurveTo(-1.3, -2.5, -1.38, -0.6);
  shape.quadraticCurveTo(-1.45, 1.9, 0, 3.6);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.14,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Ornate sculpted Roman-Magitech Civic Colonnade Arch framing Nexus Central Plaza entrances.
 */
export function createSculptedCivicArch(
  stoneMat: THREE.Material,
  darkMetal: THREE.Material,
  brassMat: THREE.Material,
  glowCyan: THREE.Material,
  warmGlow: THREE.Material,
): THREE.Group {
  const arch = new THREE.Group();

  const colBaseGeo = createFlutedPedestalGeometry(1.18, 0.76, 1.55);
  const colCapGeo = new THREE.CylinderGeometry(1.12, 0.72, 0.85, 12);

  for (const sx of [-6.9, 6.9]) {
    const base = new THREE.Mesh(colBaseGeo, darkMetal);
    base.position.set(sx, 0, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    arch.add(base);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.74, 6.4, 14), stoneMat);
    shaft.position.set(sx, 4.75, 0);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    arch.add(shaft);

    for (const ry of [2.1, 7.6]) {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.08, 8, 16), brassMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(sx, ry, 0);
      arch.add(collar);
    }

    const cap = new THREE.Mesh(colCapGeo, darkMetal);
    cap.position.set(sx, 8.3, 0);
    cap.castShadow = true;
    arch.add(cap);

    const sconce = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), warmGlow);
    sconce.position.set(sx + (sx < 0 ? 0.95 : -0.95), 5.6, 0);
    arch.add(sconce);
  }

  const archSpan = new THREE.Mesh(new THREE.TorusGeometry(6.9, 0.56, 12, 40, Math.PI), stoneMat);
  archSpan.position.set(0, 8.65, 0);
  archSpan.castShadow = true;
  arch.add(archSpan);

  const brassArc = new THREE.Mesh(new THREE.TorusGeometry(6.32, 0.14, 8, 40, Math.PI), brassMat);
  brassArc.position.set(0, 8.65, 0);
  arch.add(brassArc);

  const cyanArc = new THREE.Mesh(new THREE.TorusGeometry(6.9, 0.12, 8, 40, Math.PI), glowCyan);
  cyanArc.position.set(0, 8.65, 0.56);
  arch.add(cyanArc);
  const cyanArcBack = cyanArc.clone();
  cyanArcBack.position.z = -0.56;
  arch.add(cyanArcBack);

  const keystone = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.65, 1.35, 6), darkMetal);
  keystone.position.set(0, 15.65, 0);
  arch.add(keystone);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), glowCyan);
  gem.position.set(0, 14.3, 0);
  arch.add(gem);
  const gemHalo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 8, 24), brassMat);
  gemHalo.rotation.x = Math.PI / 2;
  gemHalo.position.set(0, 14.3, 0);
  arch.add(gemHalo);

  return arch;
}

/**
 * True sculpted S-curved cast-iron park bench with contoured individual wood slats,
 * beveled side armrests, brass rivets, and flat grounded feet.
 */
export function createSculptedParkBench(
  darkMetal: THREE.Material,
  woodMat: THREE.Material,
  brassMat: THREE.Material,
): THREE.Group {
  const bench = new THREE.Group();

  // Contoured curved timber slats with rounded bevel profile
  const slatGeo = new THREE.CapsuleGeometry(0.032, 2.24, 4, 8);
  slatGeo.rotateZ(Math.PI / 2);
  const seatProfile: [number, number][] = [
    [0.44, 0.24],
    [0.42, 0.1],
    [0.41, -0.05],
    [0.42, -0.19],
  ];
  for (const [sy, sz] of seatProfile) {
    const slat = new THREE.Mesh(slatGeo, woodMat);
    slat.scale.set(1, 0.72, 1.65);
    slat.position.set(0, sy, sz);
    slat.castShadow = true;
    slat.receiveShadow = true;
    bench.add(slat);
  }
  const backProfile: [number, number, number][] = [
    [0.62, -0.25, -0.2],
    [0.77, -0.29, -0.24],
    [0.92, -0.34, -0.28],
  ];
  for (const [by, bz, rx] of backProfile) {
    const back = new THREE.Mesh(slatGeo, woodMat);
    back.scale.set(1, 1.55, 0.65);
    back.position.set(0, by, bz);
    back.rotation.x = rx;
    back.castShadow = true;
    bench.add(back);
  }

  // Sculpted wrought-iron side scroll frames grounded precisely at y = 0
  const legCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0, 0.28),
    new THREE.Vector3(0, 0.22, 0.24),
    new THREE.Vector3(0, 0.43, 0.22),
    new THREE.Vector3(0, 0.4, -0.22),
    new THREE.Vector3(0, 0.2, -0.25),
    new THREE.Vector3(0, 0.0, -0.29),
  ]);
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.43, 0.24),
    new THREE.Vector3(0, 0.66, 0.26),
    new THREE.Vector3(0, 0.68, -0.1),
    new THREE.Vector3(0, 0.96, -0.34),
  ]);
  const legGeo = new THREE.TubeGeometry(legCurve, 18, 0.042, 8, false);
  const armGeo = new THREE.TubeGeometry(armCurve, 16, 0.036, 8, false);
  const footPadGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.04, 10);
  const rivetGeo = new THREE.SphereGeometry(0.022, 6, 6);

  for (const sx of [-1.02, 1.02]) {
    const leg = new THREE.Mesh(legGeo, darkMetal);
    leg.position.x = sx;
    leg.castShadow = true;
    const arm = new THREE.Mesh(armGeo, darkMetal);
    arm.position.x = sx;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), brassMat);
    cap.position.set(sx, 0.97, -0.35);
    const padF = new THREE.Mesh(footPadGeo, darkMetal);
    padF.position.set(sx, 0.02, 0.28);
    const padB = new THREE.Mesh(footPadGeo, darkMetal);
    padB.position.set(sx, 0.02, -0.29);
    const rivet = new THREE.Mesh(rivetGeo, brassMat);
    rivet.position.set(sx, 0.44, 0.22);
    bench.add(leg, arm, cap, padF, padB, rivet);
  }

  // Center cast-iron under-support brace for realism
  const brace = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.045, 0.055), darkMetal);
  brace.position.set(0, 0.28, -0.02);
  bench.add(brace);

  return bench;
}

/**
 * Ornate sculpted flowering bush cluster (painterly rounded puffs + glowing blossoms).
 */
export function createFloweringBush(scale = 1, blossomColor = 0x9ef6ff): THREE.Group {
  const g = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3b7345,
    roughness: 0.84,
    flatShading: false,
  });
  const blossomMat = new THREE.MeshStandardMaterial({
    color: blossomColor,
    emissive: blossomColor,
    emissiveIntensity: 0.65,
    roughness: 0.45,
  });

  const offsets: [number, number, number, number, number][] = [
    [0, 0.45, 0, 0.58, 1],
    [-0.42, 0.34, 0.22, 0.44, 2],
    [0.44, 0.36, -0.15, 0.46, 3],
    [0.12, 0.32, 0.38, 0.38, 4],
  ];
  for (const [bx, by, bz, r, seed] of offsets) {
    const puff = new THREE.Mesh(createSoftFoliagePuffGeometry(r, seed, 10, 8), leafMat);
    puff.position.set(bx, by, bz);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), blossomMat);
    fl.position.set(Math.cos(a) * 0.48, 0.62 + (i % 2) * 0.16, Math.sin(a) * 0.44);
    g.add(fl);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Ornate sculpted fountain chalice bowl (LatheGeometry).
 */
export function createFountainBowlGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(4.6, 0.12),
    new THREE.Vector2(5.15, 0.25),
    new THREE.Vector2(5.48, 0.58),
    new THREE.Vector2(5.28, 0.92),
    new THREE.Vector2(5.55, 1.06),
    new THREE.Vector2(5.32, 1.15),
    new THREE.Vector2(4.85, 1.12),
    new THREE.Vector2(4.7, 0.85),
    new THREE.Vector2(4.45, 0.12),
  ];
  const geo = new THREE.LatheGeometry(pts, 48);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sweeping swan-neck curved streetlamp arm geometry (TubeGeometry).
 */
export function createCurvedLampArmGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 5.15, 0),
    new THREE.Vector3(0, 6.25, 0.18),
    new THREE.Vector3(0, 6.45, 0.82),
    new THREE.Vector3(0, 6.08, 1.18),
  ]);
  return new THREE.TubeGeometry(curve, 14, 0.065, 7, false);
}

/**
 * Graceful curved roof eave geometry for stylized watchtower & cottages.
 */
export function createCurvedPagodaRoofGeometry(baseR: number, height: number, sides = 4): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(baseR * 1.16, 0),
    new THREE.Vector2(baseR * 0.92, height * 0.16),
    new THREE.Vector2(baseR * 0.62, height * 0.44),
    new THREE.Vector2(baseR * 0.26, height * 0.78),
    new THREE.Vector2(0.06, height),
  ];
  const geo = new THREE.LatheGeometry(pts, sides);
  geo.rotateY(Math.PI / sides);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Floating blue-hour magitech firefly motes animated 100% on the GPU
 * (single uniform uTime upload per frame — zero CPU buffer updates).
 */
export function createDuskFireflies(count = 140): {
  points: THREE.Points;
  uniforms: { uTime: { value: number } };
} {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const cCyan = new THREE.Color('#6AEBFF');
  const cGold = new THREE.Color('#FFD27D');
  const c = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 6 + Math.sqrt(rand()) * 78;
    positions[i * 3] = Math.cos(angle) * dist;
    positions[i * 3 + 1] = 2.0 + rand() * 5.8;
    positions[i * 3 + 2] = Math.sin(angle) * dist;

    c.copy(i % 3 === 0 ? cGold : cCyan);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
    phases[i] = rand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute float aPhase;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = color;
        vec3 p = position;
        p.x += sin(uTime * 0.45 + aPhase) * 0.85;
        p.y += sin(uTime * 0.72 + aPhase * 1.3) * 0.48;
        p.z += cos(uTime * 0.38 + aPhase * 0.8) * 0.85;
        vTwinkle = 0.55 + 0.45 * sin(uTime * 2.1 + aPhase * 3.0);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(240.0 / max(1.0, -mvPosition.z), 2.0, 26.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = smoothstep(0.5, 0.0, d);
        glow = glow * glow;
        gl_FragColor = vec4(vColor, glow * vTwinkle * 0.88);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, uniforms };
}

/**
 * Generates a true sculpted, curved, tapered 3D anime hair lock geometry
 * (diamond-lenticular cross-section swept along a CatmullRomCurve3 from root to sharp tip).
 * Produces authentic stylized open-world RPG hair locks rather than cones or capsules.
 */
export function createHairStrandGeometry(
  curvePoints: THREE.Vector3[],
  widthStart: number,
  widthEnd: number,
  thickness: number,
  segments = 10,
  normalHint?: THREE.Vector3,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(curvePoints);
  const hint = (normalHint ?? new THREE.Vector3(0, 0, 1)).clone().normalize();

  // 4-sided lenticular/ridged cross-section (flat smooth front ridge, crisp edges, tapered back)
  const ringCount = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const outward = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const vert = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPoint(t, pos);
    curve.getTangent(t, tangent).normalize();

    // Robust orthogonal basis facing outward from head center
    side.crossVectors(tangent, hint);
    if (side.lengthSq() < 0.0001) {
      side.crossVectors(tangent, new THREE.Vector3(1, 0, 0));
    }
    side.normalize();
    outward.crossVectors(side, tangent).normalize();

    // Natural plump bell profile near upper-mid lock tapering gracefully to a sharp tip
    const swell = Math.sin(t * Math.PI * 0.72) * 0.28 + (1 - t);
    const w = THREE.MathUtils.lerp(widthStart, widthEnd, Math.pow(t, 1.35)) * (t > 0.04 ? Math.min(1.18, 0.72 + swell * 0.42) : 0.85);
    const th = thickness * (1 - Math.pow(t, 1.5) * 0.94);

    for (let j = 0; j < ringCount; j++) {
      const ang = (j / ringCount) * Math.PI * 2;
      // Subtle ridged diamond cross-section catches anime specular hair highlights cleanly
      const cx = Math.cos(ang) * w * 0.5;
      const cz = Math.sin(ang) * th * 0.5 * (Math.sin(ang) > 0 ? 1.15 : 0.65);
      vert.copy(pos).addScaledVector(side, cx).addScaledVector(outward, cz);
      positions.push(vert.x, vert.y, vert.z);
      uvs.push(j / ringCount, t);
    }
  }

  for (let i = 0; i < segments; i++) {
    const rowA = i * ringCount;
    const rowB = (i + 1) * ringCount;
    for (let j = 0; j < ringCount; j++) {
      const next = (j + 1) % ringCount;
      const a = rowA + j;
      const b = rowA + next;
      const c = rowB + j;
      const d = rowB + next;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // Close sharp tip cap
  const tipIndex = positions.length / 3;
  const tipPt = curve.getPoint(1);
  positions.push(tipPt.x, tipPt.y, tipPt.z);
  uvs.push(0.5, 1);
  const lastRow = segments * ringCount;
  for (let j = 0; j < ringCount; j++) {
    const next = (j + 1) % ringCount;
    indices.push(lastRow + j, tipIndex, lastRow + next);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Helper to normalize a BufferGeometry for safe merging (non-indexed, matching position/normal/uv).
 */
function normalizeForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    const count = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  // Keep only position, normal, uv so attributes match identically
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  return g;
}

/**
 * Real sculpted multi-branch tree trunk: flared root base splitting into 3 curved limbs.
 * Uses merged TubeGeometry + LatheGeometry so every tree renders in a single InstancedMesh draw call!
 */
export function createSculptedTreeBranchingTrunkGeometry(height = 3.2): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Root-flared curved lower trunk
  const rootPts = [
    new THREE.Vector2(0.54, 0.0),
    new THREE.Vector2(0.36, height * 0.14),
    new THREE.Vector2(0.28, height * 0.36),
    new THREE.Vector2(0.24, height * 0.62),
    new THREE.Vector2(0.2, height * 0.78),
  ];
  parts.push(normalizeForMerge(new THREE.LatheGeometry(rootPts, 10)));

  // 3 asymmetrical sweeping forked branches supporting leaf canopies
  const branches: [number, number, number, number][] = [
    [0.0, height * 0.62, 0.95, height * 1.12],
    [2.1, height * 0.56, 1.15, height * 1.05],
    [4.25, height * 0.6, 0.98, height * 1.02],
  ];
  for (const [ang, startY, reach, endY] of branches) {
    const dx = Math.cos(ang);
    const dz = Math.sin(ang);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dx * 0.08, startY, dz * 0.08),
      new THREE.Vector3(dx * reach * 0.55, (startY + endY) * 0.52, dz * reach * 0.55),
      new THREE.Vector3(dx * reach, endY, dz * reach),
    ]);
    parts.push(normalizeForMerge(new THREE.TubeGeometry(curve, 6, 0.115, 6, false)));
  }

  // 3 flared surface root buttresses grounding the tree naturally
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.55;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dx * 0.18, 0.55, dz * 0.18),
      new THREE.Vector3(dx * 0.44, 0.2, dz * 0.44),
      new THREE.Vector3(dx * 0.72, -0.02, dz * 0.72),
    ]);
    parts.push(normalizeForMerge(new THREE.TubeGeometry(rootCurve, 4, 0.11, 5, false)));
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/**
 * Real scalloped broad leaf-cluster canopy (composite organic overlapping leaf tufts merged into 1 geometry).
 * Much richer painterly anime tree silhouette than smooth spheres or cones!
 */
export function createSculptedLeafClusterGeometry(seed = 1): THREE.BufferGeometry {
  const puffs: THREE.BufferGeometry[] = [];
  const offsets: [number, number, number, number][] = [
    [0, 0.15, 0, 1.32],
    [0.92, -0.05, 0.42, 0.96],
    [-0.86, 0.02, 0.48, 0.92],
    [0.12, -0.08, -0.94, 0.98],
    [-0.45, 0.52, -0.25, 0.85],
    [0.52, 0.48, 0.12, 0.8],
  ];
  offsets.forEach(([ox, oy, oz, r], idx) => {
    const g = createSoftFoliagePuffGeometry(r, seed + idx * 3.1, 8, 6);
    g.scale(1.12, 0.76, 1.12);
    g.translate(ox, oy, oz);
    puffs.push(normalizeForMerge(g));
    g.dispose();
  });
  const merged = mergeGeometries(puffs, false);
  puffs.forEach((p) => p.dispose());
  merged.computeVertexNormals();
  return merged;
}

/**
 * Arching tapered botanical fern/palm frond blade geometry for real potted plants & planters.
 */
export function createFernFrondGeometry(length = 0.92): THREE.BufferGeometry {
  const curvePts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, length * 0.45, length * 0.18),
    new THREE.Vector3(0, length * 0.72, length * 0.56),
    new THREE.Vector3(0, length * 0.56, length * 0.95),
  ];
  return createHairStrandGeometry(curvePts, 0.22, 0.02, 0.035, 6, new THREE.Vector3(0, 1, 0));
}

/**
 * Merges static child meshes inside a Group that share the same material into single batched Mesh objects.
 * Dramatically reduces WebGL draw calls (often 5x–15x fewer!) while keeping exact world positions & materials.
 */
export function mergeStaticGroupByMaterial(source: THREE.Group): THREE.Group {
  source.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(source.matrixWorld).invert();
  const buckets = new Map<
    THREE.Material,
    { geos: THREE.BufferGeometry[]; castShadow: boolean; receiveShadow: boolean }
  >();
  const keepNodes: THREE.Object3D[] = [];

  source.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    // Skip instanced meshes, sprites, points, and multi-material meshes
    if ((mesh as THREE.InstancedMesh).isInstancedMesh || Array.isArray(mesh.material)) {
      keepNodes.push(mesh);
      return;
    }
    const mat = mesh.material as THREE.Material;
    const geo = normalizeForMerge(mesh.geometry);
    const relMatrix = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
    geo.applyMatrix4(relMatrix);

    let bucket = buckets.get(mat);
    if (!bucket) {
      bucket = { geos: [], castShadow: false, receiveShadow: false };
      buckets.set(mat, bucket);
    }
    bucket.geos.push(geo);
    if (mesh.castShadow) bucket.castShadow = true;
    if (mesh.receiveShadow) bucket.receiveShadow = true;
  });

  const mergedGroup = new THREE.Group();
  mergedGroup.name = source.name;
  mergedGroup.position.copy(source.position);
  mergedGroup.rotation.copy(source.rotation);
  mergedGroup.scale.copy(source.scale);

  for (const [mat, bucket] of buckets.entries()) {
    if (bucket.geos.length === 0) continue;
    const combined = mergeGeometries(bucket.geos, false);
    bucket.geos.forEach((g) => g.dispose());
    if (!combined) continue;
    const m = new THREE.Mesh(combined, mat);
    m.castShadow = bucket.castShadow;
    m.receiveShadow = bucket.receiveShadow;
    mergedGroup.add(m);
  }
  return mergedGroup;
}

/**
 * Drifting stylized anime blossom petals & warm golden dust motes animated 100% on the GPU
 * (soft petal silhouette SDF + gentle swirling breeze trajectory).
 */
export function createSakuraAndDustParticles(count = 160): {
  points: THREE.Points;
  uniforms: { uTime: { value: number } };
} {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const meta = new Float32Array(count * 3); // x: phase, y: speed, z: petalSize

  let seed = 5521;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const cPetal = new THREE.Color('#FFB8D2');
  const cWarmPetal = new THREE.Color('#FFD9EA');
  const cGoldMote = new THREE.Color('#FFE08A');
  const cAquaMote = new THREE.Color('#9BF4FF');
  const col = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 4 + Math.sqrt(rand()) * 82;
    positions[i * 3] = Math.cos(angle) * dist;
    positions[i * 3 + 1] = 2.0 + rand() * 14.0;
    positions[i * 3 + 2] = Math.sin(angle) * dist;

    if (i % 3 === 0) col.copy(cGoldMote);
    else if (i % 5 === 0) col.copy(cAquaMote);
    else if (i % 2 === 0) col.copy(cPetal);
    else col.copy(cWarmPetal);

    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;

    meta[i * 3] = rand() * Math.PI * 2;
    meta[i * 3 + 1] = 0.55 + rand() * 0.7;
    meta[i * 3 + 2] = i % 3 === 0 ? 180.0 : 280.0;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3));

  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec3 aMeta;
      varying vec3 vColor;
      varying float vPhase;
      varying float vFade;
      void main() {
        vColor = color;
        vPhase = aMeta.x;
        vec3 p = position;
        // Loop vertical fall gracefully between y=1.5 and y=16.5
        float fallRange = 15.0;
        float h = mod(p.y - uTime * aMeta.y - 1.5, fallRange);
        p.y = 1.5 + h;
        p.x += sin(uTime * 0.65 + aMeta.x + p.y * 0.35) * 1.45 + uTime * 0.28;
        p.x = mod(p.x + 90.0, 180.0) - 90.0;
        p.z += cos(uTime * 0.52 + aMeta.x * 1.4 + p.y * 0.25) * 1.1;
        vFade = smoothstep(0.0, 2.2, h) * (1.0 - smoothstep(12.2, fallRange, h));
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aMeta.z / max(1.0, -mvPosition.z), 2.5, 22.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vPhase;
      varying float vFade;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float a = vPhase * 1.7;
        float ca = cos(a), sa = sin(a);
        vec2 ruv = vec2(ca * uv.x - sa * uv.y, sa * uv.x + ca * uv.y);
        // Elongated soft blossom petal shape
        ruv.x *= 1.55;
        float d = length(ruv);
        if (d > 0.48) discard;
        float soft = smoothstep(0.48, 0.08, d);
        gl_FragColor = vec4(vColor, soft * vFade * 0.86);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, uniforms };
}


