import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { STARTER_PINS } from '../data/starterItems';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { walkableHeightAt } from '../three/terrain';
import type {
  DiscoveryLog,
  MapItem,
  MapItemColor,
  MapItemShape,
  MapItemType,
  PlacementStyle,
  PlayerPresence,
} from '../types/map';

const MAP_ITEMS_PATH = 'map_items';
const DISCOVERY_LOGS_PATH = 'discovery_logs';
const MAP_PRESENCE_PATH = 'map_presence';

const VALID_COLORS: MapItemColor[] = ['amber', 'emerald', 'crimson', 'cobalt', 'violet'];
const VALID_SHAPES: MapItemShape[] = ['crystal', 'lantern', 'paper', 'key', 'scroll', 'chest'];

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return Date.now();
}

function clampCoord(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return 0;
  return Number(Math.min(max, Math.max(min, val)).toFixed(2));
}

function sanitizeText(input: string, maxLen: number, fallback: string): string {
  const trimmed = input.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned.length > 0 ? cleaned : `pin_${Date.now()}`;
}

export function sanitizeExplorerName(raw: string | null | undefined): string {
  const trimmed = (raw ?? '').trim().replace(/\s+/g, ' ').slice(0, 24);
  if (trimmed.length >= 2) return trimmed;
  return 'Explorer';
}

export function subscribeMapItems(
  onData: (items: MapItem[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, MAP_ITEMS_PATH),
    where('visibility', '==', 'public'),
    limit(100),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: MapItem[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: String(d.id ?? docSnap.id),
          title: String(d.title ?? 'Untitled'),
          type: d.type === 'hint' ? 'hint' : 'item',
          description: String(d.description ?? ''),
          landmark: String(d.landmark ?? 'Island'),
          color: (VALID_COLORS.includes(d.color) ? d.color : 'amber') as MapItemColor,
          x: Number(d.x ?? 0),
          y: Number(d.y ?? 0),
          z: Number(d.z ?? 0),
          scale:
            typeof d.scale === 'number' && Number.isFinite(d.scale)
              ? clampCoord(d.scale, 0.4, 3.0)
              : 1,
          shape: VALID_SHAPES.includes(d.shape)
            ? (d.shape as MapItemShape)
            : d.type === 'hint'
              ? 'lantern'
              : 'crystal',
          placementStyle:
            d.placementStyle === 'grounded' || d.placementStyle === 'floating'
              ? (d.placementStyle as PlacementStyle)
              : 'floating',
          visibility: 'public',
          createdBy: String(d.createdBy ?? ''),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        });
      });
      items.sort((a, b) => a.createdAtMs - b.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, MAP_ITEMS_PATH);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    },
  );
}

export function subscribeDiscoveryLogs(
  onData: (logs: DiscoveryLog[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, DISCOVERY_LOGS_PATH),
    where('visibility', '==', 'public'),
    limit(100),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const logs: DiscoveryLog[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        logs.push({
          id: String(d.id ?? docSnap.id),
          itemId: String(d.itemId ?? ''),
          itemTitle: String(d.itemTitle ?? 'Unknown'),
          itemType: d.itemType === 'hint' ? 'hint' : 'item',
          landmark: String(d.landmark ?? 'Island'),
          uid: String(d.uid ?? ''),
          finderName: String(d.finderName ?? 'Explorer'),
          visibility: 'public',
          createdAtMs: toMillis(d.createdAt),
        });
      });
      logs.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(logs);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, DISCOVERY_LOGS_PATH);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    },
  );
}

export function subscribePlayerPresence(
  onData: (players: PlayerPresence[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, MAP_PRESENCE_PATH),
    where('visibility', '==', 'public'),
    limit(40),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const players: PlayerPresence[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        players.push({
          uid: String(d.uid ?? docSnap.id),
          displayName: String(d.displayName ?? 'Explorer'),
          color: (VALID_COLORS.includes(d.color) ? d.color : 'cobalt') as MapItemColor,
          style: typeof d.style === 'string' && /^[a-z0-9:_-]{1,64}$/.test(d.style) ? d.style : undefined,
          x: Number(d.x ?? 0),
          y: Number(d.y ?? 4.2),
          z: Number(d.z ?? 0),
          yaw: Number(d.yaw ?? 0),
          visibility: 'public',
          updatedAtMs: toMillis(d.updatedAt),
        });
      });
      onData(players);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, MAP_PRESENCE_PATH);
      } catch {
        // Non-fatal presence error already logged
      }
    },
  );
}

export async function publishPlayerPresence(input: {
  displayName: string;
  color: MapItemColor;
  style?: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  // Normalize yaw into [-PI, PI] to stay comfortably within rule bounds [-10, 10]
  let yaw = input.yaw % (Math.PI * 2);
  if (yaw > Math.PI) yaw -= Math.PI * 2;
  if (yaw < -Math.PI) yaw += Math.PI * 2;

  const cleanStyle =
    input.style && /^[a-z0-9:_-]{1,64}$/.test(input.style)
      ? input.style
      : 'adventurer:espresso:explorer:traveler:cyan';

  try {
    await setDoc(doc(db, MAP_PRESENCE_PATH, user.uid), {
      uid: user.uid,
      displayName: sanitizeExplorerName(input.displayName),
      color: VALID_COLORS.includes(input.color) ? input.color : 'amber',
      style: cleanStyle,
      x: clampCoord(input.x, -150, 150),
      y: clampCoord(input.y, -5, 45),
      z: clampCoord(input.z, -150, 150),
      yaw: Number(yaw.toFixed(3)),
      visibility: 'public',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, `${MAP_PRESENCE_PATH}/${user.uid}`);
    } catch {
      // Silently ignore transient presence errors
    }
  }
}

export async function clearPlayerPresence(): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  try {
    await deleteDoc(doc(db, MAP_PRESENCE_PATH, user.uid));
  } catch {
    // Best-effort cleanup on sign-out
  }
}

export interface UpsertMapItemInput {
  title: string;
  type: MapItemType;
  description: string;
  landmark: string;
  color: MapItemColor;
  x: number;
  y: number;
  z: number;
  scale?: number;
  shape?: MapItemShape;
  placementStyle?: PlacementStyle;
}

export async function createMapItem(input: UpsertMapItemInput): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in as the map owner to add items.');

  const id = sanitizeId(
    `pin_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  );
  const title = sanitizeText(input.title, 64, 'New Marker');
  const description = sanitizeText(input.description, 500, 'Hidden clue placed on the island.');
  const landmark = sanitizeText(input.landmark, 48, 'Coastal Trail');

  if (title.length < 2) throw new Error('Title must be at least 2 characters.');
  if (description.length < 2) throw new Error('Clue text must be at least 2 characters.');

  try {
    await setDoc(doc(db, MAP_ITEMS_PATH, id), {
      id,
      title,
      type: input.type === 'hint' ? 'hint' : 'item',
      description,
      landmark,
      color: input.color,
      x: clampCoord(input.x, -150, 150),
      y: clampCoord(input.y, -5, 45),
      z: clampCoord(input.z, -150, 150),
      scale: clampCoord(input.scale ?? 1, 0.4, 3.0),
      shape:
        input.shape && VALID_SHAPES.includes(input.shape)
          ? input.shape
          : input.type === 'hint'
            ? 'lantern'
            : 'crystal',
      placementStyle: input.placementStyle === 'floating' ? 'floating' : 'grounded',
      visibility: 'public',
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${MAP_ITEMS_PATH}/${id}`);
  }
}

export async function updateMapItem(itemId: string, input: UpsertMapItemInput): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in as the map owner to edit items.');

  const id = sanitizeId(itemId);
  const title = sanitizeText(input.title, 64, 'Marker');
  const description = sanitizeText(input.description, 500, 'Hidden clue placed on the island.');
  const landmark = sanitizeText(input.landmark, 48, 'Coastal Trail');

  if (title.length < 2) throw new Error('Title must be at least 2 characters.');
  if (description.length < 2) throw new Error('Clue text must be at least 2 characters.');

  try {
    await updateDoc(doc(db, MAP_ITEMS_PATH, id), {
      title,
      type: input.type === 'hint' ? 'hint' : 'item',
      description,
      landmark,
      color: input.color,
      x: clampCoord(input.x, -150, 150),
      y: clampCoord(input.y, -5, 45),
      z: clampCoord(input.z, -150, 150),
      scale: clampCoord(input.scale ?? 1, 0.4, 3.0),
      shape:
        input.shape && VALID_SHAPES.includes(input.shape)
          ? input.shape
          : input.type === 'hint'
            ? 'lantern'
            : 'crystal',
      placementStyle: input.placementStyle === 'floating' ? 'floating' : 'grounded',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${MAP_ITEMS_PATH}/${id}`);
  }
}

export async function deleteMapItem(itemId: string): Promise<void> {
  const id = sanitizeId(itemId);
  try {
    await deleteDoc(doc(db, MAP_ITEMS_PATH, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${MAP_ITEMS_PATH}/${id}`);
  }
}

export async function seedStarterItems(): Promise<number> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in as the map owner first.');

  const batch = writeBatch(db);
  for (const pin of STARTER_PINS) {
    const id = sanitizeId(pin.id);
    const ref = doc(db, MAP_ITEMS_PATH, id);
    batch.set(ref, {
      id,
      title: pin.title,
      type: pin.type,
      description: pin.description,
      landmark: pin.landmark,
      color: pin.color,
      x: clampCoord(pin.x, -150, 150),
      y: clampCoord(walkableHeightAt(pin.x, pin.z), -5, 45),
      z: clampCoord(pin.z, -150, 150),
      scale: 1,
      shape: pin.shape,
      placementStyle: 'grounded',
      visibility: 'public',
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return STARTER_PINS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, MAP_ITEMS_PATH);
  }
}

/**
 * Atomic first-claimer-only claim.
 * Doc ID is strictly itemId, backed by Firestore rule `allow update, delete: if false`.
 */
export async function claimMapItemFirst(
  item: MapItem,
  explorerName: string,
): Promise<{ ok: true } | { ok: false; alreadyClaimedBy: string }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in with Google to claim this item.');

  const itemId = sanitizeId(item.id);
  const logRef = doc(db, DISCOVERY_LOGS_PATH, itemId);
  const finderName = sanitizeExplorerName(explorerName);

  try {
    const result = await runTransaction(db, async (tx) => {
      const existingSnap = await tx.get(logRef);
      if (existingSnap.exists()) {
        const data = existingSnap.data();
        return {
          ok: false as const,
          alreadyClaimedBy: String(data.finderName ?? 'another explorer'),
        };
      }
      const rawTitle = sanitizeText(item.title, 64, 'Item');
      const itemTitle = rawTitle.length >= 2 ? rawTitle : 'Item';
      tx.set(logRef, {
        id: itemId,
        itemId,
        itemTitle,
        itemType: item.type === 'hint' ? 'hint' : 'item',
        landmark: sanitizeText(item.landmark, 48, 'Island'),
        uid: user.uid,
        finderName,
        visibility: 'public',
        createdAt: serverTimestamp(),
      });
      return { ok: true as const };
    });
    return result;
  } catch (error) {
    // Only report "already claimed" when the claim document genuinely exists (race condition)
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      try {
        const checkSnap = await getDoc(logRef);
        if (checkSnap.exists()) {
          return {
            ok: false,
            alreadyClaimedBy: String(checkSnap.data().finderName ?? 'another explorer'),
          };
        }
      } catch {
        // Fall through to structured error reporting below
      }
    }
    handleFirestoreError(error, OperationType.CREATE, `${DISCOVERY_LOGS_PATH}/${itemId}`);
  }
}

/**
 * Owner-only reset: deletes all public discovery claim records so items can be claimed again.
 */
export async function resetAllClaimedItems(): Promise<number> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in as the map owner to reset claims.');

  try {
    const q = query(
      collection(db, DISCOVERY_LOGS_PATH),
      where('visibility', '==', 'public'),
      limit(200),
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) return 0;

    const batch = writeBatch(db);
    snapshot.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });
    await batch.commit();
    return snapshot.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, DISCOVERY_LOGS_PATH);
  }
}
