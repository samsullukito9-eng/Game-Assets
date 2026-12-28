// Safe, flexible external asset loader for Vanguard Map:
// - Handles runtime .vrm character replacement (@pixiv/three-vrm) with anatomical arm-down & walk/sit/jump rigging
// - Handles runtime .glb / .gltf prop imports with normalized grounding, shadow-casting & anime rim shading
// - Never fails on missing relative external textures (e.g. Textures/colormap.png) thanks to LoadingManager URL fallback
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRM, VRMHumanBoneName, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { applyAnimeShaderToObject } from './animeShader';

let cachedFallbackPaletteDataUrl: string | null = null;

/**
 * Generates an in-memory 256x256 anime palette swatch PNG DataURL once so any external `.glb`
 * referencing missing relative textures (like standalone Kenney `Textures/colormap.png`)
 * loads cleanly with zero network errors or broken meshes.
 */
export function getFallbackPaletteDataUrl(): string {
  if (cachedFallbackPaletteDataUrl) return cachedFallbackPaletteDataUrl;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#CBD5E1');
    grad.addColorStop(0.5, '#94A3B8');
    grad.addColorStop(1, '#64748B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  cachedFallbackPaletteDataUrl = c.toDataURL('image/png');
  return cachedFallbackPaletteDataUrl;
}

/**
 * Creates a Three.js LoadingManager that gracefully redirects unresolvable relative external
 * texture URIs (e.g. `Textures/...` on runtime drag-and-drop `.glb` uploads) to a clean DataURL fallback.
 */
export function createSafeAssetLoadingManager(
  allowMissingRelativeFallback = true,
): THREE.LoadingManager {
  const manager = new THREE.LoadingManager();
  if (allowMissingRelativeFallback) {
    manager.setURLModifier((url) => {
      // Allow blob:, data:, http(s):, and bundled /models/ paths directly
      if (
        url.startsWith('blob:') ||
        url.startsWith('data:') ||
        url.startsWith('http://') ||
        url.startsWith('https://') ||
        url.startsWith('/models/')
      ) {
        return url;
      }
      // Relative texture paths inside standalone uploaded .glb/.gltf files have no sibling directory
      if (/\.(png|jpe?g|webp|ktx2|tga|bmp)(\?.*)?$/i.test(url)) {
        return getFallbackPaletteDataUrl();
      }
      return url;
    });
  }
  return manager;
}

export function createSafeGLTFLoader(options?: {
  withVrm?: boolean;
  allowMissingRelativeFallback?: boolean;
}): GLTFLoader {
  const manager = createSafeAssetLoadingManager(options?.allowMissingRelativeFallback ?? true);
  const loader = new GLTFLoader(manager);
  if (options?.withVrm) {
    loader.register((parser) => new VRMLoaderPlugin(parser));
  }
  return loader;
}

export interface RuntimeVrmAvatarHandle {
  name: string;
  vrm: VRM;
  root: THREE.Group;
  update: (
    dt: number,
    t: number,
    state: {
      speed: number;
      grounded: boolean;
      sitting: boolean;
      riding: boolean;
      bobPhase: number;
    },
  ) => void;
  dispose: () => void;
}

/**
 * Parses a user-uploaded `.vrm` ArrayBuffer into a normalized, grounded, shadow-casting 3D character
 * with natural arm-down rest pose and smooth walk/sit/ride/jump animation.
 */
export async function loadRuntimeVrmCharacter(
  buffer: ArrayBuffer,
  fileName: string,
): Promise<RuntimeVrmAvatarHandle> {
  const loader = createSafeGLTFLoader({ withVrm: true, allowMissingRelativeFallback: true });
  const gltf = await loader.parseAsync(buffer.slice(0), '');
  const vrm = gltf.userData.vrm as VRM | undefined;
  if (!vrm) {
    throw new Error('This file does not contain valid VRM humanoid character data.');
  }

  VRMUtils.removeUnnecessaryVertices(vrm.scene);
  VRMUtils.rotateVRM0(vrm);

  const root = new THREE.Group();
  root.name = `runtime_vrm_${fileName}`;

  const model = vrm.scene;
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const targetHeight = 1.72;
  const h = size.y > 0.1 ? size.y : 1.7;
  const scale = targetHeight / h;
  model.scale.multiplyScalar(scale);
  model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  model.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
    }
  });

  root.add(model);

  // Immediately lower arms from T-pose into relaxed natural rest stance
  const setNaturalArmRest = (boneName: VRMHumanBoneName, zSign: number) => {
    const node = vrm.humanoid?.getNormalizedBoneNode(boneName);
    if (node) {
      node.rotation.z = zSign * 1.22;
    }
  };
  setNaturalArmRest(VRMHumanBoneName.LeftUpperArm, -1);
  setNaturalArmRest(VRMHumanBoneName.RightUpperArm, 1);
  vrm.humanoid?.update();

  return {
    name: fileName,
    vrm,
    root,
    update(dt, t, state) {
      const hum = vrm.humanoid;
      if (hum) {
        const lUpperArm = hum.getNormalizedBoneNode(VRMHumanBoneName.LeftUpperArm);
        const rUpperArm = hum.getNormalizedBoneNode(VRMHumanBoneName.RightUpperArm);
        const lLowerArm = hum.getNormalizedBoneNode(VRMHumanBoneName.LeftLowerArm);
        const rLowerArm = hum.getNormalizedBoneNode(VRMHumanBoneName.RightLowerArm);
        const lUpperLeg = hum.getNormalizedBoneNode(VRMHumanBoneName.LeftUpperLeg);
        const rUpperLeg = hum.getNormalizedBoneNode(VRMHumanBoneName.RightUpperLeg);
        const lLowerLeg = hum.getNormalizedBoneNode(VRMHumanBoneName.LeftLowerLeg);
        const rLowerLeg = hum.getNormalizedBoneNode(VRMHumanBoneName.RightLowerLeg);
        const spine = hum.getNormalizedBoneNode(VRMHumanBoneName.Spine);

        const swing =
          state.sitting || state.riding
            ? 0
            : !state.grounded
              ? 0.4
              : state.speed > 0.35
                ? Math.sin(state.bobPhase) * (state.speed > 10 ? 0.62 : 0.45)
                : 0;

        if (lUpperArm) {
          lUpperArm.rotation.z = THREE.MathUtils.damp(lUpperArm.rotation.z, -1.22, 12, dt);
          const targetX = state.riding ? -0.92 : state.sitting ? -0.35 : -swing * 0.85;
          lUpperArm.rotation.x = THREE.MathUtils.damp(lUpperArm.rotation.x, targetX, 12, dt);
        }
        if (rUpperArm) {
          rUpperArm.rotation.z = THREE.MathUtils.damp(rUpperArm.rotation.z, 1.22, 12, dt);
          const targetX = state.riding ? -0.92 : state.sitting ? -0.35 : swing * 0.85;
          rUpperArm.rotation.x = THREE.MathUtils.damp(rUpperArm.rotation.x, targetX, 12, dt);
        }
        if (lLowerArm) {
          lLowerArm.rotation.y = THREE.MathUtils.damp(
            lLowerArm.rotation.y,
            state.riding ? -0.45 : -0.18,
            12,
            dt,
          );
        }
        if (rLowerArm) {
          rLowerArm.rotation.y = THREE.MathUtils.damp(
            rLowerArm.rotation.y,
            state.riding ? 0.45 : 0.18,
            12,
            dt,
          );
        }

        if (lUpperLeg) {
          const legTarget = state.sitting || state.riding ? -1.32 : swing;
          lUpperLeg.rotation.x = THREE.MathUtils.damp(lUpperLeg.rotation.x, legTarget, 12, dt);
        }
        if (rUpperLeg) {
          const legTarget = state.sitting || state.riding ? -1.32 : -swing;
          rUpperLeg.rotation.x = THREE.MathUtils.damp(rUpperLeg.rotation.x, legTarget, 12, dt);
        }
        if (lLowerLeg) {
          const kneeTarget =
            state.sitting || state.riding
              ? 1.32
              : !state.grounded
                ? 0.45
                : Math.max(0, -swing * 0.8);
          lLowerLeg.rotation.x = THREE.MathUtils.damp(lLowerLeg.rotation.x, kneeTarget, 12, dt);
        }
        if (rLowerLeg) {
          const kneeTarget =
            state.sitting || state.riding
              ? 1.32
              : !state.grounded
                ? 0.25
                : Math.max(0, swing * 0.8);
          rLowerLeg.rotation.x = THREE.MathUtils.damp(rLowerLeg.rotation.x, kneeTarget, 12, dt);
        }
        if (spine) {
          const idleBreath = Math.sin(t * 2.1) * 0.018;
          spine.rotation.x = THREE.MathUtils.damp(
            spine.rotation.x,
            (state.riding ? -0.18 : 0) + idleBreath,
            10,
            dt,
          );
        }
      }

      vrm.update(dt);
    },
    dispose() {
      VRMUtils.deepDispose(vrm.scene);
    },
  };
}

export interface LoadedGlbPropResult {
  group: THREE.Group;
  footprintRadius: number;
  height: number;
}

/**
 * Parses any user-provided `.glb` or `.gltf` environment prop buffer, normalizes scale & grounding,
 * enables shadow casting/receiving, and applies subtle stylized anime Fresnel rim shading.
 */
export async function loadRuntimeGlbProp(
  buffer: ArrayBuffer,
  fileName: string,
  targetHeight = 2.0,
): Promise<LoadedGlbPropResult> {
  const loader = createSafeGLTFLoader({ withVrm: false, allowMissingRelativeFallback: true });
  const gltf = await loader.parseAsync(buffer.slice(0), '');

  const group = new THREE.Group();
  group.name = `runtime_prop_${fileName}`;
  const raw = gltf.scene;
  raw.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(raw);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const h = size.y > 0.02 ? size.y : Math.max(size.x, size.z, 1);
  const scale = targetHeight / h;
  raw.scale.multiplyScalar(scale);
  raw.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  raw.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  applyAnimeShaderToObject(raw, {
    rimColor: 0x8ae8ff,
    rimStrength: 0.28,
    toonStrength: 0.56,
  });

  group.add(raw);

  const scaledHalfX = (size.x * scale) / 2;
  const scaledHalfZ = (size.z * scale) / 2;
  const footprintRadius = THREE.MathUtils.clamp(
    Math.max(scaledHalfX, scaledHalfZ) * 0.82,
    0.35,
    4.5,
  );

  return { group, footprintRadius, height: targetHeight };
}
