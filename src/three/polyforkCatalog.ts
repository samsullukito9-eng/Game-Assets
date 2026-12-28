// Curated catalog & live search helper for free, zero-download GLB assets hosted on polyfork.dev CDN.
// Every model is loaded directly from https://polyfork.dev/cdn/{id}.glb (CORS-enabled).

export interface PolyforkAssetItem {
  id: string;
  title: string;
  category: 'Anime & Shrine' | 'Nature & Ruins' | 'Magitech & Glow' | 'Town & Props';
  triangles: number;
  defaultHeight: number;
  glbUrl: string;
}

export const CURATED_POLYFORK_ASSETS: PolyforkAssetItem[] = [
  {
    id: 'torii-gate-402f30',
    title: 'Torii Gate',
    category: 'Anime & Shrine',
    triangles: 440,
    defaultHeight: 4.4,
    glbUrl: 'https://polyfork.dev/cdn/torii-gate-402f30.glb',
  },
  {
    id: 'cherry-blossom-tree-3f7ab7',
    title: 'Cherry Blossom Tree',
    category: 'Anime & Shrine',
    triangles: 619,
    defaultHeight: 5.2,
    glbUrl: 'https://polyfork.dev/cdn/cherry-blossom-tree-3f7ab7.glb',
  },
  {
    id: 'cherry-tree-a710a9',
    title: 'Flowering Cherry Tree',
    category: 'Anime & Shrine',
    triangles: 1448,
    defaultHeight: 5.6,
    glbUrl: 'https://polyfork.dev/cdn/cherry-tree-a710a9.glb',
  },
  {
    id: 'japanese-garden-teahouse-pavilion-c85692',
    title: 'Japanese Garden Teahouse',
    category: 'Anime & Shrine',
    triangles: 3858,
    defaultHeight: 5.0,
    glbUrl: 'https://polyfork.dev/cdn/japanese-garden-teahouse-pavilion-c85692.glb',
  },
  {
    id: 'temple-bell-pavilion-d71264',
    title: 'Temple Bell Pavilion',
    category: 'Anime & Shrine',
    triangles: 3784,
    defaultHeight: 4.8,
    glbUrl: 'https://polyfork.dev/cdn/temple-bell-pavilion-d71264.glb',
  },
  {
    id: 'arched-foot-bridge-0da34f',
    title: 'Sakura Foot Bridge',
    category: 'Anime & Shrine',
    triangles: 648,
    defaultHeight: 1.8,
    glbUrl: 'https://polyfork.dev/cdn/arched-foot-bridge-0da34f.glb',
  },
  {
    id: 'hachiko-statue-shibuya-66df49',
    title: 'Hachiko Statue (Shibuya)',
    category: 'Town & Props',
    triangles: 1061,
    defaultHeight: 1.6,
    glbUrl: 'https://polyfork.dev/cdn/hachiko-statue-shibuya-66df49.glb',
  },
  {
    id: 'liberdade-suzuranto-street-lamp-dabd2b',
    title: 'Suzuranto Street Lamp',
    category: 'Town & Props',
    triangles: 766,
    defaultHeight: 4.2,
    glbUrl: 'https://polyfork.dev/cdn/liberdade-suzuranto-street-lamp-dabd2b.glb',
  },
  {
    id: 'spirit-lantern-8d1bfc',
    title: 'Spirit Lantern',
    category: 'Magitech & Glow',
    triangles: 732,
    defaultHeight: 1.4,
    glbUrl: 'https://polyfork.dev/cdn/spirit-lantern-8d1bfc.glb',
  },
  {
    id: 'prismatic-crystal-cluster-c56853',
    title: 'Prismatic Crystal Cluster',
    category: 'Magitech & Glow',
    triangles: 576,
    defaultHeight: 2.2,
    glbUrl: 'https://polyfork.dev/cdn/prismatic-crystal-cluster-c56853.glb',
  },
  {
    id: 'crystal-capped-obelisk-d128c5',
    title: 'Crystal-Capped Obelisk',
    category: 'Magitech & Glow',
    triangles: 1288,
    defaultHeight: 3.6,
    glbUrl: 'https://polyfork.dev/cdn/crystal-capped-obelisk-d128c5.glb',
  },
  {
    id: 'portal-60d5e6',
    title: 'Arcane Portal Gate',
    category: 'Magitech & Glow',
    triangles: 2716,
    defaultHeight: 3.8,
    glbUrl: 'https://polyfork.dev/cdn/portal-60d5e6.glb',
  },
  {
    id: 'celestial-beacon-1cea46',
    title: 'Celestial Beacon',
    category: 'Magitech & Glow',
    triangles: 782,
    defaultHeight: 2.6,
    glbUrl: 'https://polyfork.dev/cdn/celestial-beacon-1cea46.glb',
  },
  {
    id: 'divination-orb-115d77',
    title: 'Divination Orb',
    category: 'Magitech & Glow',
    triangles: 688,
    defaultHeight: 1.8,
    glbUrl: 'https://polyfork.dev/cdn/divination-orb-115d77.glb',
  },
  {
    id: 'overgrown-ruin-wall-run-2a7254',
    title: 'Overgrown Ruin Wall',
    category: 'Nature & Ruins',
    triangles: 897,
    defaultHeight: 2.8,
    glbUrl: 'https://polyfork.dev/cdn/overgrown-ruin-wall-run-2a7254.glb',
  },
  {
    id: 'shell-fountain-675959',
    title: 'Shell Fountain',
    category: 'Nature & Ruins',
    triangles: 1416,
    defaultHeight: 2.4,
    glbUrl: 'https://polyfork.dev/cdn/shell-fountain-675959.glb',
  },
  {
    id: 'stone-shell-bench-25a581',
    title: 'Stone Shell Bench',
    category: 'Nature & Ruins',
    triangles: 787,
    defaultHeight: 1.1,
    glbUrl: 'https://polyfork.dev/cdn/stone-shell-bench-25a581.glb',
  },
  {
    id: 'orb-lamp-post-0d4adf',
    title: 'Orb Lamp Post',
    category: 'Town & Props',
    triangles: 1028,
    defaultHeight: 3.8,
    glbUrl: 'https://polyfork.dev/cdn/orb-lamp-post-0d4adf.glb',
  },
];

interface PolyforkApiAsset {
  id: string;
  title?: string;
  class?: string;
  triangles?: number;
  free?: boolean;
  glb?: string;
}

/**
 * Live queries the public Polyfork.dev asset search API (`free` models only).
 */
export async function searchPolyforkCatalog(query: string): Promise<PolyforkAssetItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return CURATED_POLYFORK_ASSETS;
  const res = await fetch(
    `https://polyfork.dev/api/assets?q=${encodeURIComponent(trimmed)}&per_page=24`,
  );
  if (!res.ok) {
    throw new Error(`Polyfork search failed (${res.status})`);
  }
  const json = (await res.json()) as { assets?: PolyforkApiAsset[] };
  const rows = json.assets ?? [];
  return rows
    .filter((a) => a.free !== false && typeof a.id === 'string' && (a.triangles ?? 0) <= 6000)
    .slice(0, 16)
    .map((a) => {
      const cls = a.class ?? 'prop';
      const defaultHeight =
        cls === 'building' ? 5.0 : cls === 'vehicle' ? 2.2 : cls === 'animal' ? 1.5 : 2.2;
      const category: PolyforkAssetItem['category'] =
        cls === 'building'
          ? 'Town & Props'
          : /crystal|portal|magic|orb|beacon|lantern/i.test(a.title ?? '')
            ? 'Magitech & Glow'
            : /tree|ruin|stone|rock|plant|flower/i.test(a.title ?? '')
              ? 'Nature & Ruins'
              : 'Anime & Shrine';
      return {
        id: a.id,
        title: a.title || a.id,
        category,
        triangles: a.triangles ?? 0,
        defaultHeight,
        glbUrl: a.glb || `https://polyfork.dev/cdn/${a.id}.glb`,
      };
    });
}
