import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  Heart,
  Home,
  Palette,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Snowflake,
} from 'lucide-react';
import { useHadeStore } from '../../store/useHadeStore';
import { formatRupiah } from '../../lib/engines';
import { BagModelCode, Product } from '../../types/hade';
import { SpunbondBagIllustration } from '../SpunbondBagIllustration';
import { LeafAccent } from '../HaDeLogo';

interface KatalogViewProps {
  initialModel?: BagModelCode | 'ALL';
  searchQuery: string;
  onOpenDetail: (product: Product) => void;
  onGoHome: () => void;
}

const MODEL_TABS: { code: BagModelCode | 'ALL'; label: string; sub?: string; icon: typeof ShoppingBag }[] = [
  { code: 'ALL', label: 'Semua Produk', icon: ShoppingBag },
  { code: 'HBPA', label: 'HBPA', sub: '(Box Press)', icon: ShoppingBag },
  { code: 'HLS', label: 'HLS', sub: '(Lipat Samping)', icon: ShoppingBag },
  { code: 'OVAL', label: 'Oval', sub: '(D-Cut)', icon: ShoppingBag },
  { code: 'THERMAL', label: 'Thermal Bag', icon: Snowflake },
  { code: 'SABLON', label: 'Custom & Sablon', icon: Palette },
];

const COLOR_FILTERS = [
  { name: 'Hijau', hex: '#13a10e' },
  { name: 'Merah', hex: '#e11d27' },
  { name: 'Biru', hex: '#1d4ed8' },
  { name: 'Kuning', hex: '#fde014' },
  { name: 'Putih', hex: '#ffffff', border: true },
  { name: 'Krem', hex: '#f8e6b5', border: true },
  { name: 'Hitam', hex: '#18181b' },
  { name: 'Ungu', hex: '#7e22ce' },
  { name: 'Navy', hex: '#1e3a5f' },
  { name: 'Marun', hex: '#881337' },
];

export function KatalogView({ initialModel = 'ALL', searchQuery, onOpenDetail, onGoHome }: KatalogViewProps) {
  const { products, wishlist, toggleWishlist, addToCart } = useHadeStore();
  const [selectedModel, setSelectedModel] = useState<BagModelCode | 'ALL'>(initialModel);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedGsms, setSelectedGsms] = useState<number[]>([]);
  const [maxPrice, setMaxPrice] = useState<number>(30000);
  const [sortBy, setSortBy] = useState<'bestseller' | 'price-asc' | 'price-desc' | 'rating'>('bestseller');
  const [showMobileFilter, setShowMobileFilter] = useState(false);

  React.useEffect(() => {
    setSelectedModel(initialModel);
  }, [initialModel]);

  const toggleArr = <T,>(arr: T[], val: T, setter: React.Dispatch<React.SetStateAction<T[]>>) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const resetFilters = () => {
    setSelectedModel('ALL');
    setSelectedSizes([]);
    setSelectedColors([]);
    setSelectedGsms([]);
    setMaxPrice(30000);
    setSortBy('bestseller');
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => {
        if (selectedModel !== 'ALL' && p.model !== selectedModel) return false;
        if (selectedSizes.length > 0 && !selectedSizes.includes(p.sizeGroup)) return false;
        if (selectedColors.length > 0 && !selectedColors.includes(p.color)) return false;
        if (selectedGsms.length > 0 && !selectedGsms.includes(p.gsm)) return false;
        const effPrice = p.promoPrice ?? p.price;
        if (effPrice > maxPrice) return false;
        if (
          q &&
          !(
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.color.toLowerCase().includes(q) ||
            p.size.toLowerCase().includes(q) ||
            p.modelLabel.toLowerCase().includes(q)
          )
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return (a.promoPrice ?? a.price) - (b.promoPrice ?? b.price);
        if (sortBy === 'price-desc') return (b.promoPrice ?? b.price) - (a.promoPrice ?? a.price);
        if (sortBy === 'rating') return b.rating - a.rating;
        return b.soldCount - a.soldCount;
      });
  }, [products, selectedModel, selectedSizes, selectedColors, selectedGsms, maxPrice, searchQuery, sortBy]);

  return (
    <div className="space-y-5 pb-10">
      {/* Banner */}
      <section className="hade-hero-gradient rounded-3xl border border-emerald-200 px-6 py-6 sm:px-9 sm:py-8 relative overflow-hidden">
        <LeafAccent className="absolute top-3 right-8 w-8 h-5 opacity-50" />
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-7 space-y-2">
            <h1 className="text-2xl sm:text-4xl font-extrabold text-neutral-950 leading-tight">
              Katalog Produk
              <br />
              <span className="text-hade-800">HADE INDONESIA</span>
            </h1>
            <p className="text-sm text-neutral-700 max-w-md">
              Lengkap, Berkualitas, dan Siap untuk Kebutuhan Promosi, Bisnis, dan Event Anda.
            </p>
          </div>
          <div className="md:col-span-5 hidden sm:flex items-end justify-center -space-x-6">
            <SpunbondBagIllustration model="HLS" colorHex="#f8fafc" printStyle="hade" size="md" />
            <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" printStyle="hade" size="lg" className="w-36 h-36 z-10" />
            <SpunbondBagIllustration model="HLS" colorHex="#f5deb3" printStyle="hade" size="md" />
          </div>
        </div>
      </section>

      {/* Breadcrumb & Mobile filter trigger */}
      <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-1.5 text-neutral-600 font-medium">
          <button onClick={onGoHome} className="inline-flex items-center gap-1 text-hade-700 hover:underline cursor-pointer">
            <Home className="w-3.5 h-3.5" /> Beranda
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
          <span className="font-bold text-neutral-900">Produk</span>
        </div>
        <button
          onClick={() => setShowMobileFilter((v) => !v)}
          className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-hade-800 font-bold text-xs cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Filter
        </button>
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Sidebar */}
        <aside className={`lg:col-span-3 space-y-4 ${showMobileFilter ? 'block' : 'hidden lg:block'}`}>
          <div className="hade-card rounded-2xl p-4 space-y-2">
            <h3 className="font-extrabold text-sm text-neutral-950 pb-2 border-b border-emerald-100">
              Kategori Produk
            </h3>
            {MODEL_TABS.map((cat) => {
              const count = cat.code === 'ALL' ? products.length : products.filter((p) => p.model === cat.code).length;
              const active = selectedModel === cat.code;
              return (
                <button
                  key={cat.code}
                  onClick={() => setSelectedModel(cat.code)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    active ? 'bg-emerald-100 text-hade-900 border border-hade-300' : 'text-neutral-700 hover:bg-emerald-50'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <cat.icon className={`w-4 h-4 ${active ? 'text-hade-700' : 'text-hade-600'}`} />
                    <span>
                      {cat.label} {cat.sub ? <span className="font-medium text-neutral-500">{cat.sub}</span> : null}
                    </span>
                  </span>
                  <span className="text-[11px] text-neutral-500 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="hade-card rounded-2xl p-4 space-y-4">
            <h3 className="font-extrabold text-sm text-neutral-950 pb-2 border-b border-emerald-100 flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-hade-700" />
              Filter Produk
            </h3>

            {/* Ukuran */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-neutral-800">Ukuran</div>
              {(['S', 'M', 'L', 'XL'] as const).map((sz) => (
                <label key={sz} className="flex items-center justify-between text-xs text-neutral-700 cursor-pointer">
                  <span className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedSizes.includes(sz)}
                      onChange={() => toggleArr(selectedSizes, sz, setSelectedSizes)}
                      className="rounded border-emerald-300 text-hade-700 focus:ring-hade-500"
                    />
                    {sz === 'S'
                      ? 'S (20–25 cm)'
                      : sz === 'M'
                      ? 'M (25–35 cm)'
                      : sz === 'L'
                      ? 'L (30–40 cm)'
                      : 'XL (≥ 35 cm)'}
                  </span>
                  <span className="text-neutral-400 tabular-nums">
                    ({products.filter((p) => p.sizeGroup === sz).length})
                  </span>
                </label>
              ))}
            </div>

            {/* Warna */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-neutral-800">Warna</div>
              <div className="grid grid-cols-5 gap-2">
                {COLOR_FILTERS.map((c) => {
                  const active = selectedColors.includes(c.name);
                  return (
                    <button
                      key={c.name}
                      onClick={() => toggleArr(selectedColors, c.name, setSelectedColors)}
                      title={c.name}
                      style={{ backgroundColor: c.hex }}
                      className={`h-7 rounded-lg transition cursor-pointer ${
                        c.border ? 'border border-neutral-300' : 'border border-black/10'
                      } ${active ? 'ring-2 ring-hade-700 ring-offset-1 scale-105' : 'hover:scale-105'}`}
                      aria-label={`Filter warna ${c.name}`}
                    />
                  );
                })}
              </div>
            </div>

            {/* GSM */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-neutral-800">Ketebalan (GSM)</div>
              {[65, 75].map((g) => (
                <label key={g} className="flex items-center justify-between text-xs text-neutral-700 cursor-pointer">
                  <span className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedGsms.includes(g)}
                      onChange={() => toggleArr(selectedGsms, g, setSelectedGsms)}
                      className="rounded border-emerald-300 text-hade-700 focus:ring-hade-500"
                    />
                    {g} GSM
                  </span>
                  <span className="text-neutral-400 tabular-nums">
                    ({products.filter((p) => p.gsm === g).length})
                  </span>
                </label>
              ))}
            </div>

            {/* Harga */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-extrabold text-neutral-800">
                <span>Maks. Harga</span>
                <span className="text-hade-700 tabular-nums">{formatRupiah(maxPrice)}</span>
              </div>
              <input
                type="range"
                min={5000}
                max={30000}
                step={1000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-hade-700 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-neutral-500 tabular-nums">
                <span>Rp 5.000</span>
                <span>Rp 30.000</span>
              </div>
            </div>

            <button
              onClick={resetFilters}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-hade-600 text-hade-800 text-xs font-bold hover:bg-emerald-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filter
            </button>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-4">
          {/* Header + Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-extrabold text-neutral-950">
              {MODEL_TABS.find((m) => m.code === selectedModel)?.label || 'Semua Produk'}{' '}
              <span className="text-sm font-semibold text-neutral-500">({filtered.length})</span>
            </h2>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-neutral-600 font-medium">Urutkan:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-white border border-emerald-200 rounded-xl px-3 py-1.5 font-bold text-neutral-800 focus:outline-none focus:ring-2 focus:ring-hade-500"
              >
                <option value="bestseller">Terlaris</option>
                <option value="price-asc">Harga Terendah</option>
                <option value="price-desc">Harga Tertinggi</option>
                <option value="rating">Rating Tertinggi</option>
              </select>
            </div>
          </div>

          {/* Horizontal Category Pills */}
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {MODEL_TABS.map((tab) => {
              const active = selectedModel === tab.code;
              return (
                <button
                  key={tab.code}
                  onClick={() => setSelectedModel(tab.code)}
                  className={`shrink-0 flex flex-col items-center justify-center px-4 py-2.5 rounded-2xl border text-xs font-bold transition min-w-[92px] cursor-pointer ${
                    active
                      ? 'bg-hade-700 text-white border-hade-700 shadow-md'
                      : 'bg-white text-neutral-800 border-emerald-100 hover:border-hade-400'
                  }`}
                >
                  <tab.icon className={`w-4 h-4 mb-1 ${active ? 'text-white' : 'text-hade-700'}`} />
                  <span className="leading-tight whitespace-nowrap">{tab.label}</span>
                  {tab.sub && (
                    <span className={`text-[10px] font-medium ${active ? 'text-emerald-100' : 'text-neutral-500'}`}>
                      {tab.sub}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Cards */}
          {filtered.length === 0 ? (
            <div className="hade-card rounded-2xl p-10 text-center space-y-3">
              <p className="text-neutral-600 font-semibold">Tidak ada produk yang cocok dengan filter saat ini.</p>
              <button
                onClick={resetFilters}
                className="hade-btn-primary px-5 py-2 rounded-full text-sm font-bold cursor-pointer"
              >
                Tampilkan Semua Produk
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 sm:gap-4">
              {filtered.map((prod) => {
                const isWished = wishlist.includes(prod.id);
                return (
                  <div key={prod.id} className="hade-card hade-card-hover rounded-2xl p-3.5 flex flex-col relative">
                    <button
                      onClick={() => toggleWishlist(prod.id)}
                      className="absolute top-3 right-3 p-1.5 rounded-full bg-white/90 border border-neutral-100 hover:bg-rose-50 cursor-pointer z-10"
                      aria-label="Simpan favorit"
                    >
                      <Heart className={`w-4 h-4 ${isWished ? 'fill-rose-500 text-rose-500' : 'text-neutral-400'}`} />
                    </button>
                    <button
                      onClick={() => onOpenDetail(prod)}
                      className="flex items-center justify-center py-2 cursor-pointer"
                    >
                      <SpunbondBagIllustration
                        model={prod.model}
                        colorHex={prod.colorHex}
                        printStyle={prod.isCustom ? (prod.sku.includes('FC') ? 'your-logo' : 'hade') : 'none'}
                        size="md"
                      />
                    </button>
                    <div className="space-y-1 flex-1 pt-1">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-extrabold">
                        {prod.badgeText}
                      </span>
                      <button
                        onClick={() => onOpenDetail(prod)}
                        className="block text-left font-bold text-sm text-neutral-900 hover:text-hade-700 leading-snug cursor-pointer"
                      >
                        {prod.name}
                      </button>
                      <div className="text-[11px] text-neutral-500">{prod.size}</div>
                      <span className="inline-block px-2 py-0.5 rounded-full bg-hade-700 text-white text-[10px] font-bold">
                        {prod.gsm} GSM
                      </span>
                      <div className="pt-1">
                        {prod.promoPrice && (
                          <div className="text-[11px] text-neutral-400 line-through tabular-nums">
                            {formatRupiah(prod.price)}
                          </div>
                        )}
                        <div className="text-base font-extrabold text-red-600 tabular-nums">
                          {formatRupiah(prod.promoPrice ?? prod.price)}{' '}
                          <span className="text-[11px] font-semibold text-neutral-500">/pcs</span>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-3">
                      <button
                        onClick={() => onOpenDetail(prod)}
                        className="py-2 rounded-xl border border-hade-600 text-hade-800 text-xs font-bold hover:bg-emerald-50 cursor-pointer"
                      >
                        Detail
                      </button>
                      <button
                        onClick={() =>
                          addToCart({
                            id: `${prod.id}-${Date.now()}`,
                            productId: prod.id,
                            sku: prod.sku,
                            name: prod.name,
                            model: prod.model,
                            size: prod.size,
                            gsm: prod.gsm,
                            color: prod.color,
                            colorHex: prod.colorHex,
                            qty: prod.minOrder,
                            unitPrice: prod.promoPrice ?? prod.price,
                            orderType: prod.isCustom ? 'Custom Sablon' : 'Polos',
                          })
                        }
                        className="hade-btn-primary py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>+ Keranjang</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
