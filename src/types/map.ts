export type MapItemType = 'item' | 'hint';

export type MapItemColor = 'amber' | 'emerald' | 'crimson' | 'cobalt' | 'violet';

export type MapItemShape = 'crystal' | 'lantern' | 'paper' | 'key' | 'scroll' | 'chest';

export type PlacementStyle = 'grounded' | 'floating';

export const MARKER_SHAPES: { id: MapItemShape; label: string }[] = [
  { id: 'paper', label: 'Paper' },
  { id: 'key', label: 'Key' },
  { id: 'scroll', label: 'Scroll' },
  { id: 'chest', label: 'Chest' },
  { id: 'crystal', label: 'Crystal' },
  { id: 'lantern', label: 'Lantern' },
];

export function resolveMarkerShape(type: MapItemType, shape?: MapItemShape): MapItemShape {
  if (shape) return shape;
  return type === 'hint' ? 'lantern' : 'crystal';
}

export interface MapItem {
  id: string;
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
  visibility: 'public';
  createdBy: string;
  createdAtMs: number;
  updatedAtMs: number;
  isPreview?: boolean;
}

export type CasinoGameType = 'blackjack' | 'hilo' | 'slots';

export type CasinoCardSuit = 'S' | 'H' | 'D' | 'C';

export interface PlayingCard {
  rank: string; // 'A','2'..'10','J','Q','K'
  suit: CasinoCardSuit;
}

export interface CasinoSeat {
  uid: string;
  name: string;
  color: MapItemColor;
  bet: number;
  hand: PlayingCard[];
  status: 'waiting' | 'playing' | 'stood' | 'busted' | 'blackjack' | 'won' | 'lost' | 'push';
  guess?: 'higher' | 'lower' | null;
  chipsDelta?: number;
  payout?: number;
  joinedAtMs: number;
}

export interface CasinoTableState {
  id: 'blackjack_main' | 'card_duel_main';
  game: 'blackjack' | 'hilo';
  phase: 'betting' | 'players' | 'dealer' | 'finished';
  dealerUid: string | null;
  dealerName: string | null;
  dealerColor: MapItemColor | null;
  dealerHand: PlayingCard[];
  dealerHidden: boolean;
  seats: CasinoSeat[];
  activeSeatIndex: number;
  deck: PlayingCard[];
  roundNumber: number;
  message: string;
  visibility: 'public';
  updatedAtMs: number;
}

export interface CasinoInteractable {
  id: 'blackjack_main' | 'card_duel_main' | 'slots_row' | 'omnipresent_door';
  game: CasinoGameType | 'portal';
  label: string;
  x: number;
  z: number;
  radius: number;
}

export interface PortalDestination {
  id: string;
  name: string;
  district: string;
  x: number;
  z: number;
  yaw: number;
}

export interface DiscoveryLog {
  id: string;
  itemId: string;
  itemTitle: string;
  itemType: MapItemType;
  landmark: string;
  uid: string;
  finderName: string;
  visibility: 'public';
  createdAtMs: number;
}

export type HairStyle = 'adventurer' | 'bob' | 'ponytail' | 'twin' | 'knight';
export type HairColor = 'espresso' | 'midnight' | 'silver' | 'auburn' | 'gold' | 'teal';
export type HatStyle = 'explorer' | 'beret' | 'crown' | 'hood' | 'none';
export type CapeStyle = 'traveler' | 'royal' | 'scarf' | 'none';
export type GemColor = 'cyan' | 'gold' | 'rose' | 'emerald' | 'violet';
export type QualityPreset = 'fast' | 'balanced' | 'high';

export interface AvatarAppearance {
  hairStyle: HairStyle;
  hairColor: HairColor;
  hatStyle: HatStyle;
  capeStyle: CapeStyle;
  gemColor: GemColor;
}

export const DEFAULT_APPEARANCE: AvatarAppearance = {
  hairStyle: 'adventurer',
  hairColor: 'espresso',
  hatStyle: 'explorer',
  capeStyle: 'traveler',
  gemColor: 'cyan',
};

export const HAIR_STYLE_OPTIONS: { id: HairStyle; label: string }[] = [
  { id: 'adventurer', label: 'Swept' },
  { id: 'bob', label: 'Bob Cut' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'twin', label: 'Twin Tails' },
  { id: 'knight', label: 'Layered' },
];

export const HAIR_COLOR_MAP: Record<HairColor, { label: string; hex: string; num: number }> = {
  espresso: { label: 'Espresso', hex: '#3B2C2A', num: 0x3b2c2a },
  midnight: { label: 'Midnight', hex: '#263459', num: 0x263459 },
  silver: { label: 'Silver', hex: '#CBD4E0', num: 0xcbd4e0 },
  auburn: { label: 'Auburn', hex: '#9A3F2B', num: 0x9a3f2b },
  gold: { label: 'Champagne', hex: '#D9B166', num: 0xd9b166 },
  teal: { label: 'Jade', hex: '#2F7D7B', num: 0x2f7d7b },
};

export const HAT_STYLE_OPTIONS: { id: HatStyle; label: string }[] = [
  { id: 'explorer', label: 'Brim Hat' },
  { id: 'beret', label: 'Beret' },
  { id: 'crown', label: 'Halo Crown' },
  { id: 'hood', label: 'Travel Hood' },
  { id: 'none', label: 'None' },
];

export const CAPE_STYLE_OPTIONS: { id: CapeStyle; label: string }[] = [
  { id: 'traveler', label: 'Short Cape' },
  { id: 'royal', label: 'Long Cloak' },
  { id: 'scarf', label: 'Scarf' },
  { id: 'none', label: 'None' },
];

export const GEM_COLOR_MAP: Record<GemColor, { label: string; hex: string; num: number }> = {
  cyan: { label: 'Anemo Cyan', hex: '#44E5FF', num: 0x44e5ff },
  gold: { label: 'Geo Gold', hex: '#F7C948', num: 0xf7c948 },
  rose: { label: 'Pyro Rose', hex: '#FF6B7F', num: 0xff6b7f },
  emerald: { label: 'Dendro', hex: '#4BE08E', num: 0x4be08e },
  violet: { label: 'Electro', hex: '#B478FF', num: 0xb478ff },
};

export function encodeAppearance(a?: Partial<AvatarAppearance>): string {
  const hs = a?.hairStyle && HAIR_STYLE_OPTIONS.some((o) => o.id === a.hairStyle) ? a.hairStyle : 'adventurer';
  const hc = a?.hairColor && a.hairColor in HAIR_COLOR_MAP ? a.hairColor : 'espresso';
  const ht = a?.hatStyle && HAT_STYLE_OPTIONS.some((o) => o.id === a.hatStyle) ? a.hatStyle : 'explorer';
  const cs = a?.capeStyle && CAPE_STYLE_OPTIONS.some((o) => o.id === a.capeStyle) ? a.capeStyle : 'traveler';
  const gc = a?.gemColor && a.gemColor in GEM_COLOR_MAP ? a.gemColor : 'cyan';
  return `${hs}:${hc}:${ht}:${cs}:${gc}`.slice(0, 64);
}

export function decodeAppearance(raw?: string): AvatarAppearance {
  if (!raw || typeof raw !== 'string') return { ...DEFAULT_APPEARANCE };
  const [hs, hc, ht, cs, gc] = raw.split(':');
  return {
    hairStyle: HAIR_STYLE_OPTIONS.some((o) => o.id === hs) ? (hs as HairStyle) : 'adventurer',
    hairColor: hc && hc in HAIR_COLOR_MAP ? (hc as HairColor) : 'espresso',
    hatStyle: HAT_STYLE_OPTIONS.some((o) => o.id === ht) ? (ht as HatStyle) : 'explorer',
    capeStyle: CAPE_STYLE_OPTIONS.some((o) => o.id === cs) ? (cs as CapeStyle) : 'traveler',
    gemColor: gc && gc in GEM_COLOR_MAP ? (gc as GemColor) : 'cyan',
  };
}

export interface PlayerPresence {
  uid: string;
  displayName: string;
  color: MapItemColor;
  style?: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  visibility: 'public';
  updatedAtMs: number;
}

export interface ExplorerProfile {
  displayName: string;
  color: MapItemColor;
  appearance?: AvatarAppearance;
}

export interface MapCoords {
  x: number;
  y: number;
  z: number;
  landmark: string;
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export type ViewMode = 'first-person' | 'overview';

export const OWNER_EMAIL = 'samsullukito9@gmail.com';

export const MARKER_COLOR_MAP: Record<
  MapItemColor,
  { label: string; hex: string; num: number; softBg: string; text: string }
> = {
  amber: {
    label: 'Amber',
    hex: '#D9821E',
    num: 0xd9821e,
    softBg: '#FEF3E2',
    text: '#9A560C',
  },
  emerald: {
    label: 'Emerald',
    hex: '#12855C',
    num: 0x12855c,
    softBg: '#E6F5EE',
    text: '#0C6344',
  },
  crimson: {
    label: 'Crimson',
    hex: '#C43A3A',
    num: 0xc43a3a,
    softBg: '#FDEBEB',
    text: '#942828',
  },
  cobalt: {
    label: 'Cobalt',
    hex: '#2265B8',
    num: 0x2265b8,
    softBg: '#E8F1FC',
    text: '#194A88',
  },
  violet: {
    label: 'Violet',
    hex: '#6E4AC7',
    num: 0x6e4ac7,
    softBg: '#F1ECFB',
    text: '#513399',
  },
};
