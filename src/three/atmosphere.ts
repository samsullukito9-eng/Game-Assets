// Blue-hour dusk atmosphere module: procedural GLSL sky dome (drifting FBM clouds,
// western amber afterglow, high-altitude twinkling stars), runtime dusk PMREM environment,
// GPU Fresnel water shaders (ocean bay & Nexus fountain pool), mist sprites, and glowing rune decals.
import * as THREE from 'three';
import { WATER_LEVEL } from './terrain';

export const DUSK_SUN_DIR = new THREE.Vector3(-0.78, 0.145, -0.6).normalize();
export const DUSK_FOG_COLOR = new THREE.Color('#233856');
export const DUSK_FOG_DENSITY = 0.00245;

export interface SkyDomeHandle {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  uniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
  };
}

/**
 * Procedural blue-hour dusk sky dome with deep indigo zenith, cobalt-cyan horizon,
 * warm amber western dusk afterglow, dual-layer drifting FBM clouds, and twinkling stars.
 */
export function createBlueHourSkyDome(): SkyDomeHandle {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: DUSK_SUN_DIR.clone() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 5; i++) {
          v += a * noise(p);
          p = rot * p * 2.04 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.15, 1.0);
        float up = max(dir.y, 0.0);

        // Blue-hour twilight sky gradient
        vec3 zenithCol  = vec3(0.042, 0.088, 0.195);
        vec3 midCol     = vec3(0.115, 0.225, 0.395);
        vec3 horizonCol = vec3(0.245, 0.405, 0.565);

        vec3 sky = mix(horizonCol, midCol, smoothstep(0.0, 0.36, up));
        sky = mix(sky, zenithCol, smoothstep(0.24, 0.92, up));

        // Subtle warm western dusk afterglow behind the mountain horizon
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float horizonBand = exp(-abs(h - 0.03) * 8.5);
        vec3 amberGlow = vec3(0.95, 0.52, 0.28);
        vec3 roseGlow  = vec3(0.62, 0.34, 0.48);

        sky += amberGlow * pow(sunDot, 5.0) * (0.42 + 0.55 * horizonBand);
        sky += roseGlow  * pow(sunDot, 2.0) * horizonBand * 0.34;
        sky += vec3(1.0, 0.82, 0.58) * pow(sunDot, 48.0) * 0.48;

        // Subtle luminous blue-hour moon disc & soft atmospheric halo in the eastern sky
        vec3 moonDir = normalize(vec3(0.56, 0.34, 0.75));
        float moonDot = max(dot(dir, moonDir), 0.0);
        sky += vec3(0.55, 0.78, 1.0) * pow(moonDot, 16.0) * 0.24;
        sky += vec3(0.92, 0.96, 1.0) * smoothstep(0.9986, 0.9994, moonDot) * 0.92;

        // Subtle shimmering cyan aurora ribbon sweeping high across the twilight zenith
        if (dir.y > 0.14) {
          float wave = sin(dir.x * 4.5 + uTime * 0.16) * 0.08 + cos(dir.z * 3.8 - uTime * 0.12) * 0.06;
          float band = exp(-pow((dir.y - 0.38 - wave) * 6.5, 2.0));
          float shimmer = 0.55 + 0.45 * sin(dir.x * 11.0 - dir.z * 7.0 + uTime * 0.42);
          vec3 auroraCol = mix(vec3(0.18, 0.85, 0.96), vec3(0.36, 0.52, 0.96), smoothstep(0.25, 0.65, dir.y));
          sky += auroraCol * band * shimmer * 0.14;
        }

        // Crisp subtle twinkling stars overhead
        if (dir.y > 0.08) {
          vec2 starUv = floor(dir.xz / (dir.y + 0.28) * 145.0);
          float starSeed = hash21(starUv);
          if (starSeed > 0.9960) {
            float twinkle = 0.6 + 0.4 * sin(uTime * (1.8 + fract(starSeed * 91.0) * 3.0) + starSeed * 600.0);
            float starFade = smoothstep(0.08, 0.42, dir.y);
            sky += vec3(0.84, 0.92, 1.0) * twinkle * starFade * 0.68;
          }
        }

        // Layered drifting FBM twilight clouds lit softly from below
        if (dir.y > 0.015) {
          vec2 uv1 = dir.xz / (dir.y + 0.16) * 1.45 + vec2(uTime * 0.009, -uTime * 0.004);
          vec2 uv2 = dir.xz / (dir.y + 0.22) * 2.65 + vec2(uTime * 0.015, uTime * 0.006);

          float c1 = fbm(uv1);
          float c2 = fbm(uv2);
          float cloudDensity = smoothstep(0.46, 0.78, c1 * 0.72 + c2 * 0.36);
          float cloudFade = smoothstep(0.015, 0.18, dir.y) * (1.0 - smoothstep(0.75, 0.98, dir.y) * 0.25);

          vec3 cloudShadow = vec3(0.09, 0.15, 0.28);
          vec3 cloudLitCool = vec3(0.30, 0.44, 0.60);
          vec3 cloudLitWarm = vec3(0.92, 0.56, 0.36);

          float edgeLight = smoothstep(0.82, 0.44, c1) * (0.35 + 0.65 * pow(sunDot, 2.2));
          vec3 cloudColor = mix(cloudShadow, cloudLitCool, smoothstep(0.38, 0.76, c2));
          cloudColor = mix(cloudColor, cloudLitWarm, clamp(edgeLight * 0.75, 0.0, 0.8));

          sky = mix(sky, cloudColor, cloudDensity * cloudFade * 0.68);
        }

        // Lower hemisphere smoothly matches deep bay fog so reflections never show harsh seam
        if (dir.y < 0.0) {
          vec3 belowCol = vec3(0.11, 0.19, 0.30);
          sky = mix(horizonCol, belowCol, smoothstep(0.0, -0.25, dir.y));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const geo = new THREE.SphereGeometry(620, 48, 32);
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'blue_hour_sky_dome';
  mesh.frustumCulled = false;
  return { mesh, material, uniforms };
}

/**
 * Lightweight dusk environment scene fed into PMREMGenerator so glass curtain walls,
 * brass armillary chandeliers, and hover-vehicles reflect authentic twilight hues.
 */
export function createBlueHourEnvScene(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#192c49');

  // Zenith indigo panel
  const skyPanel = new THREE.Mesh(
    new THREE.SphereGeometry(28, 24, 16),
    new THREE.MeshBasicMaterial({
      color: 0x355c8e,
      side: THREE.BackSide,
    }),
  );
  envScene.add(skyPanel);

  // Horizon cyan-blue luminous band
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 24, 9, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x6ca7d4, side: THREE.BackSide }),
  );
  band.position.y = 1.5;
  envScene.add(band);

  // Warm western dusk sun reflection strip
  const warmStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 8),
    new THREE.MeshBasicMaterial({ color: 0xffb37a, side: THREE.DoubleSide }),
  );
  warmStrip.position.set(-18, 4, -14);
  warmStrip.lookAt(0, 0, 0);
  envScene.add(warmStrip);

  // Cool cyan magitech city bounce strip
  const cyanStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 6),
    new THREE.MeshBasicMaterial({ color: 0x4ae0ff, side: THREE.DoubleSide }),
  );
  cyanStrip.position.set(16, 2, 12);
  cyanStrip.lookAt(0, 0, 0);
  envScene.add(cyanStrip);

  // Ground slate bounce
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(26, 24),
    new THREE.MeshBasicMaterial({ color: 0x1a2433 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -4;
  envScene.add(ground);

  return envScene;
}

export interface OceanWaterHandle {
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uFogColor: { value: THREE.Color };
    uFogDensity: { value: number };
  };
}

/**
 * Custom GPU GLSL ocean bay surrounding the 2055 metropolis with dual-wave normals,
 * Fresnel twilight sky reflections, warm dusk specular glints, and coastal foam.
 */
export function createBlueHourOcean(): OceanWaterHandle {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: DUSK_SUN_DIR.clone() },
    uFogColor: { value: DUSK_FOG_COLOR.clone() },
    uFogDensity: { value: DUSK_FOG_DENSITY },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;

      float waveHeight(vec2 p, float t) {
        float w = 0.0;
        w += sin(p.x * 0.14 + p.y * 0.09 + t * 1.15) * 0.35;
        w += sin(p.x * -0.09 + p.y * 0.18 + t * 0.88) * 0.25;
        w += sin(p.x * 0.31 - p.y * 0.24 + t * 1.75) * 0.10;
        w += cos(p.x * -0.27 - p.y * 0.33 + t * 1.45) * 0.08;
        return w;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float distFromCenter = length(p);
        float camDist = length(cameraPosition - vWorldPos);

        // Analytic-style finite-difference normal from composite wave field
        float eps = 0.45;
        float hL = waveHeight(p - vec2(eps, 0.0), uTime);
        float hR = waveHeight(p + vec2(eps, 0.0), uTime);
        float hD = waveHeight(p - vec2(0.0, eps), uTime);
        float hU = waveHeight(p + vec2(0.0, eps), uTime);
        vec3 N = normalize(vec3((hL - hR) * 0.38, 1.0, (hD - hU) * 0.38));

        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Fresnel blend between deep harbor teal-navy and twilight sky reflection
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
        vec3 deepWater = vec3(0.032, 0.105, 0.175);
        vec3 shallowWater = vec3(0.07, 0.24, 0.34);
        vec3 waterBase = mix(shallowWater, deepWater, smoothstep(118.0, 185.0, distFromCenter));

        vec3 R = reflect(-V, N);
        float skyUp = clamp(R.y, 0.0, 1.0);
        vec3 skyRefl = mix(vec3(0.24, 0.39, 0.56), vec3(0.05, 0.11, 0.24), smoothstep(0.0, 0.55, skyUp));
        float sunRefl = pow(max(dot(R, L), 0.0), 14.0);
        skyRefl += vec3(0.96, 0.56, 0.30) * sunRefl * 0.85;

        // Crisp sun/dusk shimmer sparkle
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 180.0);
        vec3 specCol = vec3(1.0, 0.78, 0.52) * spec * 1.45;

        // Subtle cyan reflection near harbor pier edge
        float pierGlow = exp(-pow(p.x / 10.0, 2.0)) * smoothstep(108.0, 118.0, p.y) * smoothstep(155.0, 122.0, p.y);
        vec3 pierRefl = vec3(0.16, 0.65, 0.82) * pierGlow * 0.28;

        vec3 color = mix(waterBase, skyRefl, clamp(0.22 + fresnel * 0.72, 0.0, 0.92)) + specCol + pierRefl;

        // Subtle animated shoreline foam around the metropolis embankment
        float foamBand = smoothstep(138.0, 129.0, distFromCenter) * smoothstep(119.0, 126.5, distFromCenter);
        float foamWave = 0.55 + 0.45 * sin(distFromCenter * 1.4 - uTime * 2.1 + sin(p.x * 0.22 + p.y * 0.18) * 1.6);
        color = mix(color, vec3(0.68, 0.82, 0.92), foamBand * foamWave * 0.38);

        // Exponential dusk horizon fog matching scene.fog
        float fogFactor = 1.0 - exp(-pow(uFogDensity * camDist, 2.0));
        color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });

  const geo = new THREE.PlaneGeometry(980, 980, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.y = WATER_LEVEL;
  mesh.name = 'ocean_water';
  return { mesh, uniforms };
}

/**
 * Luminous swirling cyan ripple shader for the Nexus Central Plaza fountain basin.
 */
export function createFountainWaterShaderMaterial(): {
  material: THREE.ShaderMaterial;
  uniforms: { uTime: { value: number } };
} {
  const uniforms = { uTime: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec2 c = vUv - vec2(0.5);
        float r = length(c) * 2.0;

        float ring1 = sin(r * 22.0 - uTime * 3.2) * 0.5 + 0.5;
        float ring2 = sin(r * 34.0 + uTime * 2.4 + atan(c.y, c.x) * 4.0) * 0.5 + 0.5;
        float coreGlow = exp(-r * 2.2);

        vec3 deep = vec3(0.06, 0.30, 0.46);
        vec3 cyan = vec3(0.28, 0.88, 1.0);
        vec3 gold = vec3(1.0, 0.88, 0.62);

        vec3 col = mix(deep, cyan, clamp(coreGlow * 0.85 + ring1 * 0.24 + ring2 * 0.14, 0.0, 1.0));
        col += gold * pow(ring1, 8.0) * (1.0 - r) * 0.28;
        // Subtle bright rim highlight where water meets travertine basin wall
        col += vec3(0.45, 0.92, 1.0) * smoothstep(0.84, 0.97, r) * 0.42;

        gl_FragColor = vec4(col, 0.88);
      }
    `,
  });
  return { material, uniforms };
}

/**
 * Soft radial wispy sprite texture for fountain mist particles.
 */
export function createMistTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
    grad.addColorStop(0, 'rgba(205, 244, 255, 0.52)');
    grad.addColorStop(0.45, 'rgba(140, 215, 245, 0.22)');
    grad.addColorStop(1, 'rgba(100, 190, 235, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Intricate glowing cyan-and-gold magitech sidewalk rune circle + connecting circuit trace
 * matching the Downtime Cafe exterior patio aesthetic.
 */
export function createSidewalkRuneCircuitTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const c = size / 2;

    // Soft outer halo
    const glow = ctx.createRadialGradient(c, c, 40, c, c, 240);
    glow.addColorStop(0, 'rgba(80, 230, 255, 0.22)');
    glow.addColorStop(0.65, 'rgba(70, 210, 255, 0.08)');
    glow.addColorStop(1, 'rgba(70, 210, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(115, 238, 255, 0.92)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(c, c, 206, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(245, 212, 130, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c, c, 178, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(130, 242, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(c, c, 134, 0, Math.PI * 2);
    ctx.stroke();

    // Inner hexagonal star & radiating rune ticks
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rIn = i % 2 === 0 ? 64 : 134;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(145, 245, 255, 0.82)' : 'rgba(248, 220, 145, 0.72)';
      ctx.lineWidth = i % 2 === 0 ? 4 : 3;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * rIn, c + Math.sin(a) * rIn);
      ctx.lineTo(c + Math.cos(a) * 206, c + Math.sin(a) * 206);
      ctx.stroke();
    }

    // Small diamond nodes
    ctx.fillStyle = '#D8FBFF';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(c + Math.cos(a) * 178, c + Math.sin(a) * 178, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Ultra-fast soft radial light pool texture baked onto InstancedMesh ground planes
 * beneath streetlamps, banners, arches, and hover-vehicles (AAA dusk ambience at ~0 GPU cost).
 */
export function createLightPoolTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255,255,255,0.68)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.28)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

