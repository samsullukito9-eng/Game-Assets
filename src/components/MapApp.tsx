import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Armchair,
  ArrowUp,
  Bike,
  ChevronDown,
  ChevronUp,
  Coffee,
  Compass,
  Eye,
  Gauge,
  Gem,
  Hand,
  Layers,
  List,
  LogIn,
  LogOut,
  Map as MapIcon,
  MapPin,
  Plus,
  ScrollText,
  Shirt,
  Spade,
  Sparkles,
  Telescope,
  User as UserIcon,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { buildPreviewMapItems } from '../data/starterItems';
import { auth, signInWithGoogle, signOutUser } from '../lib/firebase';
import { playDiscoverSound, playPlacePinSound, playSelectSound } from '../lib/mapSound';
import {
  claimMapItemFirst,
  clearPlayerPresence,
  createMapItem,
  deleteMapItem,
  publishPlayerPresence,
  resetAllClaimedItems,
  sanitizeExplorerName,
  seedStarterItems,
  subscribeDiscoveryLogs,
  subscribeMapItems,
  subscribePlayerPresence,
  updateMapItem,
  type UpsertMapItemInput,
} from '../services/mapService';
import { animeStyleUniform } from '../three/animeShader';
import type { PolyforkAssetItem } from '../three/polyforkCatalog';
import { CAMERA_PRESETS } from '../three/terrain';
import {
  DEFAULT_APPEARANCE,
  OWNER_EMAIL,
  decodeAppearance,
  encodeAppearance,
  type CasinoGameType,
  type CasinoInteractable,
  type DiscoveryLog,
  type ExplorerProfile,
  type MapCoords,
  type MapItem,
  type MapItemColor,
  type PlayerPresence,
  type QualityPreset,
  type ViewMode,
} from '../types/map';
import { AssetsWorldModal, type RuntimeAssetApi, type RuntimePropInfo } from './AssetsWorldModal';
import { CasinoModal } from './CasinoModal';
import { CharacterCustomizeModal } from './CharacterCustomizeModal';
import { DiscoveryLogDrawer } from './DiscoveryLogDrawer';
import { EntryNameModal } from './EntryNameModal';
import {
  buildItemCameraGoal,
  buildPresetCameraGoal,
  InteractiveMap3D,
  type ActiveGameState,
  type JoystickState,
} from './InteractiveMap3D';
import type { InteractiveSpot } from '../three/interactiveWorld';
import { ItemDetailCard } from './ItemDetailCard';
import { ItemsListDrawer } from './ItemsListDrawer';
import { LandscapeGuard } from './LandscapeGuard';
import { CafeMenuModal } from './CafeMenuModal';
import { OmnipresentDoorModal } from './OmnipresentDoorModal';
import { OwnerItemModal } from './OwnerItemModal';
import { VirtualJoystick } from './VirtualJoystick';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'discovery' | 'info' | 'error';
}

const PROFILE_STORAGE_KEY = 'riddlewright_explorer_profile_v1';
const QUALITY_STORAGE_KEY = 'vanguard_quality_preset_v1';
const PRESENCE_STALE_MS = 120_000;

function loadStoredQuality(): QualityPreset {
  try {
    const raw = localStorage.getItem(QUALITY_STORAGE_KEY);
    if (raw === 'fast' || raw === 'balanced' || raw === 'high') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'balanced';
}

function loadStoredProfile(): ExplorerProfile | null {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ExplorerProfile>;
    if (typeof parsed.displayName !== 'string' || parsed.displayName.trim().length < 2) {
      return null;
    }
    const validColors: MapItemColor[] = ['amber', 'emerald', 'crimson', 'cobalt', 'violet'];
    return {
      displayName: sanitizeExplorerName(parsed.displayName),
      color: validColors.includes(parsed.color as MapItemColor)
        ? (parsed.color as MapItemColor)
        : 'amber',
      appearance: parsed.appearance
        ? decodeAppearance(encodeAppearance(parsed.appearance))
        : { ...DEFAULT_APPEARANCE },
    };
  } catch {
    return null;
  }
}

export function MapApp() {
  const stored = useMemo(() => loadStoredProfile(), []);
  const [profile, setProfile] = useState<ExplorerProfile>(
    stored ?? { displayName: '', color: 'amber', appearance: { ...DEFAULT_APPEARANCE } },
  );
  const [nameModalOpen, setNameModalOpen] = useState<boolean>(stored === null);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [cameraPerspective, setCameraPerspective] = useState<'first-person' | 'third-person'>('third-person');
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>(() => loadStoredQuality());
  const [sprintLocked, setSprintLocked] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [liveItems, setLiveItems] = useState<MapItem[]>([]);
  const [itemsLoaded, setItemsLoaded] = useState(false);
  const [logs, setLogs] = useState<DiscoveryLog[]>([]);
  const [allPlayers, setAllPlayers] = useState<PlayerPresence[]>([]);

  const [viewMode, setViewMode] = useState<ViewMode>('first-person');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [nearbyItem, setNearbyItem] = useState<MapItem | null>(null);
  const [nearbyCasino, setNearbyCasino] = useState<CasinoInteractable | null>(null);
  const [nearbySpot, setNearbySpot] = useState<InteractiveSpot | null>(null);
  const [gameState, setGameState] = useState<ActiveGameState>({
    isSitting: false,
    sittingLabel: null,
    isRiding: false,
    isLookingTelescope: false,
    boostSecondsLeft: 0,
    orbsCollected: 0,
    orbsTotal: 18,
    speedMps: 0,
  });
  const [casinoOpen, setCasinoOpen] = useState<CasinoGameType | null>(null);
  const [portalOpen, setPortalOpen] = useState<boolean>(false);
  const [cafeMenuOpen, setCafeMenuOpen] = useState<boolean>(false);
  const [activePresetId, setActivePresetId] = useState<string>('overview');

  const [cameraGoal, setCameraGoal] = useState<{
    position: [number, number, number];
    target: [number, number, number];
    nonce: number;
  } | null>(null);
  const [teleportGoal, setTeleportGoal] = useState<{
    x: number;
    z: number;
    yaw?: number;
    nonce: number;
  } | null>(null);
  const goalNonceRef = useRef(0);

  // Input mode for auto-hiding mobile virtual joystick when WASD is pressed
  const joystickRef = useRef<JoystickState>({ x: 0, y: 0 });
  const jumpTriggerRef = useRef<number>(0);
  const interactTriggerRef = useRef<number>(0);
  const sprintHoldRef = useRef<boolean>(false);
  const placeCoordsGetterRef = useRef<(() => MapCoords) | null>(null);
  const runtimeAssetApiRef = useRef<RuntimeAssetApi | null>(null);
  const [assetsOpen, setAssetsOpen] = useState(false);
  const [activeVrmName, setActiveVrmName] = useState<string | null>(null);
  const [placedProps, setPlacedProps] = useState<RuntimePropInfo[]>([]);
  const [animeShadingMode, setAnimeShadingMode] = useState<'vibrant' | 'soft'>('vibrant');
  const [showJoystick, setShowJoystick] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  });

  useEffect(() => {
    sprintHoldRef.current = sprintLocked;
  }, [sprintLocked]);

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [muted, setMuted] = useState(false);

  // Owner placement & editing state
  const [placementMode, setPlacementMode] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MapItem | null>(null);
  const [pickedCoords, setPickedCoords] = useState<MapCoords | null>(null);
  const [savingItem, setSavingItem] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<MapItem | null>(null);
  const [confirmResetClaims, setConfirmResetClaims] = useState(false);
  const [resettingClaims, setResettingClaims] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const seenLogIdsRef = useRef<Set<string> | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const mutedRef = useRef(muted);
  const lastPresenceWriteRef = useRef<{
    time: number;
    x: number;
    z: number;
    yaw: number;
    wasMoving: boolean;
  }>({
    time: 0,
    x: 999,
    z: 999,
    yaw: 999,
    wasMoving: false,
  });
  const localPoseRef = useRef({ x: 0, y: 1.28, z: 16.5, yaw: 0 });

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const isOwner = useMemo(() => {
    return Boolean(user && user.emailVerified && user.email === OWNER_EMAIL);
  }, [user]);

  const previewItems = useMemo(() => buildPreviewMapItems(), []);
  const items = useMemo(() => {
    if (liveItems.length > 0) return liveItems;
    if (itemsLoaded) return previewItems;
    return [];
  }, [liveItems, itemsLoaded, previewItems]);

  const usingPreviewPins = itemsLoaded && liveItems.length === 0;

  // Map every itemId to its VERY FIRST claimer log entry (earliest createdAtMs)
  const claimsByItemId = useMemo(() => {
    const map = new Map<string, DiscoveryLog>();
    for (const log of logs) {
      const existing = map.get(log.itemId);
      if (!existing || log.createdAtMs < existing.createdAtMs) {
        map.set(log.itemId, log);
      }
    }
    return map;
  }, [logs]);

  const claimedItemIds = useMemo(() => new Set(claimsByItemId.keys()), [claimsByItemId]);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedItemId) ?? null,
    [items, selectedItemId],
  );

  // Filter active remote players (seen within last 2 minutes, excluding self)
  const remotePlayers = useMemo(() => {
    const cutoff = Date.now() - PRESENCE_STALE_MS;
    return allPlayers.filter(
      (p) => p.updatedAtMs >= cutoff && (!user || p.uid !== user.uid),
    );
  }, [allPlayers, user]);

  const activePlayerCount = remotePlayers.length + (nameModalOpen ? 0 : 1);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: `${Date.now()}`, text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  const handleGameEvent = useCallback(
    (message: string, tone: 'discovery' | 'info' = 'info') => {
      showToast(message, tone);
    },
    [showToast],
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Re-show mobile joystick automatically on touch input
  useEffect(() => {
    const onTouch = () => {
      setShowJoystick(true);
    };
    window.addEventListener('touchstart', onTouch, { passive: true });
    return () => window.removeEventListener('touchstart', onTouch);
  }, []);

  const handleKeyboardInput = useCallback(() => {
    // Auto-hide mobile virtual joystick the moment player uses WASD / Arrow keys
    setShowJoystick(false);
    joystickRef.current.x = 0;
    joystickRef.current.y = 0;
  }, []);

  // Auth listener
  useEffect(() => {
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
    });
  }, []);

  // Live Firestore subscriptions
  useEffect(() => {
    return subscribeMapItems(
      (nextItems) => {
        setLiveItems(nextItems);
        setItemsLoaded(true);
      },
      (err) => {
        setItemsLoaded(true);
        showToast(
          err.message.includes('Quota')
            ? 'Daily database limit reached.'
            : 'Could not load map pins.',
          'error',
        );
      },
    );
  }, [showToast]);

  useEffect(() => {
    return subscribeDiscoveryLogs(
      (nextLogs) => {
        setLogs(nextLogs);
        if (seenLogIdsRef.current === null) {
          seenLogIdsRef.current = new Set(nextLogs.map((l) => l.id));
          return;
        }
        const currentIds = new Set(nextLogs.map((l) => l.id));
        const newEntries = nextLogs.filter((l) => !seenLogIdsRef.current?.has(l.id));
        // Replace seen set with current IDs so reset/re-claimed items notify again
        seenLogIdsRef.current = currentIds;
        if (newEntries.length > 0) {
          const newest = newEntries[0];
          showToast(
            `${newest.finderName} claimed ${newest.itemTitle} first!`,
            'discovery',
          );
          playDiscoverSound(mutedRef.current);
        }
      },
      () => {
        // Logged via handleFirestoreError
      },
    );
  }, [showToast]);

  useEffect(() => {
    return subscribePlayerPresence(setAllPlayers);
  }, []);

  // Smooth throttled live presence sync (550ms while moving + immediate stop write for zero blinking!)
  const pushPresence = useCallback(
    (pose: { x: number; y: number; z: number; yaw: number }, force = false) => {
      localPoseRef.current = pose;
      if (!user || !user.emailVerified || nameModalOpen || profile.displayName.length < 2) {
        return;
      }
      const now = Date.now();
      const prev = lastPresenceWriteRef.current;
      const moved = Math.hypot(pose.x - prev.x, pose.z - prev.z);
      const turned = Math.abs(pose.yaw - prev.yaw);
      const isMoving = moved > 0.12 || turned > 0.08;
      const shouldWrite =
        force ||
        (isMoving && now - prev.time >= 550) ||
        (!isMoving && prev.wasMoving) ||
        now - prev.time >= 18000;
      if (!shouldWrite) {
        return;
      }
      lastPresenceWriteRef.current = {
        time: now,
        x: pose.x,
        z: pose.z,
        yaw: pose.yaw,
        wasMoving: isMoving,
      };
      void publishPlayerPresence({
        displayName: profile.displayName,
        color: profile.color,
        style: encodeAppearance(profile.appearance),
        ...pose,
      });
    },
    [user, nameModalOpen, profile],
  );

  const handleLocalMove = useCallback(
    (pose: { x: number; y: number; z: number; yaw: number }) => {
      pushPresence(pose);
    },
    [pushPresence],
  );

  // Immediately publish presence when entering the world or signing in
  useEffect(() => {
    if (user && !nameModalOpen && profile.displayName.length >= 2) {
      pushPresence(localPoseRef.current, true);
    }
  }, [user, nameModalOpen, profile, pushPresence]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const key = e.key.toLowerCase();
      if (key === 'h') {
        setDockCollapsed((prev) => !prev);
      } else if (key === 'v') {
        setCameraPerspective((prev) => (prev === 'first-person' ? 'third-person' : 'first-person'));
      } else if (e.key === 'Escape') {
        setPlacementMode(false);
        setSelectedItemId(null);
        setCasinoOpen(null);
        setPortalOpen(false);
        setCustomizeOpen(false);
      } else if (key === 'e') {
        if (gameState.isSitting || gameState.isRiding || gameState.isLookingTelescope) {
          interactTriggerRef.current += 1;
        } else if (nearbyCasino && !casinoOpen && !portalOpen && !customizeOpen) {
          if (nearbyCasino.game === 'portal') {
            setPortalOpen(true);
          } else {
            setCasinoOpen(nearbyCasino.game);
          }
        } else if (nearbySpot && !casinoOpen && !portalOpen && !customizeOpen) {
          interactTriggerRef.current += 1;
        } else if (nearbyItem) {
          setSelectedItemId(nearbyItem.id);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    nearbyItem,
    nearbyCasino,
    nearbySpot,
    gameState.isSitting,
    gameState.isRiding,
    gameState.isLookingTelescope,
    casinoOpen,
    portalOpen,
    customizeOpen,
    claimsByItemId,
  ]);

  const handleEnterWorld = useCallback(
    (nextProfile: ExplorerProfile) => {
      const normalized: ExplorerProfile = {
        ...nextProfile,
        appearance: nextProfile.appearance ?? profile.appearance ?? { ...DEFAULT_APPEARANCE },
      };
      setProfile(normalized);
      setNameModalOpen(false);
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(normalized));
      } catch {
        // Ignore storage errors
      }
      if (user) {
        void publishPlayerPresence({
          displayName: normalized.displayName,
          color: normalized.color,
          style: encodeAppearance(normalized.appearance),
          ...localPoseRef.current,
        });
      }
      showToast(`Exploring as ${normalized.displayName}`, 'info');
    },
    [user, profile.appearance, showToast],
  );

  const handleSaveCustomize = useCallback(
    (nextProfile: ExplorerProfile) => {
      setProfile(nextProfile);
      setCustomizeOpen(false);
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile));
      } catch {
        // Ignore storage errors
      }
      if (user && user.emailVerified && nextProfile.displayName.length >= 2) {
        void publishPlayerPresence({
          displayName: nextProfile.displayName,
          color: nextProfile.color,
          style: encodeAppearance(nextProfile.appearance),
          ...localPoseRef.current,
        });
      }
      showToast('Character look saved.', 'info');
    },
    [user, showToast],
  );

  const handleCycleQuality = useCallback(() => {
    setQualityPreset((prev) => {
      const next: QualityPreset = prev === 'high' ? 'balanced' : prev === 'balanced' ? 'fast' : 'high';
      try {
        localStorage.setItem(QUALITY_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors
      }
      showToast(`Graphics: ${next === 'high' ? 'High (Bloom + Shadows)' : next === 'balanced' ? 'Balanced' : 'Fast'}`, 'info');
      return next;
    });
  }, [showToast]);

  const handleSignIn = useCallback(async () => {
    try {
      await signInWithGoogle();
    } catch {
      showToast('Sign-in was cancelled or blocked.', 'error');
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    setPlacementMode(false);
    setEditorOpen(false);
    await clearPlayerPresence();
    await signOutUser();
    showToast('Signed out.', 'info');
  }, [showToast]);

  const handleSelectItem = useCallback(
    (item: MapItem) => {
      setSelectedItemId(item.id);
      setListOpen(false);
      setLogOpen(false);
      setEditorOpen(false);
      goalNonceRef.current += 1;
      if (viewMode === 'overview') {
        setCameraGoal(buildItemCameraGoal(item, goalNonceRef.current));
      } else {
        // Move player right near the marker facing it so jumping from the drawer works naturally
        setTeleportGoal({
          x: item.x,
          z: item.z + 4.2,
          yaw: 0,
          nonce: goalNonceRef.current,
        });
      }
      playSelectSound(muted);
    },
    [muted, viewMode],
  );

  const handleSelectPreset = useCallback(
    (presetId: string) => {
      const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setActivePresetId(presetId);
      goalNonceRef.current += 1;
      if (viewMode === 'overview') {
        setCameraGoal(buildPresetCameraGoal(preset, goalNonceRef.current));
      } else if (presetId === 'plaza') {
        setTeleportGoal({ x: 0, z: 16.5, yaw: 0, nonce: goalNonceRef.current });
      } else if (presetId === 'cafe') {
        setTeleportGoal({ x: 52.5, z: -8, yaw: -Math.PI / 2, nonce: goalNonceRef.current });
      } else if (presetId === 'houses') {
        setTeleportGoal({ x: -45.5, z: 14, yaw: Math.PI / 2, nonce: goalNonceRef.current });
      } else if (presetId === 'spires') {
        setTeleportGoal({ x: 0, z: -64, yaw: 0, nonce: goalNonceRef.current });
      } else if (presetId === 'park') {
        setTeleportGoal({ x: 0, z: 98, yaw: Math.PI, nonce: goalNonceRef.current });
      } else {
        setTeleportGoal({ x: 0, z: 16.5, yaw: 0, nonce: goalNonceRef.current });
      }
      playSelectSound(muted);
    },
    [muted, viewMode],
  );

  const handlePortalTeleport = useCallback(
    (dest: { x: number; z: number; yaw?: number; label: string }) => {
      goalNonceRef.current += 1;
      setViewMode('first-person');
      setSelectedItemId(null);
      setTeleportGoal({
        x: dest.x,
        z: dest.z,
        yaw: dest.yaw,
        nonce: goalNonceRef.current,
      });
      playSelectSound(muted);
      showToast(`Warped via Omnipresent Door to ${dest.label}`, 'info');
    },
    [muted, showToast],
  );

  const handleClaimItem = useCallback(
    async (item: MapItem) => {
      if (item.isPreview) return;
      const existingClaim = claimsByItemId.get(item.id);
      if (existingClaim) {
        showToast(`Already claimed by ${existingClaim.finderName}.`, 'info');
        return;
      }
      if (!user) {
        try {
          await signInWithGoogle();
        } catch {
          showToast('Sign in with Google to claim this item.', 'error');
        }
        return;
      }
      setClaimingId(item.id);
      try {
        const res = await claimMapItemFirst(item, profile.displayName || 'Explorer');
        if (res.ok) {
          playDiscoverSound(muted);
          showToast(`You claimed ${item.title} first!`, 'discovery');
        } else {
          showToast(`Too late — ${res.alreadyClaimedBy} claimed it first.`, 'info');
        }
      } catch {
        showToast('Could not claim this item right now.', 'error');
      } finally {
        setClaimingId(null);
      }
    },
    [user, claimsByItemId, profile.displayName, muted, showToast],
  );

  const handleStartAdd = useCallback(() => {
    if (!isOwner) return;
    setEditingItem(null);
    setSelectedItemId(null);
    setLogOpen(false);
    setListOpen(false);
    setEditorOpen(false);
    setEditorError(null);
    setPlacementMode(true);
  }, [isOwner]);

  const handlePlaceInFront = useCallback(() => {
    if (!isOwner) return;
    const coords = placeCoordsGetterRef.current?.();
    if (!coords) return;
    setPickedCoords(coords);
    setPlacementMode(false);
    setEditorOpen(true);
    playPlacePinSound(muted);
  }, [isOwner, muted]);

  const handlePickedCoords = useCallback(
    (coords: MapCoords) => {
      setPickedCoords(coords);
      setPlacementMode(false);
      setEditorOpen(true);
      playPlacePinSound(muted);
    },
    [muted],
  );

  const handleSaveItem = useCallback(
    async (input: UpsertMapItemInput, editingId: string | null) => {
      setSavingItem(true);
      setEditorError(null);
      try {
        if (editingId) {
          await updateMapItem(editingId, input);
          showToast(`Updated "${input.title}"`, 'info');
        } else {
          const newId = await createMapItem(input);
          setSelectedItemId(newId);
          showToast(`Added "${input.title}" to the live map`, 'discovery');
        }
        setEditorOpen(false);
        setEditingItem(null);
        setPickedCoords(null);
      } catch (err) {
        setEditorError(err instanceof Error ? err.message : 'Unable to save marker.');
      } finally {
        setSavingItem(false);
      }
    },
    [showToast],
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!confirmDeleteItem) return;
    try {
      await deleteMapItem(confirmDeleteItem.id);
      if (selectedItemId === confirmDeleteItem.id) setSelectedItemId(null);
      showToast(`Removed "${confirmDeleteItem.title}"`, 'info');
    } catch {
      showToast('Failed to delete marker.', 'error');
    } finally {
      setConfirmDeleteItem(null);
    }
  }, [confirmDeleteItem, selectedItemId, showToast]);

  const handleSeedStarterPins = useCallback(async () => {
    if (!isOwner || seeding) return;
    setSeeding(true);
    try {
      const count = await seedStarterItems();
      showToast(`Published ${count} starter items & hints online.`, 'discovery');
    } catch {
      showToast('Failed to publish starter pins.', 'error');
    } finally {
      setSeeding(false);
    }
  }, [isOwner, seeding, showToast]);

  const handleConfirmResetClaims = useCallback(async () => {
    if (!isOwner || resettingClaims) return;
    setResettingClaims(true);
    try {
      const count = await resetAllClaimedItems();
      seenLogIdsRef.current = new Set();
      showToast(
        count > 0
          ? `Reset ${count} claimed ${count === 1 ? 'item' : 'items'}. All markers are available again.`
          : 'No claimed items to reset.',
        'info',
      );
    } catch {
      showToast('Failed to reset claimed items.', 'error');
    } finally {
      setResettingClaims(false);
      setConfirmResetClaims(false);
    }
  }, [isOwner, resettingClaims, showToast]);

  const handleJumpToLogItem = useCallback(
    (itemId: string) => {
      const item = items.find((i) => i.id === itemId);
      if (item) handleSelectItem(item);
    },
    [items, handleSelectItem],
  );

  const handleEditItem = useCallback((item: MapItem) => {
    setEditingItem(item);
    setPickedCoords(null);
    setEditorError(null);
    setLogOpen(false);
    setListOpen(false);
    setEditorOpen(true);
  }, []);

  const handleUploadVrm = useCallback(
    async (file: File) => {
      const api = runtimeAssetApiRef.current;
      if (!api) return;
      const loadedName = await api.loadVrmFile(file);
      setActiveVrmName(loadedName);
      showToast(`Loaded character "${loadedName}"`, 'discovery');
    },
    [showToast],
  );

  const handleResetVrm = useCallback(() => {
    runtimeAssetApiRef.current?.clearVrm();
    setActiveVrmName(null);
    showToast('Restored built-in Stylized Explorer avatar', 'info');
  }, [showToast]);

  const handleUploadProp = useCallback(
    async (file: File, heightMeters: number) => {
      const api = runtimeAssetApiRef.current;
      if (!api) return;
      const info = await api.addGlbPropFile(file, heightMeters);
      setPlacedProps((prev) => [...prev, info]);
      showToast(`Placed prop "${info.name}" ahead of you`, 'discovery');
    },
    [showToast],
  );

  const handleSpawnPolyforkAsset = useCallback(
    async (asset: PolyforkAssetItem, overrideHeight?: number) => {
      const api = runtimeAssetApiRef.current;
      if (!api) return;
      const h = overrideHeight ?? asset.defaultHeight;
      const info = await api.addGlbPropUrl(asset.glbUrl, asset.title, h);
      setPlacedProps((prev) => [...prev, info]);
      showToast(`Spawned "${asset.title}" from polyfork.dev`, 'discovery');
    },
    [showToast],
  );

  const handleRemoveProp = useCallback((id: string) => {
    runtimeAssetApiRef.current?.removeGlbProp(id);
    setPlacedProps((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearProps = useCallback(() => {
    runtimeAssetApiRef.current?.clearGlbProps();
    setPlacedProps([]);
    showToast('Cleared imported scene props', 'info');
  }, [showToast]);

  const handleChangeAnimeShading = useCallback((mode: 'vibrant' | 'soft') => {
    setAnimeShadingMode(mode);
    animeStyleUniform.value = mode === 'vibrant' ? 1.0 : 0.45;
  }, []);

  const canMove =
    !nameModalOpen &&
    !customizeOpen &&
    !assetsOpen &&
    !cafeMenuOpen &&
    !editorOpen &&
    !confirmDeleteItem &&
    !confirmResetClaims &&
    !casinoOpen &&
    !portalOpen;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#1D2D44] select-none">
      {/* Landscape orientation reminder for mobile portrait screens */}
      <LandscapeGuard />

      {/* Full-bleed First/Third-Person & Overhead 3D Open-World Viewport */}
      <InteractiveMap3D
        items={items}
        claimedItemIds={claimedItemIds}
        selectedItemId={selectedItemId}
        remotePlayers={remotePlayers}
        localProfile={profile}
        cameraPerspective={cameraPerspective}
        qualityPreset={qualityPreset}
        muted={muted}
        viewMode={viewMode}
        placementMode={placementMode}
        controlsEnabled={canMove}
        joystickRef={joystickRef}
        jumpTriggerRef={jumpTriggerRef}
        interactTriggerRef={interactTriggerRef}
        sprintHoldRef={sprintHoldRef}
        placeCoordsGetterRef={placeCoordsGetterRef}
        runtimeAssetApiRef={runtimeAssetApiRef}
        cameraGoal={cameraGoal}
        teleportGoal={teleportGoal}
        onSelectItem={handleSelectItem}
        onPickCoords={handlePickedCoords}
        onLocalMove={handleLocalMove}
        onNearbyItemChange={setNearbyItem}
        onNearbyCasinoChange={setNearbyCasino}
        onNearbySpotChange={setNearbySpot}
        onGameStateChange={setGameState}
        onGameEvent={handleGameEvent}
        onKeyboardInput={handleKeyboardInput}
      />

      {/* Subtle First-Person Center Reticle */}
      {viewMode === 'first-person' &&
        cameraPerspective === 'first-person' &&
        !nameModalOpen &&
        !customizeOpen &&
        !placementMode && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed left-1/2 top-1/2 z-10 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 ring-1 ring-[#18211D]/45"
          />
        )}

      {/* Custom Display Name Gate (hides email from everyone) */}
      <EntryNameModal
        open={nameModalOpen}
        initialProfile={profile}
        isSignedIn={Boolean(user)}
        onSignIn={() => void handleSignIn()}
        onEnter={handleEnterWorld}
      />

      {/* Top Bar Overlay */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-4 py-3">
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-[#18211D]/12 bg-[#FAF8F3]/92 px-3.5 py-2 shadow-sm">
          <span className="font-display text-base font-semibold tracking-tight text-[#18211D] whitespace-nowrap shrink-0 sm:text-lg">
            Vanguard Map
          </span>
          <span className="hidden h-4 w-px bg-[#18211D]/15 sm:inline-block" aria-hidden="true" />
          <span className="hidden items-center gap-1.5 text-xs font-medium text-[#4C5852] sm:flex tabular-nums">
            <Users className="h-3.5 w-3.5" />
            <span>{activePlayerCount} online</span>
          </span>
          <span className="h-4 w-px bg-[#18211D]/15" aria-hidden="true" />
          <span
            className="flex items-center gap-1 text-xs font-semibold text-[#0F7B55] tabular-nums whitespace-nowrap shrink-0"
            title="Aether Orbs collected across Vanguard Town"
          >
            <Gem className="h-3.5 w-3.5" />
            <span>
              {gameState.orbsCollected}/{gameState.orbsTotal}
            </span>
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {!nameModalOpen && (
            <button
              type="button"
              onClick={() => {
                setCustomizeOpen(true);
                setAssetsOpen(false);
                setLogOpen(false);
                setListOpen(false);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-[#18211D]/12 bg-[#FAF8F3]/92 px-3 py-2 text-xs font-semibold text-[#18211D] shadow-sm transition-colors hover:bg-[#FAF8F3] whitespace-nowrap shrink-0"
              title="Customize your 3D character"
            >
              <Shirt className="h-3.5 w-3.5 text-[#0F7B55]" />
              <span className="hidden sm:inline">Style</span>
            </button>
          )}

          {!nameModalOpen && (
            <button
              type="button"
              onClick={() => {
                setCafeMenuOpen(true);
                setAssetsOpen(false);
                setCustomizeOpen(false);
                setLogOpen(false);
                setListOpen(false);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-[#18211D]/12 bg-[#FAF8F3]/92 px-3 py-2 text-xs font-semibold text-[#18211D] shadow-sm transition-colors hover:bg-[#FAF8F3] whitespace-nowrap shrink-0"
              title="Open Downtime Cafe Menu & Bar"
            >
              <Coffee className="h-3.5 w-3.5 text-[#0F7B55]" />
              <span className="hidden sm:inline">Cafe Menu</span>
            </button>
          )}

          {!nameModalOpen && (
            <button
              type="button"
              onClick={() => {
                setAssetsOpen((prev) => !prev);
                setCafeMenuOpen(false);
                setCustomizeOpen(false);
                setLogOpen(false);
                setListOpen(false);
                setEditorOpen(false);
              }}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 ${
                assetsOpen
                  ? 'border-[#18211D] bg-[#18211D] text-[#FAF8F3]'
                  : 'border-[#18211D]/12 bg-[#FAF8F3]/92 text-[#18211D] hover:bg-[#FAF8F3]'
              }`}
              title="Assets / World (.vrm avatar & .glb prop loader)"
            >
              <Layers className="h-3.5 w-3.5 text-[#0F7B55]" />
              <span className="hidden sm:inline">Assets / World</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setLogOpen((prev) => !prev);
              setListOpen(false);
              setEditorOpen(false);
            }}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 ${
              logOpen
                ? 'border-[#18211D] bg-[#18211D] text-[#FAF8F3]'
                : 'border-[#18211D]/12 bg-[#FAF8F3]/92 text-[#18211D] hover:bg-[#FAF8F3]'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5" />
            <span className="tabular-nums">Log ({logs.length})</span>
          </button>

          {isOwner && (
            <button
              type="button"
              onClick={handleStartAdd}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white shadow-sm transition-colors whitespace-nowrap shrink-0 ${
                placementMode ? 'bg-[#0F7B55]' : 'bg-[#B86B1A] hover:bg-[#9E5912]'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{placementMode ? 'Placing...' : 'Add Item'}</span>
            </button>
          )}

          {/* Explorer Display Name button (never exposes email) */}
          {!nameModalOpen && (
            <button
              type="button"
              onClick={() => setNameModalOpen(true)}
              className="hidden max-w-[140px] truncate rounded-xl border border-[#18211D]/12 bg-[#FAF8F3]/92 px-3 py-2 text-xs font-semibold text-[#18211D] shadow-sm hover:bg-[#FAF8F3] md:inline-block"
              title="Edit display name"
            >
              {profile.displayName || 'Set name'}
            </button>
          )}

          {user ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex h-8.5 w-8.5 items-center justify-center rounded-xl border border-[#18211D]/12 bg-[#FAF8F3]/92 text-[#4C5852] shadow-sm transition-colors hover:bg-[#FAF8F3] hover:text-[#18211D]"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleSignIn()}
              className="flex items-center gap-1.5 rounded-xl border border-[#18211D]/12 bg-[#FAF8F3]/92 px-3 py-2 text-xs font-semibold text-[#18211D] shadow-sm transition-colors hover:bg-[#FAF8F3] whitespace-nowrap shrink-0"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign in</span>
            </button>
          )}
        </div>
      </header>

      {/* Owner Starter Publish Prompt */}
      {isOwner && usingPreviewPins && !placementMode && !editorOpen && !nameModalOpen && (
        <div className="pointer-events-auto fixed left-1/2 top-16 z-20 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-[#B86B1A]/35 bg-[#FAF8F3]/95 px-4 py-2 text-xs text-[#18211D] shadow-md">
          <span>Previewing 5 starter pins.</span>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedStarterPins()}
            className="flex items-center gap-1 rounded-lg bg-[#B86B1A] px-3 py-1.5 font-semibold text-white hover:bg-[#9E5912] disabled:opacity-55 whitespace-nowrap"
          >
            <MapPin className="h-3 w-3" />
            <span>{seeding ? 'Publishing...' : 'Publish online'}</span>
          </button>
        </div>
      )}

      {/* Placement Mode Guide Strip */}
      {placementMode && (
        <div className="pointer-events-auto fixed left-1/2 top-16 z-30 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-xl border border-[#0F7B55]/35 bg-[#FAF8F3]/96 px-4 py-2 text-xs font-medium text-[#18211D] shadow-md">
          <span>
            {viewMode === 'first-person'
              ? 'Walk anywhere & tap a floor or table — or place right in front of you.'
              : 'Click anywhere on the island to place your item or hint.'}
          </span>
          {viewMode === 'first-person' && (
            <button
              type="button"
              onClick={handlePlaceInFront}
              className="flex items-center gap-1 rounded-md bg-[#0F7B55] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0B6243] whitespace-nowrap"
            >
              <MapPin className="h-3 w-3" />
              <span>Place here</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setPlacementMode(false)}
            className="rounded-md bg-[#18211D]/10 px-2.5 py-1 text-xs font-semibold text-[#18211D] hover:bg-[#18211D]/18"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Live Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`pointer-events-auto fixed left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-lg ${
            placementMode || (isOwner && usingPreviewPins) ? 'top-28' : 'top-16'
          } ${
            toast.tone === 'discovery'
              ? 'border-[#0F7B55]/30 bg-[#0F7B55] text-white'
              : toast.tone === 'error'
                ? 'border-[#C43A3A]/30 bg-[#A12C2C] text-white'
                : 'border-[#18211D]/15 bg-[#18211D] text-[#FAF8F3]'
          }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="opacity-75 hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Active Boost / Hover-Speeder HUD Badge */}
      {viewMode === 'first-person' &&
        !nameModalOpen &&
        (gameState.boostSecondsLeft > 0 || gameState.isRiding) && (
          <div className="pointer-events-none fixed left-4 top-16 z-20 flex flex-col gap-1.5">
            {gameState.isRiding && (
              <div className="flex items-center gap-2 rounded-xl border border-[#5BE3FF]/50 bg-[#0C2636]/92 px-3 py-1.5 text-xs font-semibold text-[#DCF9FF] shadow-md tabular-nums">
                <Bike className="h-3.5 w-3.5 text-[#5BE3FF]" />
                <span>Hover-Speeder · {gameState.speedMps.toFixed(0)} m/s</span>
              </div>
            )}
            {gameState.boostSecondsLeft > 0 && (
              <div className="flex items-center gap-2 rounded-xl border border-[#E8BC58]/60 bg-[#2C200A]/92 px-3 py-1.5 text-xs font-semibold text-[#FDE8B0] shadow-md tabular-nums">
                <Coffee className="h-3.5 w-3.5 text-[#F2C35D]" />
                <span>Hyper-Brew Boost · {Math.ceil(gameState.boostSecondsLeft)}s</span>
              </div>
            )}
          </div>
        )}

      {/* First-Person Proximity & Active State Action Prompt */}
      {viewMode === 'first-person' &&
        !selectedItem &&
        !nameModalOpen &&
        !placementMode &&
        !casinoOpen &&
        !portalOpen &&
        (gameState.isSitting ||
          gameState.isRiding ||
          gameState.isLookingTelescope ||
          nearbyCasino ||
          nearbySpot ||
          nearbyItem) && (
          <div className="pointer-events-none fixed inset-x-0 bottom-24 z-20 flex justify-center px-4">
            {gameState.isSitting ? (
              <button
                type="button"
                onClick={() => {
                  interactTriggerRef.current += 1;
                }}
                className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[#18211D]/20 bg-[#FAF8F3]/95 px-4 py-2.5 text-xs font-semibold text-[#18211D] shadow-lg transition-colors hover:bg-white"
              >
                <Armchair className="h-4 w-4 text-[#0F7B55]" />
                <span>
                  {gameState.sittingLabel ? `${gameState.sittingLabel} · ` : ''}Stand Up (E / Space)
                </span>
              </button>
            ) : gameState.isRiding ? (
              <button
                type="button"
                onClick={() => {
                  interactTriggerRef.current += 1;
                }}
                className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[#6AE8FF]/70 bg-[#0D2536] px-4 py-2.5 text-xs font-semibold text-[#DDFBFF] shadow-lg transition-colors hover:bg-[#143952]"
              >
                <Bike className="h-4 w-4 text-[#7CEBFF]" />
                <span>Dismount Speeder (E) · Jump (Space)</span>
              </button>
            ) : gameState.isLookingTelescope ? (
              <button
                type="button"
                onClick={() => {
                  interactTriggerRef.current += 1;
                }}
                className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[#E8BC58]/60 bg-[#261D0D] px-4 py-2.5 text-xs font-semibold text-[#FCE7B2] shadow-lg transition-colors hover:bg-[#3A2C14]"
              >
                <Telescope className="h-4 w-4 text-[#F0C764]" />
                <span>Exit Telescope (E)</span>
              </button>
            ) : nearbyCasino ? (
              nearbyCasino.game === 'portal' ? (
                <button
                  type="button"
                  onClick={() => setPortalOpen(true)}
                  className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[#6AE8FF]/70 bg-[#0D2536] px-4 py-2.5 text-xs font-semibold text-[#DDFBFF] shadow-lg transition-colors hover:bg-[#143952]"
                >
                  <Sparkles className="h-4 w-4 text-[#7CEBFF]" />
                  <span>{nearbyCasino.label} (E)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setCasinoOpen(nearbyCasino.game as CasinoGameType)}
                  className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[#D4A138]/60 bg-[#0F3326] px-4 py-2.5 text-xs font-semibold text-[#F7E4A6] shadow-lg transition-colors hover:bg-[#164A37]"
                >
                  <Spade className="h-4 w-4 text-[#E8BC58]" />
                  <span>{nearbyCasino.label} (E)</span>
                </button>
              )
            ) : nearbySpot ? (
              <button
                type="button"
                onClick={() => {
                  interactTriggerRef.current += 1;
                }}
                className={`pointer-events-auto flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-lg transition-colors ${
                  nearbySpot.kind === 'speeder_mount'
                    ? 'border-[#6AE8FF]/70 bg-[#0D2536] text-[#DDFBFF] hover:bg-[#143952]'
                    : nearbySpot.kind === 'fountain_wish'
                      ? 'border-[#6AE8FF]/70 bg-[#10293B] text-[#E0F8FF] hover:bg-[#173A54]'
                      : nearbySpot.kind === 'drink_station'
                        ? 'border-[#D4A138]/60 bg-[#2C1F0E] text-[#FDE8B0] hover:bg-[#3F2D14]'
                        : nearbySpot.kind === 'telescope'
                          ? 'border-[#E8BC58]/60 bg-[#261D0D] text-[#FCE7B2] hover:bg-[#3A2C14]'
                          : 'border-[#18211D]/18 bg-[#FAF8F3]/95 text-[#18211D] hover:bg-white'
                }`}
              >
                {nearbySpot.kind === 'speeder_mount' ? (
                  <Bike className="h-4 w-4 text-[#7CEBFF]" />
                ) : nearbySpot.kind === 'drink_station' ? (
                  <Coffee className="h-4 w-4 text-[#F2C35D]" />
                ) : nearbySpot.kind === 'fountain_wish' ? (
                  <Sparkles className="h-4 w-4 text-[#7CEBFF]" />
                ) : nearbySpot.kind === 'telescope' ? (
                  <Telescope className="h-4 w-4 text-[#F0C764]" />
                ) : (
                  <Armchair className="h-4 w-4 text-[#0F7B55]" />
                )}
                <span>{nearbySpot.label} (E)</span>
              </button>
            ) : nearbyItem ? (
              <button
                type="button"
                onClick={() => setSelectedItemId(nearbyItem.id)}
                className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[#18211D]/18 bg-[#FAF8F3]/95 px-4 py-2.5 text-xs font-semibold text-[#18211D] shadow-lg transition-colors hover:bg-white"
              >
                <Compass className="h-4 w-4 text-[#B86B1A]" />
                <span>
                  {claimsByItemId.has(nearbyItem.id)
                    ? `Inspect ${nearbyItem.title} (Claimed)`
                    : `Inspect ${nearbyItem.title} (E)`}
                </span>
              </button>
            ) : null}
          </div>
        )}

      {/* Selected Marker Inspection Card */}
      {selectedItem && !editorOpen && !placementMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-20 flex justify-center px-4">
          <ItemDetailCard
            item={selectedItem}
            claimLog={claimsByItemId.get(selectedItem.id) ?? null}
            currentUid={user?.uid ?? null}
            isOwner={isOwner}
            isSignedIn={Boolean(user)}
            isSaving={claimingId === selectedItem.id}
            onClaim={(it) => void handleClaimItem(it)}
            onEdit={handleEditItem}
            onDelete={(it) => setConfirmDeleteItem(it)}
            onClose={() => setSelectedItemId(null)}
          />
        </div>
      )}

      {/* Auto-Hiding Mobile Virtual Joystick (disappears automatically when using WASD) */}
      <VirtualJoystick
        visible={showJoystick && viewMode === 'first-person' && canMove}
        joystickRef={joystickRef}
      />

      {/* Interact, Sprint & Jump Action Controls (accessible on both touch & desktop in Walk View) */}
      {viewMode === 'first-person' && canMove && (
        <div className="pointer-events-none fixed bottom-24 right-4 z-20 flex flex-col items-end gap-2.5">
          {(gameState.isSitting ||
            gameState.isRiding ||
            gameState.isLookingTelescope ||
            nearbyCasino ||
            nearbySpot ||
            nearbyItem) && (
            <button
              type="button"
              onClick={() => {
                if (gameState.isSitting || gameState.isRiding || gameState.isLookingTelescope) {
                  interactTriggerRef.current += 1;
                } else if (nearbyCasino) {
                  if (nearbyCasino.game === 'portal') {
                    setPortalOpen(true);
                  } else {
                    setCasinoOpen(nearbyCasino.game as CasinoGameType);
                  }
                } else if (nearbySpot) {
                  interactTriggerRef.current += 1;
                } else if (nearbyItem) {
                  setSelectedItemId(nearbyItem.id);
                }
              }}
              aria-label="Interact"
              title="Interact (E)"
              className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#6AE8FF]/70 bg-[#0D2536]/95 text-[#DDFBFF] shadow-lg active:scale-95 transition-transform hover:bg-[#143952]"
            >
              <Hand className="h-5 w-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSprintLocked((prev) => !prev)}
            aria-pressed={sprintLocked}
            aria-label={sprintLocked ? 'Stop sprinting' : 'Toggle sprint'}
            title="Sprint (Shift)"
            className={`pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full border shadow-lg transition-colors ${
              sprintLocked
                ? 'border-[#5BE3FF] bg-[#0D4E6B] text-[#E6FAFF]'
                : 'border-[#18211D]/18 bg-[#FAF8F3]/92 text-[#18211D] hover:bg-white'
            }`}
          >
            <Zap className="h-5 w-5" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              jumpTriggerRef.current += 1;
            }}
            aria-label="Jump"
            title="Jump (Space)"
            className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#18211D]/20 bg-[#18211D]/92 text-[#FAF8F3] shadow-lg active:scale-95 transition-transform hover:bg-[#26342F]"
          >
            <ArrowUp className="h-6 w-6" />
          </button>
        </div>
      )}

      {/* Side Drawers */}
      <ItemsListDrawer
        open={listOpen}
        items={items}
        claimsByItemId={claimsByItemId}
        selectedItemId={selectedItemId}
        onSelect={handleSelectItem}
        onClose={() => setListOpen(false)}
      />

      <DiscoveryLogDrawer
        open={logOpen}
        logs={logs}
        isOwner={isOwner}
        isResetting={resettingClaims}
        onResetClaims={() => setConfirmResetClaims(true)}
        onClose={() => setLogOpen(false)}
        onJumpToItem={handleJumpToLogItem}
      />

      <OwnerItemModal
        open={editorOpen}
        editingItem={editingItem}
        pickedCoords={pickedCoords}
        isSaving={savingItem}
        error={editorError}
        onStartPickOnMap={() => {
          setEditorOpen(false);
          setPlacementMode(true);
        }}
        onSave={handleSaveItem}
        onClose={() => {
          setEditorOpen(false);
          setEditingItem(null);
          setPickedCoords(null);
        }}
      />

      {/* Downtime Cafe Casino Multiplayer Modal */}
      <CasinoModal
        open={casinoOpen !== null}
        initialGame={casinoOpen ?? 'blackjack'}
        profile={profile}
        currentUid={user?.uid ?? null}
        isSignedIn={Boolean(user)}
        onSignIn={() => void handleSignIn()}
        onClose={() => setCasinoOpen(null)}
      />

      {/* Downtime Cafe Menu & Bar Modal */}
      <CafeMenuModal
        open={cafeMenuOpen}
        orbsCollected={gameState.orbsCollected}
        onClose={() => setCafeMenuOpen(false)}
        onOrderDrink={(item) => {
          showToast(`Ordered "${item.name}"! ${item.buff}`, 'discovery');
        }}
      />

      {/* Downtime Cafe Omnipresent Door Portal Modal */}
      <OmnipresentDoorModal
        open={portalOpen}
        items={items}
        claimedItemIds={claimedItemIds}
        onTeleport={handlePortalTeleport}
        onClose={() => setPortalOpen(false)}
      />

      {/* Live 3D Character Customizer Modal */}
      <CharacterCustomizeModal
        open={customizeOpen}
        profile={profile}
        onSave={handleSaveCustomize}
        onClose={() => setCustomizeOpen(false)}
      />

      {/* Runtime .vrm & .glb Asset Importer / World Shader Modal */}
      <AssetsWorldModal
        open={assetsOpen}
        activeVrmName={activeVrmName}
        placedProps={placedProps}
        animeShadingMode={animeShadingMode}
        onChangeAnimeShading={handleChangeAnimeShading}
        onUploadVrm={handleUploadVrm}
        onResetVrm={handleResetVrm}
        onUploadProp={handleUploadProp}
        onSpawnPolyforkAsset={handleSpawnPolyforkAsset}
        onRemoveProp={handleRemoveProp}
        onClearProps={handleClearProps}
        onClose={() => setAssetsOpen(false)}
      />

      {/* Delete Confirmation Modal */}
      {confirmDeleteItem && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-sm rounded-xl border border-[#18211D]/15 bg-[#FAF8F3] p-5 text-[#18211D] shadow-xl">
            <h3 className="font-display text-lg font-semibold">Remove marker?</h3>
            <p className="mt-1.5 text-sm text-[#4C5852]">
              This removes <span className="font-semibold text-[#18211D]">{confirmDeleteItem.title}</span> from the live map. Permanent discovery logs remain untouched.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteItem(null)}
                className="rounded-lg border border-[#18211D]/20 px-4 py-2 text-xs font-semibold text-[#18211D] hover:bg-[#18211D]/6"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="rounded-lg bg-[#B83232] px-4 py-2 text-xs font-semibold text-white hover:bg-[#962626]"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset All Claims Confirmation Modal */}
      {confirmResetClaims && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <div className="w-full max-w-sm rounded-xl border border-[#18211D]/15 bg-[#FAF8F3] p-5 text-[#18211D] shadow-xl">
            <h3 className="font-display text-lg font-semibold">Reset all claimed items?</h3>
            <p className="mt-1.5 text-sm text-[#4C5852]">
              This clears all <span className="font-semibold text-[#18211D] tabular-nums">{logs.length}</span> discovery log records so every item and hint on the island can be found and claimed again.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={resettingClaims}
                onClick={() => setConfirmResetClaims(false)}
                className="rounded-lg border border-[#18211D]/20 px-4 py-2 text-xs font-semibold text-[#18211D] hover:bg-[#18211D]/6 disabled:opacity-55"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resettingClaims}
                onClick={() => void handleConfirmResetClaims()}
                className="rounded-lg bg-[#B83232] px-4 py-2 text-xs font-semibold text-white hover:bg-[#962626] disabled:opacity-55"
              >
                {resettingClaims ? 'Resetting...' : 'Reset all'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex flex-col items-center px-3">
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          className="pointer-events-auto mb-1 flex items-center gap-1 rounded-t-lg border border-b-0 border-[#18211D]/12 bg-[#FAF8F3]/92 px-3 py-1 text-[11px] font-semibold text-[#3D4742] shadow-sm transition-colors hover:bg-[#FAF8F3]"
          title="Toggle controls (H)"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <nav
            aria-label="Map controls"
            className="pointer-events-auto flex max-w-[min(920px,96vw)] items-center gap-1.5 overflow-x-auto rounded-xl border border-[#18211D]/14 bg-[#FAF8F3]/94 px-3 py-2 shadow-[0_14px_34px_-12px_rgba(12,26,22,0.3)]"
          >
            {/* View Mode Toggle: First Person vs Overhead */}
            <button
              type="button"
              onClick={() =>
                setViewMode((prev) => (prev === 'first-person' ? 'overview' : 'first-person'))
              }
              className="flex items-center gap-1.5 rounded-lg bg-[#18211D] px-2.5 py-1.5 text-xs font-semibold text-[#FAF8F3] transition-colors hover:bg-[#293630] whitespace-nowrap shrink-0"
            >
              {viewMode === 'first-person' ? (
                <>
                  <MapIcon className="h-3.5 w-3.5" />
                  <span>Map View</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Walk View</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setListOpen((prev) => !prev);
                setLogOpen(false);
              }}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                listOpen ? 'bg-[#B86B1A] text-white' : 'text-[#18211D] hover:bg-[#18211D]/8'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                {claimedItemIds.size}/{items.length}
              </span>
            </button>

            <span className="h-5 w-px shrink-0 bg-[#18211D]/15" aria-hidden="true" />

            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activePresetId === preset.id
                    ? 'bg-[#B86B1A] text-white'
                    : 'text-[#3D4742] hover:bg-[#18211D]/8 hover:text-[#18211D]'
                }`}
              >
                {preset.label}
              </button>
            ))}

            <span className="h-5 w-px shrink-0 bg-[#18211D]/15" aria-hidden="true" />

            <button
              type="button"
              onClick={() =>
                setCameraPerspective((prev) =>
                  prev === 'first-person' ? 'third-person' : 'first-person',
                )
              }
              title="Switch camera perspective (V)"
              className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                cameraPerspective === 'third-person'
                  ? 'bg-[#0F7B55] text-white'
                  : 'text-[#18211D] hover:bg-[#18211D]/8'
              }`}
            >
              <UserIcon className="h-3.5 w-3.5" />
              <span>{cameraPerspective === 'third-person' ? '3P' : '1P'}</span>
            </button>

            <button
              type="button"
              onClick={handleCycleQuality}
              title="Cycle graphics quality"
              className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#18211D] transition-colors hover:bg-[#18211D]/8 whitespace-nowrap shrink-0"
            >
              <Gauge className="h-3.5 w-3.5 text-[#0F7B55]" />
              <span className="capitalize">{qualityPreset}</span>
            </button>

            <button
              type="button"
              onClick={() => setMuted((prev) => !prev)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#4C5852] transition-colors hover:bg-[#18211D]/8 hover:text-[#18211D]"
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              title={muted ? 'Unmute sound' : 'Mute sound'}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
