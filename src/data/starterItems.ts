import { walkableHeightAt } from '../three/terrain';
import type { MapItem, MapItemShape } from '../types/map';

export interface StarterPinSeed {
  id: string;
  title: string;
  type: 'item' | 'hint';
  landmark: string;
  color: 'amber' | 'emerald' | 'crimson' | 'cobalt' | 'violet';
  shape: MapItemShape;
  x: number;
  z: number;
  description: string;
}

export const STARTER_PINS: StarterPinSeed[] = [
  {
    id: 'starter_compass_key',
    title: 'Nexus Conduit Key',
    type: 'item',
    landmark: 'Nexus Central Plaza',
    color: 'amber',
    shape: 'key',
    x: 0,
    z: 7.4,
    description:
      'Resting beside the south rim of the Nexus Central Plaza fountain. Head west down the boulevard toward Solis Villa for your next clue.',
  },
  {
    id: 'starter_lighthouse_note',
    title: 'Resident Memo',
    type: 'hint',
    landmark: 'Solis Villa',
    color: 'crimson',
    shape: 'paper',
    x: -53.2,
    z: 14.0,
    description:
      'Found inside Solis Villa near the holo-desk: "A relic sleeps inside the old North Outpost tower below the sky-bridges."',
  },
  {
    id: 'starter_watchtower_spyglass',
    title: 'Skywalk Relic Chest',
    type: 'item',
    landmark: 'North Outpost',
    color: 'cobalt',
    shape: 'chest',
    x: 30.0,
    z: -54.4,
    description:
      'Tucked inside the North Outpost map room. Travel far down East Magitech Avenue to find Downtime Cafe and its casino.',
  },
  {
    id: 'starter_camp_cipher',
    title: 'Cafe Cipher Scroll',
    type: 'hint',
    landmark: 'Downtime Cafe',
    color: 'violet',
    shape: 'scroll',
    x: 63.6,
    z: -5.8,
    description:
      'Placed near the magitech espresso bar inside Downtime Cafe: "Try the Omnipresent Door on the north wall—or visit the Harbor Pier far south."',
  },
  {
    id: 'starter_pier_bottle',
    title: 'Harbor Beacon Lantern',
    type: 'item',
    landmark: 'Harbor Pier',
    color: 'emerald',
    shape: 'lantern',
    x: 0,
    z: 118.0,
    description:
      'Glowing along the South Promenade Pier beside the moored hover-skiff. The map owner can place more items anywhere in walk or map view.',
  },
];

export function buildPreviewMapItems(): MapItem[] {
  const now = Date.now();
  return STARTER_PINS.map((pin) => ({
    id: pin.id,
    title: pin.title,
    type: pin.type,
    description: pin.description,
    landmark: pin.landmark,
    color: pin.color,
    shape: pin.shape,
    placementStyle: 'grounded',
    x: pin.x,
    y: Number(walkableHeightAt(pin.x, pin.z).toFixed(2)),
    z: pin.z,
    visibility: 'public',
    createdBy: 'preview',
    createdAtMs: now,
    updatedAtMs: now,
    isPreview: true,
  }));
}
