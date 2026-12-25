import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Handshake,
  Headphones,
  Heart,
  Leaf,
  Package,
  Palette,
  Percent,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Truck,
} from 'lucide-react';
import { useHadeStore } from '../../store/useHadeStore';
import { formatRupiah } from '../../lib/engines';
import { BagModelCode, Product } from '../../types/hade';
import { SpunbondBagIllustration } from '../SpunbondBagIllustration';
import { LeafAccent } from '../HaDeLogo';

interface BerandaViewProps {
  onOpenCatalog: (model?: BagModelCode | 'ALL') => void;
  onOpenDetail: (product: Product) => void;
  onStartWizard: (preset?: { model?: BagModelCode; customSablon?: boolean }) => void;
  onOpenPromo: () => void;
}

const HERO_SLIDES = [
  {
    titleTop: 'Pusat Tas Spunbond',
    titleMid: 'Terpercaya',
    titleAccent: 'untuk Bisnis Anda',
    points: [
      'Tersedia Berbagai Model & Ukuran',
      'Bisa Custom Sablon Logo',
      'Kualitas Tebal & Kuat (75 GSM)',
      'Harga Grosir & Retail',
    ],
  },
  {
    titleTop: 'Solusi Tas Spunbond',
    titleMid: 'Ramah Lingkungan',
    titleAccent: 'Siap Kirim Hari Ini',
    points: [
      'Polos & Custom Sablon Presisi',
      'Stok Gudang Lengkap 19+ Warna',
      'Hitung Harga & Pesan Otomatis',
      'Diskon Khusus Member & Grosir',
    ],
  },
  {
    titleTop: 'Custom Sablon Logo',
    titleMid: 'Mulai 50 pcs',
    titleAccent: 'Cepat & Bergaransi',
    points: [
      'Gratis Cek Layout Desain',
      'Pilihan 1 Warna hingga Full Color',
      'Estimasi Selesai 2–4 Hari Kerja',
      'Cocok untuk Event & Brand Anda',
    ],
  },
];

const FEATURED_MODELS: { code: BagModelCode; title: string; subtitle: string; colorHex: string }[] = [
  { code: 'HBPA', title: 'HBPA', subtitle: '(Box Press)', colorHex: '#13a10e' },
  { code: 'HLS', title: 'HLS', subtitle: '(Lipat Samping)', colorHex: '#e11d27' },
  { code: 'OVAL', title: 'Oval', subtitle: '(D-Cut)', colorHex: '#fde014' },
  { code: 'THERMAL', title: 'Thermal Bag', subtitle: '(Insulated)', colorHex: '#1e3a5f' },
];

export function BerandaView({ onOpenCatalog, onOpenDetail, onStartWizard, onOpenPromo }: BerandaViewProps) {
  const { products, wishlist, toggleWishlist, addToCart } = useHadeStore();
  const [slideIdx, setSlideIdx] = useState(0);
  const slide = HERO_SLIDES[slideIdx];

  const bestsellers = products.filter((p) => p.isBestseller).slice(0, 4);

  return (
    <div className="space-y-6 pb-8">
      {/* HERO CAROUSEL */}
      <section className="relative rounded-3xl overflow-hidden hade-hero-gradient border border-emerald-200/70 shadow-lg px-5 py-7 sm:px-9 sm:py-10">
        {/* Decorative leaves */}
        <LeafAccent className="absolute top-4 left-[45%] w-10 h-6 opacity-60 rotate-[-25deg] pointer-events-none" />
        <LeafAccent className="absolute bottom-3 left-[38%] w-12 h-8 opacity-40 rotate-[18deg] pointer-events-none" />
        <div className="absolute -bottom-16 -right-12 w-72 h-72 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 space-y-4">
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.08] tracking-tight text-neutral-950">
              {slide.titleTop}
              <br />
              {slide.titleMid}
              <br />
              <span className="text-hade-800">{slide.titleAccent}</span>
            </h1>

            <ul className="space-y-2 pt-1">
              {slide.points.map((pt) => (
                <li key={pt} className="flex items-center gap-2.5 text-sm sm:text-[15px] font-semibold text-neutral-800">
                  <CheckCircle2 className="w-4.5 h-4.5 text-hade-700 shrink-0 fill-hade-600/15" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => onOpenCatalog('ALL')}
                className="hade-btn-primary inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold cursor-pointer"
              >
                <span>Belanja Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onStartWizard({ customSablon: true })}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-bold bg-white/95 text-hade-800 border-2 border-hade-600 hover:bg-emerald-50 transition cursor-pointer"
              >
                <span>Custom Sablon</span>
                <Palette className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative flex items-end justify-center min-h-[210px] sm:min-h-[260px]">
            {/* White pedestal platform */}
            <div className="absolute bottom-0 w-[92%] max-w-md h-12 rounded-[100%] bg-gradient-to-b from-white via-emerald-50 to-emerald-200/80 shadow-md border border-white/80" />
            <div className="relative flex items-end justify-center -space-x-6 sm:-space-x-8 pb-3">
              <div className="transform -rotate-3 translate-y-1">
                <SpunbondBagIllustration model="HLS" colorHex="#f8fafc" printStyle="hade" size="lg" className="w-32 h-32 sm:w-44 sm:h-44" />
              </div>
              <div className="z-10 transform scale-110 -translate-y-2">
                <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" printStyle="hade" size="xl" className="w-40 h-40 sm:w-52 sm:h-52" />
              </div>
              <div className="transform rotate-3 translate-y-1">
                <SpunbondBagIllustration model="HLS" colorHex="#f5deb3" printStyle="hade" size="lg" className="w-32 h-32 sm:w-44 sm:h-44" />
              </div>
            </div>
            {/* Material zoom bubble */}
            <div className="hidden sm:flex flex-col items-center absolute top-2 right-0 bg-white/90 rounded-2xl p-2 shadow-lg border border-emerald-200">
              <span className="text-[10px] font-extrabold text-hade-900">Tas Spunbond</span>
              <span className="text-[10px] font-bold bg-hade-700 text-white px-2 py-0.5 rounded-full my-1">75 GSM</span>
              <div className="w-12 h-12 rounded-full hade-spunbond-texture border-2 border-white shadow-inner" />
            </div>
          </div>
        </div>

        {/* Carousel arrows */}
        <button
          onClick={() => setSlideIdx((p) => (p === 0 ? HERO_SLIDES.length - 1 : p - 1))}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-hade-800/80 text-white flex items-center justify-center hover:bg-hade-900 shadow cursor-pointer"
          aria-label="Slide sebelumnya"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={() => setSlideIdx((p) => (p + 1) % HERO_SLIDES.length)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-hade-800/80 text-white flex items-center justify-center hover:bg-hade-900 shadow cursor-pointer"
          aria-label="Slide berikutnya"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Dots */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2">
          {HERO_SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => setSlideIdx(i)}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                slideIdx === i ? 'w-6 bg-hade-700' : 'w-2.5 bg-hade-700/30 hover:bg-hade-700/60'
              }`}
              aria-label={`Ke slide ${i + 1}`}
            />
          ))}
        </div>
      </section>

      {/* TRUST STRIP (5 cards) */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { icon: Truck, label: 'Pengiriman Cepat', sub: 'Siap kirim & pick up' },
          { icon: Package, label: 'Stok Lengkap', sub: 'Gudang & etalase' },
          { icon: ShieldCheck, label: 'Kualitas Terjamin', sub: 'Spunbond premium' },
          { icon: Handshake, label: 'Bisa Custom Sablon', sub: 'Min. 50 pcs' },
          { icon: Percent, label: 'Promo Menarik', sub: 'Diskon hingga 20%' },
        ].map((item, idx) => (
          <button
            key={item.label}
            onClick={idx === 4 ? onOpenPromo : idx === 3 ? () => onStartWizard({ customSablon: true }) : () => onOpenCatalog('ALL')}
            className={`hade-card hade-card-hover rounded-2xl px-3.5 py-3 flex items-center gap-3 text-left cursor-pointer ${
              idx === 4 ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-hade-700 flex items-center justify-center shrink-0">
              <item.icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-bold text-neutral-900 leading-tight">{item.label}</div>
              <div className="text-[11px] text-neutral-500 truncate">{item.sub}</div>
            </div>
          </button>
        ))}
      </section>

      {/* PILIHAN PRODUK UNGGULAN */}
      <section className="space-y-4">
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-2">
            <LeafAccent className="w-5 h-3.5" />
            <h2 className="text-xl sm:text-2xl font-extrabold text-neutral-950 tracking-tight">
              Pilihan Produk Unggulan
            </h2>
            <LeafAccent className="w-5 h-3.5 scale-x-[-1]" />
          </div>
          <p className="text-sm text-neutral-600">
            Berbagai model tas spunbond untuk kebutuhan promosi, event, bisnis, dan kemasan.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {FEATURED_MODELS.map((m) => (
            <button
              key={m.code}
              onClick={() => onOpenCatalog(m.code)}
              className="hade-card hade-card-hover rounded-2xl p-4 flex flex-col items-center text-center relative overflow-hidden group cursor-pointer"
            >
              <div className="absolute -bottom-3 -left-3 w-12 h-12 rounded-full bg-emerald-200/40 pointer-events-none" />
              <div className="flex-1 flex items-center justify-center py-1 transition-transform duration-200 group-hover:scale-105">
                <SpunbondBagIllustration model={m.code} colorHex={m.colorHex} size="md" className="w-28 h-28 sm:w-32 sm:h-32" />
              </div>
              <div className="w-full flex items-center justify-between gap-2 pt-2 border-t border-emerald-50">
                <div className="text-left">
                  <div className="font-extrabold text-sm sm:text-[15px] text-neutral-950 leading-tight">{m.title}</div>
                  <div className="text-[11px] font-medium text-neutral-500">{m.subtitle}</div>
                </div>
                <span className="w-7 h-7 rounded-full bg-hade-700 text-white flex items-center justify-center shrink-0 group-hover:bg-hade-800 transition">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* MATERIAL SPUNBOND PREMIUM 75 GSM */}
      <section className="hade-hero-gradient rounded-3xl border border-emerald-200 overflow-hidden p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-5 items-center shadow-sm">
        <div className="md:col-span-5 flex items-center justify-center gap-4">
          <div className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-full hade-spunbond-texture border-4 border-white shadow-xl flex items-center justify-center">
            <span className="px-3 py-1 rounded-full bg-black/55 text-white text-xs font-extrabold backdrop-blur-sm">
              Serat 75 GSM
            </span>
          </div>
          <div className="hidden sm:block">
            <SpunbondBagIllustration model="HBPA" colorHex="#15803d" size="md" className="w-24 h-24 opacity-90" />
          </div>
        </div>
        <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-neutral-950 leading-tight">
              Material
              <br />
              Spunbond
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-xl font-extrabold text-hade-900">Premium</span>
              <span className="px-3 py-1 rounded-full bg-hade-700 text-white text-xs font-extrabold">
                75 GSM
              </span>
            </div>
          </div>
          <ul className="space-y-2">
            {['Tebal & Kuat', 'Ramah Lingkungan', 'Tidak Mudah Sobek', 'Cocok untuk Berbagai Kebutuhan'].map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm font-bold text-neutral-800">
                <CheckCircle2 className="w-4.5 h-4.5 text-hade-700 shrink-0" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CUSTOM & SABLON CALLOUT */}
      <section className="hade-card rounded-3xl p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center overflow-hidden">
        <div className="md:col-span-5 space-y-3">
          <div className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-hade-700 flex items-center justify-center">
              <Palette className="w-5 h-5" />
            </div>
            <h2 className="text-2xl font-extrabold text-neutral-950">Custom & Sablon</h2>
          </div>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Buat tas dengan desain, logo, atau tema sesuai kebutuhan brand, event, atau promosi Anda. Minimal order 50 pcs.
          </p>
          <button
            onClick={() => onStartWizard({ customSablon: true })}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border-2 border-hade-600 text-hade-800 font-bold text-sm hover:bg-emerald-50 transition cursor-pointer"
          >
            <span>Mulai Custom Sekarang</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="md:col-span-7 flex items-end justify-center -space-x-4 sm:-space-x-2">
          <SpunbondBagIllustration model="HBPA" colorHex="#f8fafc" printStyle="your-logo" size="lg" className="w-28 h-28 sm:w-36 sm:h-36 -rotate-3" />
          <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" printStyle="company" size="lg" className="w-32 h-32 sm:w-44 sm:h-44 z-10" />
          <SpunbondBagIllustration model="HLS" colorHex="#f5deb3" printStyle="event" size="lg" className="w-28 h-28 sm:w-36 sm:h-36 rotate-3" />
        </div>
      </section>

      {/* PRODUK TERLARIS */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-extrabold text-neutral-950 flex items-center gap-2">
            <span className="w-2 h-6 rounded-full bg-hade-600 inline-block" />
            Produk Terlaris
          </h2>
          <button
            onClick={() => onOpenCatalog('ALL')}
            className="text-xs sm:text-sm font-bold text-hade-700 hover:text-hade-900 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {bestsellers.map((prod) => {
            const isWished = wishlist.includes(prod.id);
            return (
              <div key={prod.id} className="hade-card hade-card-hover rounded-2xl p-3.5 flex flex-col relative">
                <button
                  onClick={() => toggleWishlist(prod.id)}
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-white/90 border border-neutral-100 hover:bg-rose-50 cursor-pointer z-10"
                  aria-label="Favorit"
                >
                  <Heart className={`w-4 h-4 ${isWished ? 'fill-rose-500 text-rose-500' : 'text-neutral-400'}`} />
                </button>
                <button
                  onClick={() => onOpenDetail(prod)}
                  className="flex items-center justify-center py-2 cursor-pointer"
                >
                  <SpunbondBagIllustration model={prod.model} colorHex={prod.colorHex} size="md" />
                </button>
                <div className="space-y-1 flex-1 pt-1">
                  <button
                    onClick={() => onOpenDetail(prod)}
                    className="text-left font-bold text-sm text-neutral-900 hover:text-hade-700 line-clamp-1 cursor-pointer"
                  >
                    {prod.name}
                  </button>
                  <div className="text-[11px] text-neutral-500">{prod.size}</div>
                  <span className="inline-block px-2 py-0.5 rounded-full bg-hade-700 text-white text-[10px] font-bold">
                    {prod.gsm} GSM
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-3">
                  <div>
                    <span className="text-sm sm:text-base font-extrabold text-red-600 tabular-nums">
                      {formatRupiah(prod.promoPrice ?? prod.price)}
                    </span>
                    <span className="text-[10px] text-neutral-500 font-semibold"> /pcs</span>
                  </div>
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
                    className="w-9 h-9 rounded-xl border-2 border-hade-600 text-hade-700 hover:bg-hade-700 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
                    aria-label={`Tambah ${prod.name} ke keranjang`}
                  >
                    <ShoppingCart className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* KENAPA MEMILIH HADE INDONESIA? */}
      <section className="rounded-3xl hade-header-gradient text-white p-6 sm:p-7 shadow-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-4 lg:border-r lg:border-white/20 lg:pr-5">
            <h3 className="text-xl sm:text-2xl font-extrabold leading-tight">
              Kenapa Memilih
              <br />
              HADE INDONESIA?
            </h3>
          </div>
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { icon: Award, label: 'Kualitas', sub: 'Premium' },
              { icon: Tag, label: 'Harga', sub: 'Kompetitif' },
              { icon: Package, label: 'Tersedia', sub: 'Grosir & Retail' },
              { icon: Headphones, label: 'Layanan', sub: 'Responsif' },
            ].map((item) => (
              <div key={item.label} className="flex flex-col items-center text-center gap-1.5">
                <div className="w-11 h-11 rounded-full bg-white/15 border border-white/25 flex items-center justify-center">
                  <item.icon className="w-5 h-5 text-emerald-100" />
                </div>
                <div className="text-xs font-bold leading-tight">
                  {item.label}
                  <br />
                  <span className="text-emerald-200 font-semibold">{item.sub}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
