// Searchable Cafe Menu & Bar Order Modal for Downtime Cafe
import { useState, useMemo } from 'react';
import { Coffee, CupSoda, Flame, Search, Sparkles, Utensils, Wine, X } from 'lucide-react';

interface CafeMenuItem {
  id: string;
  name: string;
  category: 'Coffee & Tea' | 'Elixirs & Brews' | 'Pastries & Sweets' | 'VIP Specials';
  description: string;
  priceAether: number;
  buff: string;
  polyId?: string; // Polyfork CDN .glb asset ID for 3D item preview
}

const CAFE_MENU_ITEMS: CafeMenuItem[] = [
  {
    id: 'hyper_espresso',
    name: 'Hyper-Brew Aether Espresso',
    category: 'Coffee & Tea',
    description: 'Double-shot espresso infused with resonant Aether crystal vapor. Instantly revives sprinting stamina.',
    priceAether: 1,
    buff: '+25% Sprint Boost for 60s',
    polyId: 'spirit-lantern-8d1bfc',
  },
  {
    id: 'matcha_latte',
    name: 'Sakura Blossom Matcha Latte',
    category: 'Coffee & Tea',
    description: 'Ceremonial green tea layered with steamed oat milk and edible crystal sakura petal dust.',
    priceAether: 1,
    buff: 'Calming focus aura & double jump float',
    polyId: 'cherry-blossom-tree-3f7ab7',
  },
  {
    id: 'stellar_mocha',
    name: 'Stellar Dark Chocolate Mocha',
    category: 'Coffee & Tea',
    description: 'Rich dark obsidian cocoa with torched marshmallow foam and edible gold leaf flecks.',
    priceAether: 2,
    buff: '+10 Aether Orb discovery radar sweep',
  },
  {
    id: 'crystal_elixir',
    name: 'Prismatic Aether Crystal Elixir',
    category: 'Elixirs & Brews',
    description: 'A glowing effervescent blue brew harvested straight from the Nexus Plaza fountain core.',
    priceAether: 3,
    buff: 'Glows cyan and reveals hidden hint trails',
    polyId: 'prismatic-crystal-cluster-c56853',
  },
  {
    id: 'moonlit_brew',
    name: 'Moonlit Twilight Herbal Brew',
    category: 'Elixirs & Brews',
    description: 'Brewed with night-blooming silver lotus and honey from the outer park groves.',
    priceAether: 2,
    buff: 'Smooth twilight vision filter',
  },
  {
    id: 'sakura_mochi',
    name: 'Sakura Mochi & Red Bean Daifuku',
    category: 'Pastries & Sweets',
    description: 'Tender pink mochi wrapped in a salted cherry leaf with sweet azuki bean filling.',
    priceAether: 2,
    buff: 'Instant health & stamina recovery',
  },
  {
    id: 'obsidian_tart',
    name: 'Obsidian Berry Velvet Tart',
    category: 'Pastries & Sweets',
    description: 'Buttery cocoa crust filled with tart wild blackberries and edible crystal shards.',
    priceAether: 3,
    buff: '+50XP & gourmet chef streak',
  },
  {
    id: 'vip_ambrosia',
    name: 'Archon VIP Ambrosia Cocktail',
    category: 'VIP Specials',
    description: 'Only served to Master Explorers who have unlocked the 2F VIP Lounge and Omnipresent Door.',
    priceAether: 5,
    buff: 'Unlocks VIP Lounge elevator & special portal resonance',
    polyId: 'portal-60d5e6',
  },
];

interface CafeMenuModalProps {
  open: boolean;
  orbsCollected: number;
  onClose: () => void;
  onOrderDrink: (item: CafeMenuItem) => void;
}

export function CafeMenuModal({ open, orbsCollected, onClose, onOrderDrink }: CafeMenuModalProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [orderedItemName, setOrderedItemName] = useState<string | null>(null);

  const categories = ['All', 'Coffee & Tea', 'Elixirs & Brews', 'Pastries & Sweets', 'VIP Specials'];

  const filteredItems = useMemo(() => {
    const q = query.toLowerCase().trim();
    return CAFE_MENU_ITEMS.filter((item) => {
      const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.buff.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [query, selectedCategory]);

  if (!open) return null;

  const handleOrder = (item: CafeMenuItem) => {
    setOrderedItemName(item.name);
    onOrderDrink(item);
    window.setTimeout(() => {
      setOrderedItemName(null);
    }, 3000);
  };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cafe-menu-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#18211D]/15 bg-[#FAF8F3] text-[#18211D] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#18211D]/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F7B55]/15 text-[#0F7B55]">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <h2 id="cafe-menu-title" className="font-display text-lg font-bold">
                Downtime Cafe Menu & Bar
              </h2>
              <p className="text-xs text-[#4C5852]">
                Order artisan Aether brews, elixirs & pastries · {orbsCollected} Aether Orbs available
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#4C5852] hover:bg-[#18211D]/8 hover:text-[#18211D]"
            aria-label="Close Cafe Menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Category Tabs */}
        <div className="space-y-3 border-b border-[#18211D]/10 bg-white/60 px-6 py-3.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D6B64]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search drinks, pastries, or buff effects (e.g. espresso, stamina)..."
              className="w-full rounded-xl border border-[#18211D]/15 bg-[#FAF8F3] py-2 pl-9 pr-3 text-xs text-[#18211D] placeholder:text-[#738079] focus:border-[#0F7B55] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-[#0F7B55] text-white shadow-sm'
                    : 'border border-[#18211D]/12 bg-[#FAF8F3] text-[#3D4742] hover:bg-[#18211D]/6'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Items List */}
        <div className="flex-1 space-y-3 overflow-y-auto px-6 py-4">
          {orderedItemName && (
            <div className="rounded-xl border border-[#0F7B55]/30 bg-[#0F7B55]/10 p-3 text-center text-xs font-semibold text-[#0F7B55]">
              Barista served <span className="underline">{orderedItemName}</span>! Enjoy your boost!
            </div>
          )}

          {filteredItems.length === 0 ? (
            <div className="py-12 text-center">
              <Utensils className="mx-auto h-8 w-8 text-[#738079]" />
              <p className="mt-2 text-sm font-medium text-[#4C5852]">No menu items found</p>
              <p className="text-xs text-[#738079]">Try searching for "espresso", "latte", or "pastry".</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-[#18211D]/12 bg-white p-4 shadow-sm transition-all hover:border-[#0F7B55]/40 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-semibold text-[#18211D]">{item.name}</h3>
                      <span className="rounded-md bg-[#FAF8F3] px-2 py-0.5 text-[11px] font-semibold text-[#B86B1A] tabular-nums shrink-0">
                        {item.priceAether} Orb{item.priceAether > 1 ? 's' : ''}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#4C5852] line-clamp-2">{item.description}</p>
                    <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[#0F7B55]">
                      <Sparkles className="h-3 w-3" />
                      <span>{item.buff}</span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#18211D]/8 pt-3">
                    <span className="text-[11px] font-semibold text-[#738079]">{item.category}</span>
                    <button
                      type="button"
                      onClick={() => handleOrder(item)}
                      className="flex items-center gap-1 rounded-lg bg-[#0F7B55] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B6243]"
                    >
                      <CupSoda className="h-3.5 w-3.5" />
                      <span>Order Drink</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
