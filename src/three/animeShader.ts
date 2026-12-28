// Stylized Anime RPG shader extensions (Genshin Impact / Silver Palace aesthetic):
// - Smooth multi-band Toon/Cel gradient diffuse ramp preserving crisp directional shadows & PBR maps
// - Soft view-space Fresnel rim lighting tinted by twilight-gold / aqua accents
// - Optional GPU vertex wind sway for instanced or individual foliage meshes
import * as THREE from 'three';

export const animeWindUniform = { value: 0 };
export const animeStyleUniform = { value: 1.0 }; // 1.0 = vibrant anime cel + rim, 0.5 = subtle dusk

export interface AnimeToonRimOptions {
  rimColor?: number;
  rimPower?: number;
  rimStrength?: number;
  toonStrength?: number;
  windAmp?: number;
}

const DEFAULT_RIM_COLOR = 0x7ce8ff;

/**
 * Applies stylized Toon/Cel light banding + soft Fresnel rim lighting to a MeshStandardMaterial
 * via `onBeforeCompile`, keeping shadows, vertex colors, bumpMaps, emissiveMaps & fog intact.
 * Uses a deterministic `customProgramCacheKey` so Three.js compiles each variant once.
 */
export function applyAnimeToonRim<T extends THREE.MeshStandardMaterial>(
  material: T,
  options: AnimeToonRimOptions = {},
): T {
  if (material.userData.__animeToonApplied) return material;
  material.userData.__animeToonApplied = true;

  const rimColor = new THREE.Color(options.rimColor ?? DEFAULT_RIM_COLOR);
  const rimPower = options.rimPower ?? 3.1;
  const rimStrength = options.rimStrength ?? 0.34;
  const toonStrength = options.toonStrength ?? 0.62;
  const windAmp = options.windAmp ?? 0;

  material.userData.__animeUniforms = {
    uRimColor: { value: rimColor },
    uRimPower: { value: rimPower },
    uRimStrength: { value: rimStrength },
    uToonStrength: { value: toonStrength },
    uAnimeScale: animeStyleUniform,
    uWindTime: animeWindUniform,
    uWindAmp: { value: windAmp },
  };

  material.customProgramCacheKey = () =>
    windAmp > 0 ? 'anime_toon_rim_wind_v1' : 'anime_toon_rim_v1';

  const prevCompile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    if (prevCompile) prevCompile.call(material, shader, renderer);

    const u = material.userData.__animeUniforms;
    shader.uniforms.uRimColor = u.uRimColor;
    shader.uniforms.uRimPower = u.uRimPower;
    shader.uniforms.uRimStrength = u.uRimStrength;
    shader.uniforms.uToonStrength = u.uToonStrength;
    shader.uniforms.uAnimeScale = u.uAnimeScale;
    shader.uniforms.uWindTime = u.uWindTime;
    shader.uniforms.uWindAmp = u.uWindAmp;

    if (windAmp > 0) {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uWindTime;
          uniform float uWindAmp;
          `,
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          #ifdef USE_INSTANCING
            vec4 _windOrig = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            float _windPhase = _windOrig.x * 0.23 + _windOrig.z * 0.19;
          #else
            vec4 _windOrig = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
            float _windPhase = _windOrig.x * 0.23 + _windOrig.z * 0.19;
          #endif
          float _swayH = clamp((position.y + 0.35) * 0.48, 0.0, 1.8);
          transformed.x += sin(uWindTime * 1.48 + _windPhase + position.y * 0.65) * uWindAmp * _swayH;
          transformed.z += cos(uWindTime * 1.15 + _windPhase * 1.27 + position.x * 0.55) * (uWindAmp * 0.68) * _swayH;
          `,
        );
    }

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform vec3 uRimColor;
        uniform float uRimPower;
        uniform float uRimStrength;
        uniform float uToonStrength;
        uniform float uAnimeScale;
        `,
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        // Stylized Anime Toon Cel-Ramp (soft painterly multi-step bands + cool shadow tint)
        float _dirLum = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114));
        float _bandLow = smoothstep(0.035, 0.11, _dirLum);
        float _bandMid = smoothstep(0.22, 0.36, _dirLum);
        float _bandHigh = smoothstep(0.55, 0.72, _dirLum);
        float _celMult = mix(0.26, 1.12, _bandLow * 0.42 + _bandMid * 0.38 + _bandHigh * 0.20);
        vec3 _celDirect = (_dirLum > 0.0002)
          ? (reflectedLight.directDiffuse / _dirLum) * (_celMult * max(_dirLum, 0.16))
          : reflectedLight.directDiffuse;

        // Subtle cool azure/violet bounce tint in shadowed crevasses
        vec3 _shadowTint = mix(vec3(0.84, 0.90, 1.08), vec3(1.0), _bandLow);
        float _blendToon = clamp(uToonStrength * uAnimeScale, 0.0, 1.0);
        vec3 _animeDiffuse = mix(reflectedLight.directDiffuse, _celDirect, _blendToon)
          + reflectedLight.indirectDiffuse * _shadowTint;

        // Soft Fresnel Rim Glow (strongest along grazing edges facing upward toward twilight sky)
        float _ndv = saturate(dot(normalize(geometryNormal), normalize(geometryViewDir)));
        float _fresnel = pow(1.0 - _ndv, uRimPower);
        float _upBias = saturate(geometryNormal.y * 0.45 + 0.68);
        vec3 _rimGlow = uRimColor * (_fresnel * uRimStrength * _upBias * uAnimeScale);

        outgoingLight = _animeDiffuse + totalSpecular + totalEmissiveRadiance + _rimGlow;
        #include <opaque_fragment>
        `,
      );
  };

  material.needsUpdate = true;
  return material;
}

/**
 * Traverses any loaded model or composite group and enhances standard meshes with
 * stylized anime Toon/Fresnel rim shading (skips MToon VRM shaders and transparent glass).
 */
export function applyAnimeShaderToObject(
  root: THREE.Object3D,
  options: AnimeToonRimOptions = {},
): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (
        mat instanceof THREE.MeshStandardMaterial &&
        !mat.transparent &&
        mat.opacity >= 0.99 &&
        !(mat as THREE.Material & { isMToonMaterial?: boolean }).isMToonMaterial
      ) {
        applyAnimeToonRim(mat, options);
      }
    }
  });
}
