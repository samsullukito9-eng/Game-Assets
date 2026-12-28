import { useEffect, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  DUSK_FOG_COLOR,
  DUSK_FOG_DENSITY,
  createBlueHourEnvScene,
  createBlueHourOcean,
  createBlueHourSkyDome,
} from '../three/atmosphere';
import {
  createIslandMesh,
  createMarkerVisual,
  createPlayerAvatarGroup,
  type MarkerVisual,
  type PlayerAvatarVisual,
} from '../three/assets';
import { createEnterableWatchtower, type WallBox } from '../three/buildings';
import {
  CAFE_CENTER_X,
  CAFE_CENTER_Z,
  CAFE_FLOOR_Y,
  createDowntimeCafeWithCasino,
} from '../three/cafeCasino';
import {
  createEnterableModernHouse,
  createHarborPromenadePier,
  createNexusCentralPlaza,
  createSciFiSkylineAndBridges,
} from '../three/nexusTown';
import { createTownDistrictProps } from '../three/worldProps';
import {
  createInteractiveWorldSystems,
  type InteractiveSpot,
} from '../three/interactiveWorld';
import { createGithubTownObjects } from '../three/githubObjects';
import { createPolyforkWorldObjects, fetchPolyforkGlbBinary } from '../three/polyforkObjects';
import { animeWindUniform } from '../three/animeShader';
import {
  loadRuntimeGlbProp,
  loadRuntimeVrmCharacter,
  type RuntimeVrmAvatarHandle,
} from '../three/customAssetLoader';
import { createDuskFireflies, createSakuraAndDustParticles } from '../three/stylizedAssets';
import type { RuntimeAssetApi, RuntimePropInfo } from './AssetsWorldModal';
import {
  playBoostPadSound,
  playDrinkSound,
  playJumpSound,
  playMountSound,
  playOrbCollectSound,
  playSitSound,
  playWishSound,
} from '../lib/mapSound';
import {
  CAMERA_PRESETS,
  createContactShadowTexture,
  detectLandmarkName,
  groundHeightAt,
  walkableHeightAt,
} from '../three/terrain';
import {
  decodeAppearance,
  encodeAppearance,
  type AvatarAppearance,
  type CameraPreset,
  type CasinoInteractable,
  type MapCoords,
  type MapItem,
  type MapItemColor,
  type PlayerPresence,
  type QualityPreset,
  type ViewMode,
} from '../types/map';

export interface JoystickState {
  x: number; // -1 (left) to 1 (right)
  y: number; // -1 (forward) to 1 (backward)
}

export interface ActiveGameState {
  isSitting: boolean;
  sittingLabel: string | null;
  isRiding: boolean;
  isLookingTelescope: boolean;
  boostSecondsLeft: number;
  orbsCollected: number;
  orbsTotal: number;
  speedMps: number;
}

interface InteractiveMap3DProps {
  items: MapItem[];
  claimedItemIds: Set<string>;
  selectedItemId: string | null;
  remotePlayers: PlayerPresence[];
  localProfile?: { displayName: string; color: MapItemColor; appearance?: AvatarAppearance };
  cameraPerspective?: 'first-person' | 'third-person';
  qualityPreset?: QualityPreset;
  muted?: boolean;
  viewMode: ViewMode;
  placementMode: boolean;
  controlsEnabled: boolean;
  joystickRef: MutableRefObject<JoystickState>;
  jumpTriggerRef?: MutableRefObject<number>;
  interactTriggerRef?: MutableRefObject<number>;
  sprintHoldRef?: MutableRefObject<boolean>;
  placeCoordsGetterRef?: MutableRefObject<(() => MapCoords) | null>;
  runtimeAssetApiRef?: MutableRefObject<RuntimeAssetApi | null>;
  cameraGoal: { position: [number, number, number]; target: [number, number, number]; nonce: number } | null;
  teleportGoal: { x: number; z: number; yaw?: number; nonce: number } | null;
  onSelectItem: (item: MapItem) => void;
  onPickCoords: (coords: MapCoords) => void;
  onLocalMove: (pose: { x: number; y: number; z: number; yaw: number }) => void;
  onNearbyItemChange: (item: MapItem | null) => void;
  onNearbyCasinoChange?: (target: CasinoInteractable | null) => void;
  onNearbySpotChange?: (spot: InteractiveSpot | null) => void;
  onGameStateChange?: (state: ActiveGameState) => void;
  onGameEvent?: (message: string, tone?: 'discovery' | 'info') => void;
  onKeyboardInput: () => void;
}

const EYE_HEIGHT = 1.75;
const WALK_SPEED = 8.6;
const SPRINT_SPEED = 14.2;
const SPEEDER_CRUISE = 22.0;
const SPEEDER_BOOST = 31.0;
const PLAYER_RADIUS = 0.45;
const MOVE_ACCEL = 14.5;
const MOVE_DECEL = 12.5;
const GRAVITY = 26.0;
const JUMP_VELOCITY = 10.6;
const DOUBLE_JUMP_VELOCITY = 8.8;
const ORBS_STORAGE_KEY = 'vanguard_aether_orbs_v1';

function loadCollectedOrbs(): Set<string> {
  try {
    const raw = localStorage.getItem(ORBS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return new Set(parsed.map(String));
  } catch {
    // Ignore storage errors
  }
  return new Set();
}

function saveCollectedOrbs(ids: Set<string>) {
  try {
    localStorage.setItem(ORBS_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage errors
  }
}

function collidesWithWall(x: number, z: number, y: number, walls: WallBox[]): boolean {
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    // Allow jumping cleanly onto and walking across vehicles, benches & planters!
    if (w.topY !== undefined && y >= w.topY - 0.18) continue;
    if (
      x + PLAYER_RADIUS > w.minX &&
      x - PLAYER_RADIUS < w.maxX &&
      z + PLAYER_RADIUS > w.minZ &&
      z - PLAYER_RADIUS < w.maxZ
    ) {
      return true;
    }
  }
  return false;
}

function pushOutOfWalls(pose: { x: number; z: number; y: number }, walls: WallBox[]) {
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (w.topY !== undefined && pose.y >= w.topY - 0.22) continue;
      if (
        pose.x + PLAYER_RADIUS > w.minX &&
        pose.x - PLAYER_RADIUS < w.maxX &&
        pose.z + PLAYER_RADIUS > w.minZ &&
        pose.z - PLAYER_RADIUS < w.maxZ
      ) {
        const pushLeft = pose.x + PLAYER_RADIUS - w.minX;
        const pushRight = w.maxX - (pose.x - PLAYER_RADIUS);
        const pushBack = pose.z + PLAYER_RADIUS - w.minZ;
        const pushFront = w.maxZ - (pose.z - PLAYER_RADIUS);
        const minPush = Math.min(pushLeft, pushRight, pushBack, pushFront);
        if (minPush === pushLeft) pose.x = w.minX - PLAYER_RADIUS - 0.005;
        else if (minPush === pushRight) pose.x = w.maxX + PLAYER_RADIUS + 0.005;
        else if (minPush === pushBack) pose.z = w.minZ - PLAYER_RADIUS - 0.005;
        else pose.z = w.maxZ + PLAYER_RADIUS + 0.005;
      }
    }
  }
}

function supportHeightAt(x: number, z: number, y: number, walls: WallBox[]): number {
  let top = walkableHeightAt(x, z);
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (w.topY === undefined) continue;
    if (
      x + PLAYER_RADIUS * 0.72 > w.minX &&
      x - PLAYER_RADIUS * 0.72 < w.maxX &&
      z + PLAYER_RADIUS * 0.72 > w.minZ &&
      z - PLAYER_RADIUS * 0.72 < w.maxZ &&
      y >= w.topY - 0.34
    ) {
      if (w.topY > top) top = w.topY;
    }
  }
  return top;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function indoorCeilingAt(x: number, z: number): number | null {
  if (Math.abs(x - CAFE_CENTER_X) <= 9.0 && Math.abs(z - CAFE_CENTER_Z) <= 8.0) {
    return CAFE_FLOOR_Y + 4.3;
  }
  if (Math.abs(x - 30) <= 3.7 && Math.abs(z - -56) <= 3.7) {
    return 1.32 + 5.75;
  }
  if (
    (Math.abs(x - -54) <= 4.1 && Math.abs(z - 14) <= 3.6) ||
    (Math.abs(x - -54) <= 4.1 && Math.abs(z - -22) <= 3.6) ||
    (Math.abs(x - -82) <= 4.1 && Math.abs(z - 16) <= 3.6)
  ) {
    return 1.3 + 3.6;
  }
  return null;
}

function clampThirdPersonCamera(
  headX: number,
  headY: number,
  headZ: number,
  camX: number,
  camY: number,
  camZ: number,
  walls: WallBox[],
): { x: number; y: number; z: number } {
  const dx = camX - headX;
  const dz = camZ - headZ;
  let bestT = 1.0;
  const pad = 0.28;

  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (w.topY !== undefined) continue;
    const minX = w.minX - pad;
    const maxX = w.maxX + pad;
    const minZ = w.minZ - pad;
    const maxZ = w.maxZ + pad;

    if (headX >= minX && headX <= maxX && headZ >= minZ && headZ <= maxZ) continue;

    let tMin = 0;
    let tMax = bestT;

    if (Math.abs(dx) < 1e-6) {
      if (headX < minX || headX > maxX) continue;
    } else {
      const invX = 1 / dx;
      let t1 = (minX - headX) * invX;
      let t2 = (maxX - headX) * invX;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) continue;
    }

    if (Math.abs(dz) < 1e-6) {
      if (headZ < minZ || headZ > maxZ) continue;
    } else {
      const invZ = 1 / dz;
      let t1 = (minZ - headZ) * invZ;
      let t2 = (maxZ - headZ) * invZ;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) continue;
    }

    if (tMin > 0 && tMin < bestT) {
      bestT = tMin;
    }
  }

  const clampedT = bestT < 1 ? Math.max(0.16, bestT - 0.04) : 1;
  const outX = headX + dx * clampedT;
  const outZ = headZ + dz * clampedT;
  let outY = headY + (camY - headY) * clampedT;
  const ceiling = indoorCeilingAt(headX, headZ);
  if (ceiling !== null) {
    outY = Math.min(outY, ceiling);
  }
  const camGround = walkableHeightAt(outX, outZ);
  outY = Math.max(camGround + 0.55, outY);
  return { x: outX, y: outY, z: outZ };
}

export function InteractiveMap3D({
  items,
  claimedItemIds,
  selectedItemId,
  remotePlayers,
  localProfile,
  cameraPerspective = 'first-person',
  qualityPreset = 'balanced',
  muted = false,
  viewMode,
  placementMode,
  controlsEnabled,
  joystickRef,
  jumpTriggerRef,
  interactTriggerRef,
  sprintHoldRef,
  placeCoordsGetterRef,
  runtimeAssetApiRef,
  cameraGoal,
  teleportGoal,
  onSelectItem,
  onPickCoords,
  onLocalMove,
  onNearbyItemChange,
  onNearbyCasinoChange,
  onNearbySpotChange,
  onGameStateChange,
  onGameEvent,
  onKeyboardInput,
}: InteractiveMap3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const itemsRef = useRef(items);
  const claimedRef = useRef(claimedItemIds);
  const selectedRef = useRef(selectedItemId);
  const remoteRef = useRef(remotePlayers);
  const localProfileRef = useRef(localProfile);
  const perspectiveRef = useRef(cameraPerspective);
  const qualityRef = useRef<QualityPreset>(qualityPreset);
  const mutedRef = useRef(muted);
  const viewModeRef = useRef(viewMode);
  const placementRef = useRef(placementMode);
  const controlsEnabledRef = useRef(controlsEnabled);

  const onSelectItemRef = useRef(onSelectItem);
  const onPickCoordsRef = useRef(onPickCoords);
  const onLocalMoveRef = useRef(onLocalMove);
  const onNearbyRef = useRef(onNearbyItemChange);
  const onNearbyCasinoRef = useRef(onNearbyCasinoChange);
  const onNearbySpotRef = useRef(onNearbySpotChange);
  const onGameStateRef = useRef(onGameStateChange);
  const onGameEventRef = useRef(onGameEvent);
  const onKeyboardRef = useRef(onKeyboardInput);

  const syncMarkersFnRef = useRef<(() => void) | null>(null);
  const syncAvatarsFnRef = useRef<(() => void) | null>(null);
  const syncLocalAvatarFnRef = useRef<(() => void) | null>(null);
  const applyQualityFnRef = useRef<(() => void) | null>(null);
  const pushOutFnRef = useRef<((pose: { x: number; z: number; y: number }) => void) | null>(null);

  // Player pose starting at Nexus Central Plaza facing North toward the fountain & Citadel Spire
  const playerPoseRef = useRef({
    x: 0,
    z: 16.5,
    y: 1.28,
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: true,
    doubleJumpReady: true,
    coyoteTimer: 0,
    jumpBuffer: 0,
    lastJumpTrigger: jumpTriggerRef?.current ?? 0,
    lastInteractTrigger: interactTriggerRef?.current ?? 0,
    yaw: 0,
    pitch: -0.02,
    bobPhase: 0,
    bobAmp: 0,
    boostTimer: 0,
    sittingSpot: null as InteractiveSpot | null,
    isRiding: false,
    isTelescope: false,
    comboCount: 0,
    comboTimer: 0,
  });

  const transitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS[0].position),
    target: new THREE.Vector3(...CAMERA_PRESETS[0].target),
  });

  // Sync volatile refs without triggering expensive marker rebuilds
  useEffect(() => {
    selectedRef.current = selectedItemId;
    placementRef.current = placementMode;
    controlsEnabledRef.current = controlsEnabled;
    mutedRef.current = muted;
    onSelectItemRef.current = onSelectItem;
    onPickCoordsRef.current = onPickCoords;
    onLocalMoveRef.current = onLocalMove;
    onNearbyRef.current = onNearbyItemChange;
    onNearbyCasinoRef.current = onNearbyCasinoChange;
    onNearbySpotRef.current = onNearbySpotChange;
    onGameStateRef.current = onGameStateChange;
    onGameEventRef.current = onGameEvent;
    onKeyboardRef.current = onKeyboardInput;
  }, [
    selectedItemId,
    placementMode,
    controlsEnabled,
    muted,
    onSelectItem,
    onPickCoords,
    onLocalMove,
    onNearbyItemChange,
    onNearbyCasinoChange,
    onNearbySpotChange,
    onGameStateChange,
    onGameEvent,
    onKeyboardInput,
  ]);

  // Only diff markers when items or claimed status actually change (prevents falling loop!)
  useEffect(() => {
    itemsRef.current = items;
    claimedRef.current = claimedItemIds;
    syncMarkersFnRef.current?.();
  }, [items, claimedItemIds]);

  useEffect(() => {
    remoteRef.current = remotePlayers;
    syncAvatarsFnRef.current?.();
  }, [remotePlayers]);

  useEffect(() => {
    localProfileRef.current = localProfile;
    syncLocalAvatarFnRef.current?.();
  }, [localProfile]);

  useEffect(() => {
    perspectiveRef.current = cameraPerspective;
    syncLocalAvatarFnRef.current?.();
  }, [cameraPerspective]);

  useEffect(() => {
    qualityRef.current = qualityPreset;
    applyQualityFnRef.current?.();
  }, [qualityPreset]);

  useEffect(() => {
    viewModeRef.current = viewMode;
    syncLocalAvatarFnRef.current?.();
  }, [viewMode]);

  useEffect(() => {
    if (!cameraGoal) return;
    transitionRef.current = {
      active: true,
      pos: new THREE.Vector3(...cameraGoal.position),
      target: new THREE.Vector3(...cameraGoal.target),
    };
  }, [cameraGoal]);

  useEffect(() => {
    if (!teleportGoal) return;
    const pose = playerPoseRef.current;
    pose.x = THREE.MathUtils.clamp(teleportGoal.x, -112, 112);
    pose.z = THREE.MathUtils.clamp(teleportGoal.z, -112, 134);
    pose.sittingSpot = null;
    pose.isRiding = false;
    pose.isTelescope = false;
    pushOutFnRef.current?.(pose);
    pose.y = walkableHeightAt(pose.x, pose.z);
    pose.vy = 0;
    pose.grounded = true;
    pose.doubleJumpReady = true;
    if (typeof teleportGoal.yaw === 'number') {
      pose.yaw = teleportGoal.yaw;
    }
    pose.pitch = -0.02;
    onLocalMoveRef.current({ x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw });
  }, [teleportGoal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = DUSK_FOG_COLOR.clone();
    scene.fog = new THREE.FogExp2(DUSK_FOG_COLOR.getHex(), DUSK_FOG_DENSITY);

    const camera = new THREE.PerspectiveCamera(62, width / height, 0.25, 760);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    container.appendChild(renderer.domElement);

    // Blue-hour dusk procedural sky dome (replaces flat daytime sky & puffy sphere clouds)
    const skyDome = createBlueHourSkyDome();
    scene.add(skyDome.mesh);

    // Runtime dusk PMREM environment so glass, brass, and hover-vehicles reflect twilight tones
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const duskEnvScene = createBlueHourEnvScene();
    const envTarget = pmremGenerator.fromScene(duskEnvScene, 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Selective half-res bloom post-processing for hardware GPUs (4x fewer bloom pixels)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      const renderPass = new RenderPass(scene, camera);
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, width >> 1), Math.max(1, height >> 1)),
        0.42, // restrained subtle cinema halo
        0.38, // soft tight bloom radius
        0.88, // high threshold so stone & clouds stay crisp
      );
      const outputPass = new OutputPass();
      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
    }

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const shadowTex = createContactShadowTexture();

    // Blue-hour dusk 3-point lighting rig
    scene.add(new THREE.HemisphereLight(0x6e98d4, 0x263042, 0.96));

    // Low western dusk key light casting crisp warm-edged twilight shadows (optimized 2048px tighter frustum)
    const sunLight = new THREE.DirectionalLight(0xffc28e, 1.68);
    sunLight.position.set(-105, 58, -72);
    sunLight.castShadow = !isSoftwareGl && qualityRef.current !== 'fast';
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 340;
    const d = 92;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
    scene.add(sunLight);

    // Cool indigo-cyan fill rim light sculpting skyscrapers and plaza stonework
    const rimLight = new THREE.DirectionalLight(0x78b2f0, 0.95);
    rimLight.position.set(78, 56, 88);
    scene.add(rimLight);

    // Hero cyan glow pool emanating from Nexus Central Plaza fountain crystal
    if (!isSoftwareGl) {
      const plazaGlow = new THREE.PointLight(0x47dcff, 48, 38, 1.35);
      plazaGlow.position.set(0, 6.2, 0);
      scene.add(plazaGlow);
    }

    // Floating blue-hour magitech firefly motes & drifting anime blossom petals
    const fireflies = createDuskFireflies(140);
    scene.add(fireflies.points);
    const petals = createSakuraAndDustParticles(150);
    scene.add(petals.points);

    function applyQuality() {
      const q = qualityRef.current;
      const dprCap = q === 'fast' ? 1 : q === 'balanced' ? 1.5 : 2;
      const nextRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, dprCap);
      renderer.setPixelRatio(nextRatio);
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      if (composer) {
        composer.setPixelRatio(nextRatio);
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.resolution.set(Math.max(1, w >> 1), Math.max(1, h >> 1));
      }
      const shadowsOn = !isSoftwareGl && q !== 'fast';
      renderer.shadowMap.enabled = shadowsOn;
      sunLight.castShadow = shadowsOn;
      if (shadowsOn) {
        renderer.shadowMap.needsUpdate = true;
      }
      if (bloomPass) {
        bloomPass.enabled = !isSoftwareGl && q === 'high';
      }
      fireflies.points.visible = q !== 'fast';
      petals.points.visible = q !== 'fast';
    }
    applyQualityFnRef.current = applyQuality;
    applyQuality();

    // World geometry
    const terrainMesh = createIslandMesh();
    scene.add(terrainMesh);

    // GPU Fresnel ocean shader (zero CPU vertex buffer loop)
    const ocean = createBlueHourOcean();
    scene.add(ocean.mesh);

    // Enlarged 2055 Magitech Open-World Metropolis:
    // Nexus Central Plaza, Skyline, Avenue Props/Trees/Cars/Shops, Far-East Downtime Cafe, 3 Houses, Watchtower & Pier
    const {
      group: plaza,
      colliders: plazaWalls,
      coreCrystal,
      coreHalo,
      fountainJets,
      fountainWaterUniforms,
      mistSprites,
    } = createNexusCentralPlaza(maxAnisotropy, shadowTex);
    scene.add(plaza);

    const {
      group: skyline,
      shuttles,
      beacons: skylineBeacons,
      colliders: skylineWalls,
    } = createSciFiSkylineAndBridges();
    scene.add(skyline);

    const { group: townProps, colliders: propWalls } = createTownDistrictProps(
      maxAnisotropy,
      shadowTex,
    );
    scene.add(townProps);

    const {
      group: cafe,
      colliders: cafeWalls,
      interactables: casinoInteractables,
      rouletteWheel,
      armillarySphere,
      portalRing,
    } = createDowntimeCafeWithCasino(shadowTex, isSoftwareGl);
    scene.add(cafe);

    const { group: villa, colliders: villaWalls } = createEnterableModernHouse(
      -54,
      14,
      0x2f5f87,
      shadowTex,
      isSoftwareGl,
    );
    scene.add(villa);

    const { group: loft, colliders: loftWalls } = createEnterableModernHouse(
      -54,
      -22,
      0x7e4234,
      shadowTex,
      isSoftwareGl,
    );
    scene.add(loft);

    const { group: veridian, colliders: veridianWalls } = createEnterableModernHouse(
      -82,
      16,
      0x346b53,
      shadowTex,
      isSoftwareGl,
    );
    scene.add(veridian);

    const { group: watchtower, flag, colliders: watchtowerWalls } = createEnterableWatchtower(
      shadowTex,
      isSoftwareGl,
    );
    scene.add(watchtower);

    const { group: pier, boat } = createHarborPromenadePier();
    scene.add(pier);

    // Original interactive 3D world systems (Hover-Speeder, Jump Pads, 18 Aether Orbs,
    // sittable benches/cafe seats, Harbor Telescope, Hyper-Brew station, baked dusk light pools,
    // GPU swaying grass & zero-GC spark burst pool)
    const collectedOrbIds = loadCollectedOrbs();
    const {
      group: interactiveGroup,
      spots: interactiveSpots,
      jumpPads,
      orbs: aetherOrbs,
      speeder,
      bursts,
      grassUniforms,
    } = createInteractiveWorldSystems(collectedOrbIds);
    scene.add(interactiveGroup);

    const githubObjects = createGithubTownObjects();
    scene.add(githubObjects.group);

    const polyforkObjects = createPolyforkWorldObjects();
    scene.add(polyforkObjects.group);

    const wallColliders: WallBox[] = [
      ...plazaWalls,
      ...skylineWalls,
      ...propWalls,
      ...cafeWalls,
      ...villaWalls,
      ...loftWalls,
      ...veridianWalls,
      ...watchtowerWalls,
      ...githubObjects.colliders,
      ...polyforkObjects.colliders,
    ];
    pushOutFnRef.current = (pose) => pushOutOfWalls(pose, wallColliders);
    if (renderer.shadowMap.enabled) {
      renderer.shadowMap.needsUpdate = true;
    }

    // Runtime user-uploaded .vrm character & .glb/.gltf environment props
    const runtimePropsGroup = new THREE.Group();
    scene.add(runtimePropsGroup);
    const runtimePropEntries = new Map<
      string,
      { meshGroup: THREE.Group; collider: WallBox }
    >();
    let runtimeVrm: RuntimeVrmAvatarHandle | null = null;

    // Clouds are rendered volumetrically inside the procedural blue-hour sky dome shader.

    // Owner placement preview reticle
    const reticle = new THREE.Group();
    const reticleRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.1, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xb86b1a }),
    );
    reticleRing.rotation.x = Math.PI / 2;
    reticleRing.position.y = 0.18;
    const reticlePin = new THREE.Mesh(
      new THREE.ConeGeometry(0.4, 1.3, 8),
      new THREE.MeshBasicMaterial({ color: 0xb86b1a, transparent: true, opacity: 0.78 }),
    );
    reticlePin.rotation.x = Math.PI;
    reticlePin.position.y = 1.1;
    reticle.add(reticleRing, reticlePin);
    reticle.visible = false;
    scene.add(reticle);

    // Dynamic markers (diffed by id + visual signature so items never rebuild or fall in a loop)
    const markersGroup = new THREE.Group();
    scene.add(markersGroup);
    let markerVisuals: MarkerVisual[] = [];
    let markerHitProxies: THREE.Object3D[] = [];
    const markerEntryMap = new Map<string, { mv: MarkerVisual; sig: string }>();
    let hoveredItemId: string | null = null;
    let lastHoverCheck = 0;

    // Dynamic remote player character avatars + local 3rd-person avatar
    const avatarsGroup = new THREE.Group();
    scene.add(avatarsGroup);
    const avatarMap = new Map<string, PlayerAvatarVisual>();
    let localAvatar: PlayerAvatarVisual | null = null;
    let localAvatarSig = '';

    const placeableTargets: THREE.Object3D[] = [terrainMesh, plaza, cafe, villa, loft, veridian, watchtower];
    const _hitNormal = new THREE.Vector3();
    const _normalMatrix = new THREE.Matrix3();

    function pickPlacementPoint(rc: THREE.Raycaster): MapCoords | null {
      const hits = rc.intersectObjects(placeableTargets, true);
      for (const hit of hits) {
        // Skip transparent shadow planes
        if (
          hit.object instanceof THREE.Mesh &&
          hit.object.material instanceof THREE.MeshBasicMaterial &&
          hit.object.material.transparent
        ) {
          continue;
        }
        // Only place on upward-facing surfaces (ground, floors, tables, desks)
        if (hit.face) {
          _normalMatrix.getNormalMatrix(hit.object.matrixWorld);
          _hitNormal.copy(hit.face.normal).applyMatrix3(_normalMatrix).normalize();
          if (_hitNormal.y < 0.35) continue;
        }
        const x = Number(THREE.MathUtils.clamp(hit.point.x, -145, 145).toFixed(2));
        const z = Number(THREE.MathUtils.clamp(hit.point.z, -145, 145).toFixed(2));
        const minGround = walkableHeightAt(x, z);
        const y = Number(Math.max(0.05, Math.min(hit.point.y, minGround + 2.5)).toFixed(2));
        return { x, y, z, landmark: detectLandmarkName(x, z) };
      }
      return null;
    }

    if (placeCoordsGetterRef) {
      placeCoordsGetterRef.current = () => {
        const pose = playerPoseRef.current;
        const dist = 2.8;
        const x = Number(THREE.MathUtils.clamp(pose.x - Math.sin(pose.yaw) * dist, -145, 145).toFixed(2));
        const z = Number(THREE.MathUtils.clamp(pose.z - Math.cos(pose.yaw) * dist, -145, 145).toFixed(2));
        const y = Number(Math.max(0.05, walkableHeightAt(x, z)).toFixed(2));
        return { x, y, z, landmark: detectLandmarkName(x, z) };
      };
    }

    function disposeObjectTree(obj: THREE.Object3D) {
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.geometry.dispose();
          const disposeMat = (mat: THREE.Material) => {
            const std = mat as THREE.MeshStandardMaterial;
            if (std.map) std.map.dispose();
            if (std.bumpMap) std.bumpMap.dispose();
            if (std.emissiveMap) std.emissiveMap.dispose();
            if (std.roughnessMap) std.roughnessMap.dispose();
            mat.dispose();
          };
          if (Array.isArray(m.material)) {
            m.material.forEach(disposeMat);
          } else {
            disposeMat(m.material);
          }
        } else if ((child as THREE.Sprite).isSprite) {
          const s = child as THREE.Sprite;
          s.material.map?.dispose();
          s.material.dispose();
        } else if ((child as THREE.Points).isPoints) {
          const p = child as THREE.Points;
          p.geometry.dispose();
          const pm = p.material as THREE.PointsMaterial;
          pm.map?.dispose();
          pm.dispose();
        }
      });
    }

    function syncMarkers() {
      const currentItems = itemsRef.current;
      const claimed = claimedRef.current;
      const activeIds = new Set<string>();

      for (const item of currentItems) {
        activeIds.add(item.id);
        const isClaimed = claimed.has(item.id);
        const sig = `${item.x}|${item.y}|${item.z}|${item.scale ?? 1}|${item.type}|${item.shape ?? ''}|${item.color}|${item.placementStyle ?? ''}|${isClaimed ? 1 : 0}`;
        const existing = markerEntryMap.get(item.id);
        if (existing && existing.sig === sig) {
          continue;
        }
        if (existing) {
          markersGroup.remove(existing.mv.root);
          disposeObjectTree(existing.mv.root);
          markerEntryMap.delete(item.id);
        }

        const mv = createMarkerVisual(item, isClaimed, shadowTex);
        if (mv.isGrounded) {
          const inBuilding =
            (Math.abs(item.x - 30) <= 3.9 && Math.abs(item.z - -56) <= 3.9) ||
            (Math.abs(item.x - -54) <= 4.3 && Math.abs(item.z - 14) <= 3.8) ||
            (Math.abs(item.x - -54) <= 4.3 && Math.abs(item.z - -22) <= 3.8) ||
            (Math.abs(item.x - -82) <= 4.3 && Math.abs(item.z - 16) <= 3.8) ||
            (Math.abs(item.x - CAFE_CENTER_X) <= 9.2 &&
              Math.abs(item.z - CAFE_CENTER_Z) <= 8.2) ||
            (Math.abs(item.x) <= 3.7 && item.z >= 111 && item.z <= 135.5) ||
            Math.hypot(item.x, item.z) <= 24.0;
          if (!inBuilding) {
            const eps = 0.35;
            const hx = groundHeightAt(item.x + eps, item.z) - groundHeightAt(item.x - eps, item.z);
            const hz = groundHeightAt(item.x, item.z + eps) - groundHeightAt(item.x, item.z - eps);
            mv.root.rotation.z = THREE.MathUtils.clamp(-Math.atan2(hx, eps * 2), -0.45, 0.45);
            mv.root.rotation.x = THREE.MathUtils.clamp(Math.atan2(hz, eps * 2), -0.45, 0.45);
          }
        }
        markerEntryMap.set(item.id, { mv, sig });
        markersGroup.add(mv.root);
      }

      // Remove deleted markers
      for (const [id, entry] of markerEntryMap.entries()) {
        if (!activeIds.has(id)) {
          markersGroup.remove(entry.mv.root);
          disposeObjectTree(entry.mv.root);
          markerEntryMap.delete(id);
        }
      }

      markerVisuals = Array.from(markerEntryMap.values(), (e) => e.mv);
      markerHitProxies = markerVisuals.map((m) => m.hitProxy);
      hoveredItemId = null;
    }

    function syncAvatars() {
      const activeList = remoteRef.current;
      const activeUids = new Set(activeList.map((p) => p.uid));
      const nowPerf = performance.now();

      // Remove departed players
      for (const [uid, av] of avatarMap.entries()) {
        if (!activeUids.has(uid)) {
          avatarsGroup.remove(av.root);
          disposeObjectTree(av.root);
          avatarMap.delete(uid);
        }
      }

      // Add or update players with velocity tracking for smooth dead reckoning
      for (const p of activeList) {
        const nextStyleKey = encodeAppearance(decodeAppearance(p.style));
        let av = avatarMap.get(p.uid);
        if (
          av &&
          (av.labelName !== p.displayName || av.colorKey !== p.color || av.styleKey !== nextStyleKey)
        ) {
          avatarsGroup.remove(av.root);
          disposeObjectTree(av.root);
          avatarMap.delete(p.uid);
          av = undefined;
        }
        if (!av) {
          av = createPlayerAvatarGroup(
            p.uid,
            p.displayName,
            p.color,
            shadowTex,
            nextStyleKey,
            true,
          );
          av.root.position.set(p.x, p.y, p.z);
          av.root.rotation.y = p.yaw + Math.PI;
          av.targetPos.set(p.x, p.y, p.z);
          av.vel.set(0, 0, 0);
          av.lastSnapTime = nowPerf;
          av.targetYaw = p.yaw;
          avatarsGroup.add(av.root);
          avatarMap.set(p.uid, av);
        } else {
          const dx = p.x - av.targetPos.x;
          const dz = p.z - av.targetPos.z;
          const dist = Math.hypot(dx, dz);
          const dtSec = Math.max(0.08, Math.min(2.5, (nowPerf - av.lastSnapTime) / 1000));

          if (dist > 22) {
            // Instant snap only for genuine warps (e.g., Omnipresent Door)
            av.root.position.set(p.x, p.y, p.z);
            av.vel.set(0, 0, 0);
          } else if (dist > 0.08) {
            const rawVx = dx / dtSec;
            const rawVz = dz / dtSec;
            const rawSpd = Math.hypot(rawVx, rawVz);
            const cap = 16.0;
            const scale = rawSpd > cap ? cap / rawSpd : 1;
            // Blend velocity smoothly so packet jitter never causes sudden snaps
            av.vel.x = THREE.MathUtils.lerp(av.vel.x, rawVx * scale, 0.72);
            av.vel.z = THREE.MathUtils.lerp(av.vel.z, rawVz * scale, 0.72);
          } else {
            av.vel.set(0, 0, 0);
          }

          av.targetPos.set(p.x, p.y, p.z);
          av.targetYaw = p.yaw;
          av.lastSnapTime = nowPerf;
        }
      }
    }

    function syncLocalAvatar() {
      const lp = localProfileRef.current;
      if (!lp) {
        if (localAvatar) localAvatar.root.visible = false;
        return;
      }
      const nextSig = `${lp.color}|${encodeAppearance(lp.appearance)}`;
      if (!localAvatar || localAvatarSig !== nextSig) {
        if (localAvatar) {
          avatarsGroup.remove(localAvatar.root);
          disposeObjectTree(localAvatar.root);
        }
        localAvatar = createPlayerAvatarGroup(
          '__local__',
          lp.displayName,
          lp.color,
          shadowTex,
          lp.appearance,
          false,
        );
        localAvatarSig = nextSig;
        const pose = playerPoseRef.current;
        localAvatar.root.position.set(pose.x, pose.y, pose.z);
        localAvatar.root.rotation.y = pose.yaw + Math.PI;
        avatarsGroup.add(localAvatar.root);
      }
      const shouldShow =
        viewModeRef.current === 'first-person' && perspectiveRef.current === 'third-person';
      localAvatar.root.visible = shouldShow && !runtimeVrm;
    }

    if (runtimeAssetApiRef) {
      runtimeAssetApiRef.current = {
        async loadVrmFile(file: File) {
          const buf = await file.arrayBuffer();
          const nextVrm = await loadRuntimeVrmCharacter(buf, file.name);
          if (disposed) {
            nextVrm.dispose();
            return file.name;
          }
          if (runtimeVrm) {
            avatarsGroup.remove(runtimeVrm.root);
            runtimeVrm.dispose();
          }
          runtimeVrm = nextVrm;
          const pose = playerPoseRef.current;
          runtimeVrm.root.position.set(pose.x, pose.y, pose.z);
          runtimeVrm.root.rotation.y = pose.yaw + Math.PI;
          avatarsGroup.add(runtimeVrm.root);
          if (localAvatar) localAvatar.root.visible = false;
          if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
          return file.name;
        },
        clearVrm() {
          if (runtimeVrm) {
            avatarsGroup.remove(runtimeVrm.root);
            runtimeVrm.dispose();
            runtimeVrm = null;
          }
          syncLocalAvatar();
        },
        async addGlbPropFile(file: File, targetHeight: number): Promise<RuntimePropInfo> {
          const buf = await file.arrayBuffer();
          const loaded = await loadRuntimeGlbProp(buf, file.name, targetHeight);
          if (disposed) {
            disposeObjectTree(loaded.group);
            return { id: '', name: file.name, height: targetHeight, x: 0, z: 0 };
          }
          const pose = playerPoseRef.current;
          const dist = Math.max(2.4, loaded.footprintRadius + 1.5);
          const px = Number(THREE.MathUtils.clamp(pose.x - Math.sin(pose.yaw) * dist, -110, 110).toFixed(2));
          const pz = Number(THREE.MathUtils.clamp(pose.z - Math.cos(pose.yaw) * dist, -110, 130).toFixed(2));
          const py = walkableHeightAt(px, pz);
          loaded.group.position.set(px, py, pz);
          loaded.group.rotation.y = pose.yaw + Math.PI;
          runtimePropsGroup.add(loaded.group);

          const collider: WallBox = {
            minX: px - loaded.footprintRadius,
            maxX: px + loaded.footprintRadius,
            minZ: pz - loaded.footprintRadius,
            maxZ: pz + loaded.footprintRadius,
            topY: py + loaded.height,
          };
          wallColliders.push(collider);

          const id = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          runtimePropEntries.set(id, { meshGroup: loaded.group, collider });
          if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
          return { id, name: file.name, height: loaded.height, x: px, z: pz };
        },
        async addGlbPropUrl(
          url: string,
          name: string,
          targetHeight: number,
        ): Promise<RuntimePropInfo> {
          const buf = await fetchPolyforkGlbBinary(url);
          const loaded = await loadRuntimeGlbProp(buf, name, targetHeight);
          if (disposed) {
            disposeObjectTree(loaded.group);
            return { id: '', name, height: targetHeight, x: 0, z: 0 };
          }
          const pose = playerPoseRef.current;
          const dist = Math.max(2.6, loaded.footprintRadius + 1.6);
          const px = Number(THREE.MathUtils.clamp(pose.x - Math.sin(pose.yaw) * dist, -110, 110).toFixed(2));
          const pz = Number(THREE.MathUtils.clamp(pose.z - Math.cos(pose.yaw) * dist, -110, 130).toFixed(2));
          const py = walkableHeightAt(px, pz);
          loaded.group.position.set(px, py, pz);
          loaded.group.rotation.y = pose.yaw + Math.PI;
          runtimePropsGroup.add(loaded.group);

          const collider: WallBox = {
            minX: px - loaded.footprintRadius,
            maxX: px + loaded.footprintRadius,
            minZ: pz - loaded.footprintRadius,
            maxZ: pz + loaded.footprintRadius,
            topY: py + loaded.height,
          };
          wallColliders.push(collider);

          const id = `polyfork_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          runtimePropEntries.set(id, { meshGroup: loaded.group, collider });
          if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
          return { id, name, height: loaded.height, x: px, z: pz };
        },
        removeGlbProp(id: string) {
          const entry = runtimePropEntries.get(id);
          if (!entry) return;
          runtimePropsGroup.remove(entry.meshGroup);
          disposeObjectTree(entry.meshGroup);
          const idx = wallColliders.indexOf(entry.collider);
          if (idx !== -1) wallColliders.splice(idx, 1);
          runtimePropEntries.delete(id);
          if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
        },
        clearGlbProps() {
          for (const entry of runtimePropEntries.values()) {
            runtimePropsGroup.remove(entry.meshGroup);
            disposeObjectTree(entry.meshGroup);
            const idx = wallColliders.indexOf(entry.collider);
            if (idx !== -1) wallColliders.splice(idx, 1);
          }
          runtimePropEntries.clear();
          if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = true;
        },
      };
    }

    syncMarkersFnRef.current = syncMarkers;
    syncAvatarsFnRef.current = syncAvatars;
    syncLocalAvatarFnRef.current = syncLocalAvatar;
    syncMarkers();
    syncAvatars();
    syncLocalAvatar();

    // OrbitControls strictly for Overview / Owner Placement mode
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 14;
    controls.maxDistance = 240;
    controls.maxPolarAngle = Math.PI / 2.12;
    controls.minPolarAngle = 0.22;
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.enabled = viewModeRef.current === 'overview';
    controls.addEventListener('start', () => {
      transitionRef.current.active = false;
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Input state: canonical action names so both e.code AND e.key work reliably
    // (fixes Android Chrome / Bluetooth / IME keyboards where e.code can be empty or "Unidentified")
    type MoveAction = 'forward' | 'back' | 'left' | 'right' | 'sprint';
    const activeActions = new Set<MoveAction>();
    const clearKeys = () => {
      activeActions.clear();
    };
    const resolveAction = (e: KeyboardEvent): MoveAction | null => {
      const code = e.code;
      const key = (e.key || '').toLowerCase();
      if (code === 'KeyW' || code === 'ArrowUp' || key === 'w' || key === 'arrowup') return 'forward';
      if (code === 'KeyS' || code === 'ArrowDown' || key === 's' || key === 'arrowdown') return 'back';
      if (code === 'KeyA' || code === 'ArrowLeft' || key === 'a' || key === 'arrowleft') return 'left';
      if (code === 'KeyD' || code === 'ArrowRight' || key === 'd' || key === 'arrowright') return 'right';
      if (code === 'ShiftLeft' || code === 'ShiftRight' || key === 'shift') return 'sprint';
      return null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        clearKeys();
        return;
      }
      if (e.code === 'Space' || e.key === ' ') {
        if (!controlsEnabledRef.current || viewModeRef.current !== 'first-person') return;
        e.preventDefault();
        playerPoseRef.current.jumpBuffer = 0.16;
        return;
      }
      const action = resolveAction(e);
      if (!action) return;
      if (e.code.startsWith('Arrow') || (e.key || '').startsWith('Arrow')) e.preventDefault();
      if (!controlsEnabledRef.current) {
        clearKeys();
        return;
      }
      activeActions.add(action);
      if (action !== 'sprint') {
        onKeyboardRef.current();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const action = resolveAction(e);
      if (action) {
        activeActions.delete(action);
      }
    };
    const onVisibility = () => {
      if (document.hidden) clearKeys();
    };

    window.addEventListener('keydown', onKeyDown, { passive: false, capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', onVisibility);

    const raycaster = new THREE.Raycaster();

    // Look-drag pointer state (separate pointerId so mobile joystick + right-side look work together)
    let lookPointerId: number | null = null;
    let lastLookX = 0;
    let lastLookY = 0;
    let downX = 0;
    let downY = 0;

    function setPointerFromEvent(e: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    }

    const dom = renderer.domElement;
    dom.style.touchAction = 'none';

    function handlePointerDown(e: PointerEvent) {
      // Ensure iframe / canvas receives keyboard focus immediately when interacted with
      try {
        window.focus();
      } catch {
        // Ignore focus errors in restricted frames
      }
      downX = e.clientX;
      downY = e.clientY;
      // Allow dragging to look around in first-person even during placement mode
      if (viewModeRef.current === 'first-person' && controlsEnabledRef.current) {
        if (lookPointerId === null) {
          lookPointerId = e.pointerId;
          lastLookX = e.clientX;
          lastLookY = e.clientY;
        }
      }
    }

    function handlePointerMove(e: PointerEvent) {
      if (
        viewModeRef.current === 'first-person' &&
        lookPointerId === e.pointerId
      ) {
        const dx = e.clientX - lastLookX;
        const dy = e.clientY - lastLookY;
        lastLookX = e.clientX;
        lastLookY = e.clientY;

        const sens = e.pointerType === 'touch' ? 0.0062 : 0.0046;
        playerPoseRef.current.yaw -= dx * sens;
        playerPoseRef.current.pitch = THREE.MathUtils.clamp(
          playerPoseRef.current.pitch - dy * sens,
          -1.05,
          0.95,
        );
        return;
      }

      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      setPointerFromEvent(e);
      raycaster.setFromCamera(_pointer, camera);

      if (placementRef.current) {
        const pt = pickPlacementPoint(raycaster);
        if (pt) {
          reticle.position.set(pt.x, pt.y, pt.z);
          reticle.visible = true;
          dom.style.cursor = 'crosshair';
        } else {
          reticle.visible = false;
          dom.style.cursor = 'default';
        }
        hoveredItemId = null;
        return;
      }

      reticle.visible = false;
      const hits = raycaster.intersectObjects(markerHitProxies, false);
      if (hits.length > 0) {
        hoveredItemId = String(hits[0].object.userData.itemId ?? '');
        dom.style.cursor = 'pointer';
      } else {
        hoveredItemId = null;
        dom.style.cursor = viewModeRef.current === 'first-person' ? 'grab' : 'default';
      }
    }

    function handlePointerUp(e: PointerEvent) {
      if (lookPointerId === e.pointerId) {
        lookPointerId = null;
      }
      if (!controlsEnabledRef.current) return;
      const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moveDist > 8) return; // Ignore camera drags

      setPointerFromEvent(e);
      raycaster.setFromCamera(_pointer, camera);

      if (placementRef.current) {
        const pt = pickPlacementPoint(raycaster);
        if (pt) {
          onPickCoordsRef.current(pt);
        }
        return;
      }

      const hits = raycaster.intersectObjects(markerHitProxies, false);
      if (hits.length > 0) {
        const id = String(hits[0].object.userData.itemId ?? '');
        const item = itemsRef.current.find((i) => i.id === id);
        if (item) onSelectItemRef.current(item);
      }
    }

    function handleContextLost(e: Event) {
      e.preventDefault();
    }

    let camZoomOffset = 0;
    function handleWheel(e: WheelEvent) {
      if (viewModeRef.current !== 'first-person' || !controlsEnabledRef.current) return;
      if (perspectiveRef.current !== 'third-person' && !playerPoseRef.current.isRiding) return;
      e.preventDefault();
      camZoomOffset = THREE.MathUtils.clamp(camZoomOffset + e.deltaY * 0.0032, -2.0, 3.8);
    }

    dom.addEventListener('pointerdown', handlePointerDown);
    dom.addEventListener('pointermove', handlePointerMove);
    dom.addEventListener('pointerup', handlePointerUp);
    dom.addEventListener('pointercancel', handlePointerUp);
    dom.addEventListener('wheel', handleWheel, { passive: false });
    dom.addEventListener('webglcontextlost', handleContextLost);

    function handleResize() {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(Math.max(1, w >> 1), Math.max(1, h >> 1));
    }
    window.addEventListener('resize', handleResize);

    // Loop with software WebGL afterDraw pacing
    let frameId = 0;
    let disposed = false;
    let lastNearbyId: string | null = null;
    let lastNearbyCasinoId: string | null = null;
    let lastNearbySpotId: string | null = null;
    let closestSpotNow: InteractiveSpot | null = null;
    let lastPoseReportTime = 0;
    let lastGameStateEmit = 0;
    let lastMode: ViewMode = viewModeRef.current;
    const timer = new THREE.Timer();
    let elapsedTime = 0;
    const smoothCamPos = new THREE.Vector3(0, 4.0, 22.0);
    const smoothLookAt = new THREE.Vector3(0, 2.7, 16.5);
    let smoothCamReady = false;

    function emitGameState(force = false) {
      if (!force && elapsedTime - lastGameStateEmit < 0.2) return;
      lastGameStateEmit = elapsedTime;
      const pose = playerPoseRef.current;
      onGameStateRef.current?.({
        isSitting: Boolean(pose.sittingSpot),
        sittingLabel: pose.sittingSpot?.label ?? null,
        isRiding: pose.isRiding,
        isLookingTelescope: pose.isTelescope,
        boostSecondsLeft: Math.ceil(Math.max(0, pose.boostTimer)),
        orbsCollected: collectedOrbIds.size,
        orbsTotal: aetherOrbs.length,
        speedMps: Math.round(Math.hypot(pose.vx, pose.vz)),
      });
    }
    emitGameState(true);

    function triggerInteract() {
      const pose = playerPoseRef.current;
      // 1. Toggle exit from current state first
      if (pose.sittingSpot) {
        const s = pose.sittingSpot;
        pose.x = s.x + Math.sin(s.yaw ?? 0) * 0.95;
        pose.z = s.z + Math.cos(s.yaw ?? 0) * 0.95;
        pose.y = walkableHeightAt(pose.x, pose.z);
        pose.sittingSpot = null;
        pose.vx = 0;
        pose.vz = 0;
        pushOutOfWalls(pose, wallColliders);
        playSitSound(mutedRef.current, false);
        emitGameState(true);
        return;
      }
      if (pose.isTelescope) {
        pose.isTelescope = false;
        emitGameState(true);
        return;
      }
      if (pose.isRiding) {
        pose.isRiding = false;
        pose.x = speeder.x + Math.cos(speeder.yaw) * 1.55;
        pose.z = speeder.z - Math.sin(speeder.yaw) * 1.55;
        pose.y = supportHeightAt(pose.x, pose.z, pose.y + 0.5, wallColliders);
        pose.vx = 0;
        pose.vz = 0;
        pushOutOfWalls(pose, wallColliders);
        playMountSound(mutedRef.current, false);
        onGameEventRef.current?.('Dismounted Hover-Speeder', 'info');
        emitGameState(true);
        return;
      }

      // 2. Otherwise trigger closest interactive spot
      if (!closestSpotNow) return;
      if (closestSpotNow.kind === 'speeder_mount') {
        pose.isRiding = true;
        pose.x = speeder.x;
        pose.z = speeder.z;
        pose.y = speeder.y + 0.15;
        pose.yaw = speeder.yaw + Math.PI;
        pose.doubleJumpReady = true;
        playMountSound(mutedRef.current, true);
        bursts.spawn(speeder.x, speeder.y + 0.6, speeder.z, 0x4be8ff, 22, 4.2);
        onGameEventRef.current?.('Hover-Speeder online! Shift to Boost, Space to Jump.', 'info');
        emitGameState(true);
      } else if (closestSpotNow.kind === 'seat') {
        pose.sittingSpot = closestSpotNow;
        pose.x = closestSpotNow.x;
        pose.z = closestSpotNow.z;
        pose.y = closestSpotNow.y;
        pose.yaw = (closestSpotNow.yaw ?? 0) + Math.PI;
        pose.vx = 0;
        pose.vy = 0;
        pose.vz = 0;
        pose.grounded = true;
        playSitSound(mutedRef.current, true);
        emitGameState(true);
      } else if (closestSpotNow.kind === 'drink_station') {
        pose.boostTimer = 14.0;
        playDrinkSound(mutedRef.current);
        bursts.spawn(pose.x, pose.y + 1.2, pose.z, 0x5be8ff, 24, 3.8);
        onGameEventRef.current?.('Hyper-Brew active! 14s Speed & Jump Boost', 'discovery');
        emitGameState(true);
      } else if (closestSpotNow.kind === 'fountain_wish') {
        playWishSound(mutedRef.current);
        bursts.spawn(0, 2.25, 0, 0xffd272, 28, 5.2);
        bursts.spawn(pose.x, pose.y + 1.3, pose.z, 0x6ae8ff, 14, 3.2);
        onGameEventRef.current?.('You tossed an Aether Wish into Nexus Fountain!', 'discovery');
      } else if (closestSpotNow.kind === 'telescope') {
        pose.isTelescope = true;
        playSitSound(mutedRef.current, true);
        emitGameState(true);
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      timer.update();
      const dt = Math.min(timer.getDelta(), 0.08);
      elapsedTime += dt;
      const t = elapsedTime;
      const mode = viewModeRef.current;

      // Sync OrbitControls on mode switch
      if (mode !== lastMode) {
        lastMode = mode;
        clearKeys();
        playerPoseRef.current.vx = 0;
        playerPoseRef.current.vz = 0;
        if (mode === 'overview') {
          controls.enabled = true;
          camera.position.set(...CAMERA_PRESETS[0].position);
          controls.target.set(...CAMERA_PRESETS[0].target);
          camera.fov = 44;
          camera.updateProjectionMatrix();
          controls.update();
        } else {
          controls.enabled = false;
          transitionRef.current.active = false;
          camera.fov = 62;
          camera.updateProjectionMatrix();
        }
      }

      if (mode === 'first-person') {
        const pose = playerPoseRef.current;

        // Tick Hyper-Brew boost timer & orb combo window
        if (pose.boostTimer > 0) pose.boostTimer = Math.max(0, pose.boostTimer - dt);
        if (pose.comboTimer > 0) {
          pose.comboTimer = Math.max(0, pose.comboTimer - dt);
          if (pose.comboTimer === 0) pose.comboCount = 0;
        }

        // Read jump & interact trigger button increments cleanly
        if (jumpTriggerRef && jumpTriggerRef.current !== pose.lastJumpTrigger) {
          pose.lastJumpTrigger = jumpTriggerRef.current;
          if (controlsEnabledRef.current) {
            pose.jumpBuffer = 0.16;
          }
        }
        if (interactTriggerRef && interactTriggerRef.current !== pose.lastInteractTrigger) {
          interactTriggerRef.current && (pose.lastInteractTrigger = interactTriggerRef.current);
          if (controlsEnabledRef.current) {
            triggerInteract();
          }
        }

        const isSprinting =
          activeActions.has('sprint') || Boolean(sprintHoldRef?.current);

        let moveForward = 0;
        let moveRight = 0;
        if (!controlsEnabledRef.current) {
          clearKeys();
        } else {
          if (activeActions.has('forward')) moveForward += 1;
          if (activeActions.has('back')) moveForward -= 1;
          if (activeActions.has('right')) moveRight += 1;
          if (activeActions.has('left')) moveRight -= 1;
          const joy = joystickRef.current;
          if (Math.hypot(joy.x, joy.y) > 0.06) {
            moveForward -= joy.y;
            moveRight += joy.x;
          }
        }
        const moveInputLen = Math.hypot(moveForward, moveRight);

        // Auto-stand if moving or jumping while seated / using telescope
        if ((pose.sittingSpot || pose.isTelescope) && (moveInputLen > 0.25 || pose.jumpBuffer > 0)) {
          if (pose.sittingSpot) {
            const s = pose.sittingSpot;
            pose.x = s.x + Math.sin(s.yaw ?? 0) * 0.95;
            pose.z = s.z + Math.cos(s.yaw ?? 0) * 0.95;
            pose.y = walkableHeightAt(pose.x, pose.z);
            pose.sittingSpot = null;
            pushOutOfWalls(pose, wallColliders);
            playSitSound(mutedRef.current, false);
          }
          if (pose.isTelescope) {
            pose.isTelescope = false;
          }
          emitGameState(true);
        }

        const boostMul = pose.boostTimer > 0 ? 1.38 : 1.0;
        const jumpBoostMul = pose.boostTimer > 0 ? 1.2 : 1.0;

        if (!pose.sittingSpot && !pose.isTelescope) {
          let targetVx = 0;
          let targetVz = 0;

          if (moveInputLen > 0.01 && controlsEnabledRef.current) {
            const normF = moveForward / Math.max(1, moveInputLen);
            const normR = moveRight / Math.max(1, moveInputLen);
            const speed = pose.isRiding
              ? (isSprinting ? SPEEDER_BOOST : SPEEDER_CRUISE) * boostMul
              : (isSprinting ? SPRINT_SPEED : WALK_SPEED) * boostMul;

            const sinY = Math.sin(pose.yaw);
            const cosY = Math.cos(pose.yaw);
            targetVx = (-sinY * normF + cosY * normR) * speed;
            targetVz = (-cosY * normF - sinY * normR) * speed;
          }

          // Smooth velocity damping (butter-smooth start, turn, and stop)
          const accelRate = pose.isRiding ? 6.5 : MOVE_ACCEL;
          const decelRate = pose.isRiding ? 3.8 : MOVE_DECEL;
          const rate = Math.hypot(targetVx, targetVz) > 0.01 ? accelRate : decelRate;
          pose.vx = THREE.MathUtils.damp(pose.vx, targetVx, rate, dt);
          pose.vz = THREE.MathUtils.damp(pose.vz, targetVz, rate, dt);
          if (Math.hypot(pose.vx, pose.vz) < 0.02) {
            pose.vx = 0;
            pose.vz = 0;
          }

          const speedNow = Math.hypot(pose.vx, pose.vz);
          if (speedNow > 0) {
            const totalDx = pose.vx * dt;
            const totalDz = pose.vz * dt;
            const subSteps = Math.max(1, Math.ceil(Math.max(Math.abs(totalDx), Math.abs(totalDz)) / 0.18));
            const stepDx = totalDx / subSteps;
            const stepDz = totalDz / subSteps;
            let blockedX = false;
            let blockedZ = false;

            for (let s = 0; s < subSteps; s++) {
              if (!blockedX) {
                const nextX = THREE.MathUtils.clamp(pose.x + stepDx, -112, 112);
                if (
                  walkableHeightAt(nextX, pose.z) > -0.25 &&
                  !collidesWithWall(nextX, pose.z, pose.y, wallColliders)
                ) {
                  pose.x = nextX;
                } else {
                  blockedX = true;
                  pose.vx = 0;
                }
              }
              if (!blockedZ) {
                const nextZ = THREE.MathUtils.clamp(pose.z + stepDz, -112, 134);
                if (
                  walkableHeightAt(pose.x, nextZ) > -0.25 &&
                  !collidesWithWall(pose.x, nextZ, pose.y, wallColliders)
                ) {
                  pose.z = nextZ;
                } else {
                  blockedZ = true;
                  pose.vz = 0;
                }
              }
              if (blockedX && blockedZ) break;
            }
            pushOutOfWalls(pose, wallColliders);
            if (pose.grounded) {
              pose.bobPhase += dt * (speedNow > 10 ? 11.4 : 8.2);
            }
          }

          // Height-aware surface support (lets you stand on parked cars, benches, planters & fountain rim!)
          const groundY = supportHeightAt(pose.x, pose.z, pose.y, wallColliders);
          if (pose.grounded) {
            pose.coyoteTimer = 0.14;
            pose.doubleJumpReady = true;
          } else {
            pose.coyoteTimer = Math.max(0, pose.coyoteTimer - dt);
          }

          if (pose.jumpBuffer > 0) {
            pose.jumpBuffer = Math.max(0, pose.jumpBuffer - dt);
            if (pose.coyoteTimer > 0) {
              pose.vy = (pose.isRiding ? JUMP_VELOCITY * 1.12 : JUMP_VELOCITY) * jumpBoostMul;
              pose.grounded = false;
              pose.coyoteTimer = 0;
              pose.jumpBuffer = 0;
              playJumpSound(mutedRef.current, false);
              if (pose.isRiding) bursts.spawn(pose.x, pose.y + 0.25, pose.z, 0x5be8ff, 12, 3.2);
            } else if (pose.doubleJumpReady) {
              pose.vy = DOUBLE_JUMP_VELOCITY * jumpBoostMul;
              pose.doubleJumpReady = false;
              pose.jumpBuffer = 0;
              playJumpSound(mutedRef.current, true);
              bursts.spawn(pose.x, pose.y + 0.18, pose.z, 0x7ef2ff, 16, 3.6);
            }
          }

          if (!pose.grounded || pose.vy > 0) {
            pose.vy -= GRAVITY * dt;
            pose.y += pose.vy * dt;
            const landY = supportHeightAt(pose.x, pose.z, pose.y, wallColliders);
            if (pose.y <= landY) {
              if (pose.vy < -9.5) {
                bursts.spawn(pose.x, landY + 0.12, pose.z, 0x9ef6ff, 10, 2.5);
              }
              pose.y = landY;
              pose.vy = 0;
              pose.grounded = true;
            }
          } else if (pose.y > groundY + 0.12) {
            // Walked off roof of a car / bench / ledge — start falling smoothly
            pose.grounded = false;
          } else {
            pose.y = THREE.MathUtils.damp(pose.y, groundY, 18, dt);
          }

          // Check Magitech Launch Jump Pads
          for (let i = 0; i < jumpPads.length; i++) {
            const pad = jumpPads[i];
            if (pad.cooldown > 0) {
              pad.cooldown -= dt;
              continue;
            }
            const dPad = Math.hypot(pose.x - pad.x, pose.z - pad.z);
            if (dPad < pad.radius && Math.abs(pose.y - pad.y) < 1.35) {
              pose.vy = pad.boostVy;
              pose.grounded = false;
              pose.doubleJumpReady = true;
              pad.cooldown = 0.55;
              playBoostPadSound(mutedRef.current);
              bursts.spawn(pad.x, pad.y + 0.4, pad.z, 0x5be8ff, 26, 6.2);
            }
          }

          // Sync drivable Hover-Speeder position & cinematic lean physics when mounted
          if (pose.isRiding) {
            speeder.x = pose.x;
            speeder.z = pose.z;
            speeder.y = pose.y + 0.08 + Math.sin(t * 4.5) * 0.05;
            speeder.yaw = THREE.MathUtils.damp(speeder.yaw, pose.yaw + Math.PI, 10, dt);
            speeder.vx = pose.vx;
            speeder.vz = pose.vz;
            const targetRoll = moveRight * -0.18;
            const targetPitch = -moveForward * 0.08 + (pose.vy * 0.015);
            speeder.roll = THREE.MathUtils.damp(speeder.roll, targetRoll, 9, dt);
            speeder.pitch = THREE.MathUtils.damp(speeder.pitch, targetPitch, 9, dt);
            speeder.group.position.set(speeder.x, speeder.y, speeder.z);
            speeder.group.rotation.set(speeder.pitch, speeder.yaw, speeder.roll, 'YXZ');
          }
        }

        // Check Collectible Aether Relic Orbs
        for (let i = 0; i < aetherOrbs.length; i++) {
          const orb = aetherOrbs[i];
          if (orb.collected) continue;
          const dOrb = Math.hypot(orb.x - pose.x, orb.y - (pose.y + 1.0), orb.z - pose.z);
          if (dOrb < (pose.isRiding ? 2.4 : 1.85)) {
            orb.collected = true;
            orb.group.visible = false;
            collectedOrbIds.add(orb.id);
            saveCollectedOrbs(collectedOrbIds);
            pose.comboCount += 1;
            pose.comboTimer = 5.0;
            playOrbCollectSound(mutedRef.current, pose.comboCount);
            bursts.spawn(orb.x, orb.y, orb.z, 0xffd778, 22, 4.8);
            bursts.spawn(orb.x, orb.y, orb.z, 0x5be8ff, 12, 3.8);
            const remaining = aetherOrbs.length - collectedOrbIds.size;
            onGameEventRef.current?.(
              remaining === 0
                ? 'All 18 Aether Relic Orbs collected! Master Explorer!'
                : `Aether Orb collected! (${collectedOrbIds.size}/${aetherOrbs.length})${pose.comboCount > 1 ? ` · ${pose.comboCount}x streak` : ''}`,
              'discovery',
            );
            emitGameState(true);
          }
        }

        // Camera & Local Avatar Pose (handles Walking, Riding, Sitting, VRM Rig, and Harbor Telescope!)
        const speedNow = Math.hypot(pose.vx, pose.vz);
        const isThirdPerson =
          perspectiveRef.current === 'third-person' || Boolean(pose.sittingSpot) || pose.isRiding;

        if (pose.isTelescope) {
          if (localAvatar) localAvatar.root.visible = false;
          if (runtimeVrm) runtimeVrm.root.visible = false;
          smoothCamReady = false;
          camera.position.set(0, 2.85, 133.5);
          camera.lookAt(Math.sin(pose.yaw) * 45, 2.2 - pose.pitch * 18, 220);
        } else if (isThirdPerson) {
          const seatOffset = pose.sittingSpot ? (pose.sittingSpot.seatHeight ?? 0.45) - 0.52 : 0;
          const avatarY = pose.y + (pose.isRiding ? 0.25 : seatOffset);
          const targetLocalRot = pose.sittingSpot
            ? (pose.sittingSpot.yaw ?? 0)
            : pose.yaw + Math.PI;

          if (runtimeVrm) {
            if (localAvatar) localAvatar.root.visible = false;
            runtimeVrm.root.visible = true;
            runtimeVrm.root.position.set(pose.x, avatarY, pose.z);
            let vDiff = targetLocalRot - runtimeVrm.root.rotation.y;
            while (vDiff > Math.PI) vDiff -= Math.PI * 2;
            while (vDiff < -Math.PI) vDiff += Math.PI * 2;
            runtimeVrm.root.rotation.y += vDiff * Math.min(1, dt * 14);
            runtimeVrm.update(dt, t, {
              speed: speedNow,
              grounded: pose.grounded,
              sitting: Boolean(pose.sittingSpot),
              riding: pose.isRiding,
              bobPhase: pose.bobPhase,
            });
          } else if (localAvatar) {
            localAvatar.root.visible = true;
            localAvatar.root.position.set(pose.x, avatarY, pose.z);
            let lDiff = targetLocalRot - localAvatar.root.rotation.y;
            while (lDiff > Math.PI) lDiff -= Math.PI * 2;
            while (lDiff < -Math.PI) lDiff += Math.PI * 2;
            localAvatar.root.rotation.y += lDiff * Math.min(1, dt * 14);

            if (pose.sittingSpot || pose.isRiding) {
              localAvatar.leftLeg.rotation.x = THREE.MathUtils.damp(localAvatar.leftLeg.rotation.x, -1.32, 12, dt);
              localAvatar.rightLeg.rotation.x = THREE.MathUtils.damp(localAvatar.rightLeg.rotation.x, -1.32, 12, dt);
              localAvatar.leftArm.rotation.x = THREE.MathUtils.damp(localAvatar.leftArm.rotation.x, pose.isRiding ? -0.9 : -0.22, 12, dt);
              localAvatar.rightArm.rotation.x = THREE.MathUtils.damp(localAvatar.rightArm.rotation.x, pose.isRiding ? -0.9 : -0.22, 12, dt);
            } else {
              const localSwing = !pose.grounded
                ? 0.42
                : speedNow > 0.35
                  ? Math.sin(pose.bobPhase) * (speedNow > 10 ? 0.62 : 0.44)
                  : 0;
              localAvatar.leftLeg.rotation.x = THREE.MathUtils.damp(localAvatar.leftLeg.rotation.x, localSwing, 12, dt);
              localAvatar.rightLeg.rotation.x = THREE.MathUtils.damp(localAvatar.rightLeg.rotation.x, -localSwing, 12, dt);
              localAvatar.leftArm.rotation.x = THREE.MathUtils.damp(localAvatar.leftArm.rotation.x, -localSwing * 0.85, 12, dt);
              localAvatar.rightArm.rotation.x = THREE.MathUtils.damp(localAvatar.rightArm.rotation.x, localSwing * 0.85, 12, dt);
            }
          }

          const baseDist = pose.isRiding ? 6.8 : pose.sittingSpot ? 4.4 : 5.6;
          const camDist = THREE.MathUtils.clamp(baseDist + camZoomOffset, 3.0, 10.0);
          const pitchLift = THREE.MathUtils.clamp(-pose.pitch * 3.4, -0.8, 3.6);
          const sinY = Math.sin(pose.yaw);
          const cosY = Math.cos(pose.yaw);
          const rawCamX = pose.x + sinY * camDist;
          const rawCamZ = pose.z + cosY * camDist;
          const rawCamGround = walkableHeightAt(rawCamX, rawCamZ);
          const rawCamY = Math.max(rawCamGround + 0.85, pose.y + (pose.sittingSpot ? 2.1 : 2.55) + pitchLift);
          const headY = pose.y + (pose.sittingSpot ? 1.1 : 1.48);
          const clampedCam = clampThirdPersonCamera(
            pose.x,
            headY,
            pose.z,
            rawCamX,
            rawCamY,
            rawCamZ,
            wallColliders,
          );
          if (!smoothCamReady || Math.hypot(pose.x - smoothLookAt.x, pose.z - smoothLookAt.z) > 18) {
            smoothCamPos.set(clampedCam.x, clampedCam.y, clampedCam.z);
            smoothLookAt.set(pose.x, headY, pose.z);
            smoothCamReady = true;
          } else {
            // Pull inward briskly on wall occlusion, otherwise glide smoothly with gentle vertical damping
            const rawDist = Math.hypot(rawCamX - pose.x, rawCamZ - pose.z);
            const clampDist = Math.hypot(clampedCam.x - pose.x, clampedCam.z - pose.z);
            const xzDamp = clampDist < rawDist - 0.15 ? 28 : 16;
            smoothCamPos.x = THREE.MathUtils.damp(smoothCamPos.x, clampedCam.x, xzDamp, dt);
            smoothCamPos.z = THREE.MathUtils.damp(smoothCamPos.z, clampedCam.z, xzDamp, dt);
            smoothCamPos.y = THREE.MathUtils.damp(smoothCamPos.y, clampedCam.y, 9.2, dt);
            smoothLookAt.x = THREE.MathUtils.damp(smoothLookAt.x, pose.x, 20, dt);
            smoothLookAt.z = THREE.MathUtils.damp(smoothLookAt.z, pose.z, 20, dt);
            smoothLookAt.y = THREE.MathUtils.damp(smoothLookAt.y, headY, 10.5, dt);
          }
          camera.position.copy(smoothCamPos);
          camera.lookAt(smoothLookAt);
        } else {
          if (localAvatar) localAvatar.root.visible = false;
          if (runtimeVrm) runtimeVrm.root.visible = false;
          smoothCamReady = false;
          const targetBob =
            pose.grounded && speedNow > 0.4
              ? Math.min(0.06, (speedNow / WALK_SPEED) * 0.05)
              : 0;
          pose.bobAmp = THREE.MathUtils.damp(pose.bobAmp, targetBob, 10, dt);
          const bobOffset = Math.sin(pose.bobPhase) * pose.bobAmp;
          camera.position.set(pose.x, pose.y + EYE_HEIGHT + bobOffset, pose.z);
          _euler.set(pose.pitch, pose.yaw, 0, 'YXZ');
          camera.quaternion.setFromEuler(_euler);
        }

        // Notify parent frequently enough so MapApp handles throttled Firestore writes + instant stop
        if (t - lastPoseReportTime > 0.16) {
          lastPoseReportTime = t;
          onLocalMoveRef.current({ x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw });
        }
        emitGameState(false);

        // Proximity check for nearby item interaction prompt
        let closest: MapItem | null = null;
        let closestDist = 5.6;
        for (const item of itemsRef.current) {
          const dist = Math.hypot(item.x - pose.x, item.z - pose.z);
          if (dist < closestDist) {
            closestDist = dist;
            closest = item;
          }
        }
        const nextNearbyId = closest ? closest.id : null;
        if (nextNearbyId !== lastNearbyId) {
          lastNearbyId = nextNearbyId;
          onNearbyRef.current(closest);
        }

        // Proximity check for Casino interactive tables & slot machines
        let closestCasino: CasinoInteractable | null = null;
        let closestCasinoDist = Infinity;
        for (const zone of casinoInteractables) {
          const dist = Math.hypot(zone.x - pose.x, zone.z - pose.z);
          if (dist < zone.radius && dist < closestCasinoDist) {
            closestCasinoDist = dist;
            closestCasino = zone;
          }
        }
        const nextCasinoId = closestCasino ? closestCasino.id : null;
        if (nextCasinoId !== lastNearbyCasinoId) {
          lastNearbyCasinoId = nextCasinoId;
          onNearbyCasinoRef.current?.(closestCasino);
        }

        // Proximity check for Interactive World Spots (Speeder Mount, Seats, Hyper-Brew, Fountain Wish, Telescope)
        let bestSpot: InteractiveSpot | null = null;
        let bestSpotDist = Infinity;
        if (!pose.isRiding && !pose.sittingSpot && !pose.isTelescope) {
          const dSpeeder = Math.hypot(speeder.x - pose.x, speeder.z - pose.z);
          if (dSpeeder < 3.2) {
            bestSpotDist = dSpeeder;
            bestSpot = {
              id: 'hover_speeder',
              kind: 'speeder_mount',
              label: 'Ride Hover-Speeder',
              x: speeder.x,
              y: speeder.y,
              z: speeder.z,
              radius: 3.2,
            };
          }
          for (let i = 0; i < interactiveSpots.length; i++) {
            const sp = interactiveSpots[i];
            const dist = Math.hypot(sp.x - pose.x, sp.z - pose.z);
            if (dist < sp.radius && dist < bestSpotDist) {
              bestSpotDist = dist;
              bestSpot = sp;
            }
          }
        }
        closestSpotNow = bestSpot;
        const nextSpotId = bestSpot ? bestSpot.id : null;
        if (nextSpotId !== lastNearbySpotId) {
          lastNearbySpotId = nextSpotId;
          onNearbySpotRef.current?.(bestSpot);
        }
      } else {
        // Overview / Placement camera damping
        if (transitionRef.current.active) {
          _targetPos.copy(transitionRef.current.pos);
          _targetLook.copy(transitionRef.current.target);
          const lambda = isSoftwareGl ? 10 : 5.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, lambda, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, lambda, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, lambda, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, lambda, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, lambda, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, lambda, dt);
          if (
            camera.position.distanceTo(_targetPos) < 0.15 &&
            controls.target.distanceTo(_targetLook) < 0.12
          ) {
            transitionRef.current.active = false;
          }
        }
        controls.update();
        if (lastNearbyId !== null) {
          lastNearbyId = null;
          onNearbyRef.current(null);
        }
        if (lastNearbyCasinoId !== null) {
          lastNearbyCasinoId = null;
          onNearbyCasinoRef.current?.(null);
        }
        if (lastNearbySpotId !== null) {
          lastNearbySpotId = null;
          closestSpotNow = null;
          onNearbySpotRef.current?.(null);
        }
      }

      // Animate remote player character avatars with velocity-aware dead reckoning (zero teleporting!)
      const nowPerf = performance.now();
      for (const av of avatarMap.values()) {
        const prevX = av.root.position.x;
        const prevZ = av.root.position.z;
        const ageSec = Math.max(0, Math.min(0.68, (nowPerf - av.lastSnapTime) / 1000));
        const predX = av.targetPos.x + av.vel.x * ageSec;
        const predZ = av.targetPos.z + av.vel.z * ageSec;

        av.root.position.x = THREE.MathUtils.damp(av.root.position.x, predX, 9.5, dt);
        av.root.position.y = THREE.MathUtils.damp(av.root.position.y, av.targetPos.y, 12, dt);
        av.root.position.z = THREE.MathUtils.damp(av.root.position.z, predZ, 9.5, dt);

        // Rotate facing (+Z model faces opposite camera look -Z, so add PI)
        const targetRot = av.targetYaw + Math.PI;
        let diff = targetRot - av.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        av.root.rotation.y += diff * Math.min(1, dt * 10);

        const speedMoved = Math.hypot(av.root.position.x - prevX, av.root.position.z - prevZ) / Math.max(dt, 0.001);
        const swing = speedMoved > 0.35 ? Math.sin(t * (speedMoved > 10 ? 11.4 : 9.2)) * (speedMoved > 10 ? 0.6 : 0.45) : 0;
        av.leftLeg.rotation.x = THREE.MathUtils.damp(av.leftLeg.rotation.x, swing, 11, dt);
        av.rightLeg.rotation.x = THREE.MathUtils.damp(av.rightLeg.rotation.x, -swing, 11, dt);
        av.leftArm.rotation.x = THREE.MathUtils.damp(av.leftArm.rotation.x, -swing * 0.85, 11, dt);
        av.rightArm.rotation.x = THREE.MathUtils.damp(av.rightArm.rotation.x, swing * 0.85, 11, dt);
      }

      // Update GPU blue-hour dusk fireflies, drifting sakura petals, and foliage wind sway
      if (fireflies.points.visible) {
        fireflies.uniforms.uTime.value = t;
      }
      if (petals.points.visible) {
        petals.uniforms.uTime.value = t;
      }
      animeWindUniform.value = t;

      // Update GPU blue-hour sky dome, ocean bay, fountain pool & swaying grass shaders
      skyDome.uniforms.uTime.value = t;
      ocean.uniforms.uTime.value = t;
      fountainWaterUniforms.uTime.value = t;
      grassUniforms.uTime.value = t;

      // Animate jump pads, collectible Aether Orbs, parked Hover-Speeder idle bob, and spark bursts
      for (let i = 0; i < jumpPads.length; i++) {
        const pad = jumpPads[i];
        pad.ring.position.y = 0.42 + ((t * 0.9 + i * 0.4) % 0.68);
        const s = 0.92 + Math.sin(t * 3.0 + i) * 0.08;
        pad.ring.scale.setScalar(s);
      }
      for (let i = 0; i < aetherOrbs.length; i++) {
        const orb = aetherOrbs[i];
        if (orb.collected) continue;
        orb.group.position.y = orb.y + Math.sin(t * 2.4 + orb.phase) * 0.16;
        orb.ringA.rotation.y = t * 1.4 + orb.phase;
        orb.ringB.rotation.z = -t * 1.8 - orb.phase;
        orb.core.rotation.y = t * 2.1;
      }
      if (!playerPoseRef.current.isRiding) {
        speeder.group.position.y = speeder.y + Math.sin(t * 2.8) * 0.05;
      }
      for (let i = 0; i < speeder.thrusters.length; i++) {
        const pulse = 0.92 + Math.sin(t * 6.5 + i * 1.2) * 0.1;
        speeder.thrusters[i].scale.setScalar(pulse);
      }
      bursts.update(dt);

      // Gently drift fountain mist sprites upward & fade cyclically
      for (let m = 0; m < mistSprites.length; m++) {
        const ms = mistSprites[m];
        const cycle = (t * ms.speed + ms.phase) % 2.4;
        const norm = cycle / 2.4;
        const ang = ms.baseAngle + t * 0.14;
        ms.sprite.position.set(
          Math.cos(ang) * (ms.radius + norm * 0.65),
          1.15 + norm * 1.9,
          Math.sin(ang) * (ms.radius + norm * 0.65),
        );
        ms.sprite.material.opacity = Math.sin(norm * Math.PI) * 0.3;
        const s = 1.65 + norm * 1.3;
        ms.sprite.scale.set(s, s * 0.72, 1);
      }

      // Subtle aviation beacon pulse across skyline skyscrapers
      for (let b = 0; b < skylineBeacons.length; b++) {
        const pulse = 0.75 + 0.35 * Math.sin(t * 2.8 + b * 1.3);
        skylineBeacons[b].scale.setScalar(pulse);
      }

      boat.position.y = -2.1 + Math.sin(t * 1.4) * 0.08;
      boat.rotation.z = Math.sin(t * 1.1) * 0.04;
      flag.rotation.y = Math.sin(t * 2.5) * 0.18;
      rouletteWheel.rotation.y = t * 1.2;
      armillarySphere.rotation.y = t * 0.6;
      portalRing.rotation.z = -t * 0.9;
      coreCrystal.rotation.y = t * 0.85;
      coreCrystal.position.y = 6.2 + Math.sin(t * 1.8) * 0.32;
      coreHalo.rotation.z = t * 0.55;
      coreHalo.rotation.x = Math.PI / 3 + Math.sin(t * 0.9) * 0.14;
      coreHalo.position.y = coreCrystal.position.y;
      for (let j = 0; j < fountainJets.length; j++) {
        const pulse = 0.94 + Math.sin(t * 4.2 + j * 0.8) * 0.08;
        fountainJets[j].scale.set(1, pulse, 1);
      }
      for (const sh of shuttles) {
        const ang = t * sh.speed + sh.phase;
        const sx = Math.cos(ang) * sh.radius;
        const sz = Math.sin(ang) * sh.radius;
        sh.mesh.position.set(sx, sh.height + Math.sin(t * 1.2 + sh.phase) * 0.5, sz);
        sh.mesh.rotation.y = -ang;
      }

      // Animate marker beacons & simulate real 3D rigid-body drop physics for grounded objects
      const activeId = selectedRef.current;
      for (let i = 0; i < markerVisuals.length; i++) {
        const mv = markerVisuals[i];
        const isHighlighted = mv.id === activeId || mv.id === hoveredItemId;

        if (mv.isGrounded) {
          if (!mv.settled) {
            mv.physVy -= 19.5 * dt;
            mv.physY += mv.physVy * dt;
            mv.floatPart.rotation.x += mv.physSpinX * dt;
            mv.floatPart.rotation.z += mv.physSpinZ * dt;

            if (mv.physY <= mv.restY) {
              mv.physY = mv.restY;
              if (Math.abs(mv.physVy) > 1.1) {
                mv.physVy = -mv.physVy * 0.34;
                mv.physSpinX *= 0.4;
                mv.physSpinZ *= 0.4;
              } else {
                mv.physVy = 0;
                mv.physSpinX = 0;
                mv.physSpinZ = 0;
                mv.settled = true;
              }
            }
            mv.floatPart.position.y = mv.physY;
          } else {
            mv.floatPart.position.y = THREE.MathUtils.damp(
              mv.floatPart.position.y,
              isHighlighted ? mv.restY + 0.16 : mv.restY,
              10,
              dt,
            );
            mv.floatPart.rotation.x = THREE.MathUtils.damp(
              mv.floatPart.rotation.x,
              mv.restRotX,
              10,
              dt,
            );
            mv.floatPart.rotation.z = THREE.MathUtils.damp(
              mv.floatPart.rotation.z,
              mv.restRotZ,
              10,
              dt,
            );
          }
          const targetScale = isHighlighted ? 1.18 : 1.0;
          mv.ring.scale.setScalar(THREE.MathUtils.damp(mv.ring.scale.x, targetScale, 8, dt));
        } else {
          const spinSpeed = mv.isClaimed ? 0.35 : isHighlighted ? 2.2 : 1.1;
          mv.floatPart.rotation.y = t * spinSpeed + i * 0.7;
          const baseH = mv.isClaimed ? 1.25 : isHighlighted ? 2.0 : 1.65;
          mv.floatPart.position.y = baseH + Math.sin(t * (mv.isClaimed ? 1.2 : 2.3) + i * 1.3) * 0.16;
          const targetScale = isHighlighted ? 1.24 : 1.0;
          mv.ring.scale.setScalar(THREE.MathUtils.damp(mv.ring.scale.x, targetScale, 8, dt));
        }
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('keyup', onKeyUp, { capture: true });
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', onVisibility);
      controls.dispose();
      dom.removeEventListener('pointerdown', handlePointerDown);
      dom.removeEventListener('pointermove', handlePointerMove);
      dom.removeEventListener('pointerup', handlePointerUp);
      dom.removeEventListener('pointercancel', handlePointerUp);
      dom.removeEventListener('wheel', handleWheel);
      dom.removeEventListener('webglcontextlost', handleContextLost);
      window.removeEventListener('resize', handleResize);
      if (composer) composer.dispose();
      envTarget.dispose();
      disposeObjectTree(duskEnvScene);
      shadowTex.dispose();
      githubObjects.dispose();
      polyforkObjects.dispose();
      if (runtimeVrm) {
        runtimeVrm.dispose();
        runtimeVrm = null;
      }
      disposeObjectTree(scene);
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
      if (placeCoordsGetterRef) placeCoordsGetterRef.current = null;
      if (runtimeAssetApiRef) runtimeAssetApiRef.current = null;
      syncMarkersFnRef.current = null;
      syncAvatarsFnRef.current = null;
      syncLocalAvatarFnRef.current = null;
      applyQualityFnRef.current = null;
      pushOutFnRef.current = null;
    };
  }, [joystickRef, jumpTriggerRef, interactTriggerRef, sprintHoldRef, placeCoordsGetterRef, runtimeAssetApiRef]);

  return (
    <div
      ref={mountRef}
      tabIndex={0}
      className="absolute inset-0 h-full w-full focus:outline-none"
      aria-label="First-person interactive 3D island map"
    />
  );
}

export function buildItemCameraGoal(item: MapItem, nonce: number) {
  return {
    position: [item.x + 11, item.y + 10.5, item.z + 13] as [number, number, number],
    target: [item.x, item.y + 1.4, item.z] as [number, number, number],
    nonce,
  };
}

export function buildPresetCameraGoal(preset: CameraPreset, nonce: number) {
  return {
    position: preset.position,
    target: preset.target,
    nonce,
  };
}
