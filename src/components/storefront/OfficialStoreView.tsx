import React, { useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Heart,
  MapPin,
  MessageSquare,
  Palette,
  Percent,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { INITIAL_REVIEWS } from '../../data/seed';
import { useHadeStore } from '../../store/useHadeStore';
import { formatRupiah } from '../../lib/engines';
import { Product } from '../../types/hade';
import { HaDeBadge } from '../HaDeLogo';
import { SpunbondBagIllustration } from '../SpunbondBagIllustration';

interface OfficialStoreViewProps {
  onBack: () => void;
  onOpenCart: () => void;
  onOpenDetail: (product: Product) => void;
}

export function OfficialStoreView({ onBack, onOpenCart, onOpenDetail }: OfficialStoreViewProps) {
  const { products, cart, wishlist, toggleWishlist, vouchers, claimVoucher, addToCart, showToast } = useHadeStore();
  const [tab, setTab] = useState<'beranda' | 'produk' | 'kategori' | 'promo' | 'ulasan'>('beranda');
  const [following, setFollowing] = useState(false);
  const [q, setQ] = useState('');

  const cartCount = cart.reduce((a, b) => a + b.qty, 0);
  const filtered = q
    ? products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()) || p.color.toLowerCase().includes(q.toLowerCase()))
    : products;

  return (
    <div className="min-h-screen bg-[#f3fbf1] pb-12">
      {/* Top Marketplace Dark Green Header */}
      <div className="hade-header-gradient text-white">
        <div className="max-w-5xl mx-auto px-4 pt-3 pb-4 space-y-4">
          <div className="flex items-center gap-2.5">
            <button onClick={onBack} className="p-2 rounded-full hover:bg-white/15 cursor-pointer" aria-label="Kembali">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 flex items-center bg-white text-neutral-900 rounded-full px-3.5 py-2 gap-2 shadow-inner">
              <Search className="w-4 h-4 text-neutral-400 shrink-0" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Cari di Toko HADE INDONESIA..."
                className="w-full text-xs sm:text-sm bg-transparent focus:outline-none"
              />
            </div>
            <button
              onClick={() => showToast('Link Toko HADE INDONESIA disalin!', 'info')}
              className="p-2 rounded-full hover:bg-white/15 cursor-pointer"
              aria-label="Bagikan"
            >
              <Share2 className="w-5 h-5" />
            </button>
            <button onClick={onOpenCart} className="relative p-2 rounded-full hover:bg-white/15 cursor-pointer" aria-label="Keranjang">
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-red-600 text-[10px] font-extrabold flex items-center justify-center px-1">
                  {cartCount}
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-1.5 bg-white rounded-full shadow-md">
                <HaDeBadge size={48} className="rounded-xl" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-extrabold leading-tight">HADE INDONESIA</h1>
                <div className="text-xs italic text-emerald-200">Spunbond bag center</div>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px]">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-600 text-white font-bold">
                    <ShieldCheck className="w-3 h-3" /> Official Store
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" /> 4,9 (12,4 rb ulasan)
                  </span>
                  <span className="inline-flex items-center gap-1 opacity-90">
                    <Clock className="w-3 h-3" /> 2 jam diproses
                  </span>
                  <span className="inline-flex items-center gap-1 opacity-90">
                    <MapPin className="w-3 h-3" /> Bogor
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setFollowing((v) => !v);
                  showToast(following ? 'Berhenti mengikuti toko' : 'Anda kini mengikuti HADE INDONESIA!');
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-extrabold border transition cursor-pointer inline-flex items-center gap-1 ${
                  following ? 'bg-white text-hade-900 border-white' : 'bg-transparent text-white border-white/80 hover:bg-white/15'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                {following ? 'Mengikuti' : 'Ikuti'}
              </button>
              <button
                onClick={() => showToast('Membuka chat dengan Admin HADE INDONESIA...', 'info')}
                className="px-4 py-1.5 rounded-full text-xs font-extrabold border border-white/80 text-white hover:bg-white/15 inline-flex items-center gap-1 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Chat
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-emerald-100 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              ['beranda', 'Beranda'],
              ['produk', 'Produk'],
              ['kategori', 'Kategori'],
              ['promo', 'Promo'],
              ['ulasan', 'Ulasan'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-5 py-3 text-sm font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
                tab === id ? 'border-hade-700 text-hade-800' : 'border-transparent text-neutral-600 hover:text-hade-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 pt-5 space-y-5">
        {tab === 'ulasan' ? (
          <div className="space-y-3">
            {INITIAL_REVIEWS.map((r) => (
              <div key={r.id} className="hade-card rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-extrabold text-sm text-neutral-900">{r.name}</div>
                  <div className="text-xs text-neutral-500">{r.date}</div>
                </div>
                <div className="flex items-center gap-1">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                  <span className="text-[11px] font-semibold text-neutral-500 ml-2">{r.product}</span>
                </div>
                <p className="text-sm text-neutral-700">{r.text}</p>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Promo banner */}
            {tab === 'beranda' && (
              <>
                <div className="hade-hero-gradient rounded-3xl p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-4 items-center border border-emerald-200">
                  <div className="md:col-span-6 space-y-2">
                    <div className="text-2xl sm:text-3xl font-extrabold text-neutral-950">
                      Tas Spunbond Premium{' '}
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-hade-700 text-white text-sm align-middle">
                        75 GSM
                      </span>
                    </div>
                    <p className="text-sm text-neutral-700">Tebal & Kuat · Ramah Lingkungan · Cocok untuk Berbagai Kebutuhan</p>
                  </div>
                  <div className="md:col-span-6 flex items-end justify-center -space-x-5">
                    <SpunbondBagIllustration model="HLS" colorHex="#f8fafc" printStyle="hade" size="sm" className="w-24 h-24" />
                    <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" printStyle="hade" size="md" className="w-32 h-32 z-10" />
                    <SpunbondBagIllustration model="HLS" colorHex="#f5deb3" printStyle="hade" size="sm" className="w-24 h-24" />
                  </div>
                </div>

                {/* Vouchers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {vouchers.slice(0, 2).map((v) => (
                    <div
                      key={v.code}
                      className="rounded-2xl bg-white border border-orange-200 p-3 flex items-center justify-between gap-3 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`px-3 py-2 rounded-xl text-white font-extrabold text-xs text-center ${v.discountPct ? 'bg-red-600' : 'bg-orange-500'}`}>
                          {v.discountPct ? `Diskon ${v.discountPct}%` : 'Gratis Ongkir'}
                        </div>
                        <div>
                          <div className="text-xs font-extrabold text-neutral-900">{v.code}</div>
                          <div className="text-[11px] text-neutral-500">{v.subtitle}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => claimVoucher(v.code)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer shrink-0 ${
                          v.claimed ? 'bg-emerald-100 text-hade-800' : 'bg-orange-500 text-white hover:bg-orange-600'
                        }`}
                      >
                        {v.claimed ? 'Diklaim' : 'Klaim'}
                      </button>
                    </div>
                  ))}
                </div>

                {/* Mini Icons */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {[
                    { label: 'Semua', icon: ShoppingBag },
                    { label: 'HBPA', icon: ShieldCheck },
                    { label: 'HLS', icon: Truck },
                    { label: 'Oval', icon: Percent },
                    { label: 'Thermal', icon: Clock },
                    { label: 'Sablon', icon: Palette },
                  ].map((c) => (
                    <button
                      key={c.label}
                      onClick={() => setTab('produk')}
                      className="hade-card rounded-2xl p-3 flex flex-col items-center gap-1 text-xs font-bold text-neutral-800 hover:border-hade-400 cursor-pointer"
                    >
                      <c.icon className="w-5 h-5 text-hade-700" />
                      {c.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Products Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {filtered.map((prod) => (
                <div key={prod.id} className="hade-card hade-card-hover rounded-2xl p-3 flex flex-col relative">
                  <button
                    onClick={() => toggleWishlist(prod.id)}
                    className="absolute top-2.5 right-2.5 p-1 rounded-full bg-white/90 cursor-pointer"
                  >
                    <Heart className={`w-4 h-4 ${wishlist.includes(prod.id) ? 'fill-rose-500 text-rose-500' : 'text-neutral-400'}`} />
                  </button>
                  {prod.isBestseller && (
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-orange-500 text-white text-[10px] font-bold">
                      Terlaris
                    </span>
                  )}
                  <button onClick={() => onOpenDetail(prod)} className="flex items-center justify-center py-2 cursor-pointer">
                    <SpunbondBagIllustration model={prod.model} colorHex={prod.colorHex} size="sm" className="w-24 h-24" />
                  </button>
                  <div className="flex-1 space-y-0.5">
                    <button onClick={() => onOpenDetail(prod)} className="text-left text-xs font-bold text-neutral-900 line-clamp-2 cursor-pointer">
                      {prod.name}
                    </button>
                    <div className="text-[10px] text-neutral-500">{prod.size} · {prod.gsm} GSM</div>
                    <div className="flex items-center gap-1 text-[10px] text-neutral-600">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {String(prod.rating).replace('.', ',')} ({(prod.soldCount / 1000).toFixed(1).replace('.', ',')} rb)
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm font-extrabold text-red-600 tabular-nums">
                      {formatRupiah(prod.promoPrice ?? prod.price)}
                    </span>
                    <button
                      onClick={() =>
                        addToCart({
                          id: `${prod.id}-off-${Date.now()}`,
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
                      className="w-8 h-8 rounded-lg border border-hade-600 text-hade-700 hover:bg-hade-700 hover:text-white flex items-center justify-center cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
