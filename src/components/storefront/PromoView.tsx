import React from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Crown,
  Gift,
  Handshake,
  Layers,
  Percent,
  ShoppingCart,
  Star,
  Tag,
} from 'lucide-react';
import { useHadeStore } from '../../store/useHadeStore';
import { formatRupiah } from '../../lib/engines';
import { Product } from '../../types/hade';
import { SpunbondBagIllustration } from '../SpunbondBagIllustration';

interface PromoViewProps {
  onOpenDetail: (product: Product) => void;
  onStartSablon: () => void;
  onOpenMember: () => void;
}

export function PromoView({ onOpenDetail, onStartSablon, onOpenMember }: PromoViewProps) {
  const { products, vouchers, claimVoucher, addToCart } = useHadeStore();
  const promoProducts = products.filter((p) => p.promoPrice && p.promoDiscountPct).slice(0, 4);

  return (
    <div className="space-y-6 pb-10">
      {/* Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden hade-hero-gradient border border-emerald-200 px-6 py-7 sm:px-10 sm:py-10 shadow-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 space-y-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-neutral-950 leading-tight">
              Promo Spesial
              <br />
              <span className="text-hade-800">HADE INDONESIA</span>
            </h1>
            <p className="text-sm sm:text-base text-neutral-700 max-w-md">
              Dapatkan berbagai penawaran menarik untuk semua produk tas spunbond!
            </p>
            <div className="h-1.5 w-24 rounded-full bg-hade-600" />
          </div>
          <div className="lg:col-span-6 relative flex items-end justify-center -space-x-6 min-h-[190px]">
            <SpunbondBagIllustration model="HLS" colorHex="#f8fafc" printStyle="hade" size="lg" className="w-28 h-28 sm:w-36 sm:h-36 -rotate-3" />
            <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" printStyle="hade" size="xl" className="w-36 h-36 sm:w-44 sm:h-44 z-10" />
            <SpunbondBagIllustration model="HLS" colorHex="#f5deb3" printStyle="hade" size="lg" className="w-28 h-28 sm:w-36 sm:h-36 rotate-3" />
            <div className="absolute top-1 right-2 sm:right-6 bg-red-600 text-white rounded-2xl px-4 py-2.5 shadow-xl rotate-3 text-center border-2 border-white">
              <div className="text-[10px] font-bold tracking-wider uppercase opacity-95">Diskon Hingga</div>
              <div className="text-3xl font-extrabold leading-none">20%</div>
            </div>
          </div>
        </div>
        <button
          aria-label="Sebelumnya"
          className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-hade-800/75 text-white items-center justify-center"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          aria-label="Berikutnya"
          className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-hade-800/75 text-white items-center justify-center"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </section>

      {/* 5 Quick Promo Pills */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { icon: Percent, label: 'Diskon Spesial' },
          { icon: Gift, label: 'Voucher Belanja' },
          { icon: Crown, label: 'Program Member' },
          { icon: Handshake, label: 'Harga Grosir' },
          { icon: Layers, label: 'Promo Custom Sablon' },
        ].map((item, idx) => (
          <div
            key={item.label}
            className={`hade-card rounded-2xl px-3 py-3 flex items-center gap-2.5 ${idx === 4 ? 'col-span-2 sm:col-span-1' : ''}`}
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-hade-700 flex items-center justify-center shrink-0">
              <item.icon className="w-4.5 h-4.5" />
            </div>
            <span className="text-xs font-bold text-neutral-900 leading-tight">{item.label}</span>
          </div>
        ))}
      </section>

      {/* Promo Pilihan Hari Ini */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-extrabold text-neutral-950 flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-hade-700 text-white inline-flex items-center justify-center">
              <Percent className="w-4 h-4" />
            </span>
            Promo Pilihan Hari Ini
          </h2>
          <span className="text-xs font-bold text-hade-700">Berlaku selama stok tersedia</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {promoProducts.map((prod) => (
            <div key={prod.id} className="hade-card hade-card-hover rounded-2xl p-3.5 flex flex-col relative">
              <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-red-600 text-white text-xs font-extrabold shadow-sm">
                -{prod.promoDiscountPct}%
              </span>
              <button onClick={() => onOpenDetail(prod)} className="flex items-center justify-center py-2 cursor-pointer">
                <SpunbondBagIllustration model={prod.model} colorHex={prod.colorHex} size="md" />
              </button>
              <div className="space-y-1 flex-1 pt-1">
                <button
                  onClick={() => onOpenDetail(prod)}
                  className="text-left font-bold text-sm text-neutral-900 hover:text-hade-700 cursor-pointer"
                >
                  {prod.name}
                </button>
                <div className="text-[11px] text-neutral-500">{prod.size}</div>
                <span className="inline-block px-2 py-0.5 rounded-full bg-hade-700 text-white text-[10px] font-bold">
                  {prod.gsm} GSM
                </span>
                <div className="pt-1.5">
                  <div className="text-xs text-neutral-400 line-through tabular-nums">{formatRupiah(prod.price)}</div>
                  <div className="text-base sm:text-lg font-extrabold text-red-600 tabular-nums">
                    {formatRupiah(prod.promoPrice ?? prod.price)}{' '}
                    <span className="text-[11px] text-neutral-500 font-semibold">/pcs</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() =>
                  addToCart({
                    id: `${prod.id}-promo-${Date.now()}`,
                    productId: prod.id,
                    sku: prod.sku,
                    name: prod.name,
                    model: prod.model,
                    size: prod.size,
                    gsm: prod.gsm,
                    color: prod.color,
                    colorHex: prod.colorHex,
                    qty: 1,
                    unitPrice: prod.promoPrice ?? prod.price,
                    orderType: 'Polos',
                  })
                }
                className="hade-btn-primary w-full mt-3 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Beli Promo</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Voucher 20% + Promo Custom Sablon */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-3xl hade-hero-gradient border border-emerald-200 p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5">
          <div className="bg-yellow-300 border-2 border-white rounded-2xl px-5 py-4 text-center shadow-lg -rotate-2 shrink-0">
            <div className="text-xs font-extrabold text-hade-900 uppercase">Voucher Diskon</div>
            <div className="text-4xl font-extrabold text-red-600 leading-none mt-1">20%</div>
          </div>
          <div className="space-y-2 text-center sm:text-left">
            <div className="text-lg font-extrabold text-neutral-950">Untuk Semua Produk HADE</div>
            <div className="text-xs text-neutral-700">Kode: <strong className="font-mono text-hade-800">HADE20</strong> · Min. belanja Rp 100.000</div>
            <button
              onClick={() => claimVoucher('HADE20')}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-white border-2 border-hade-600 text-hade-800 text-xs font-extrabold hover:bg-hade-700 hover:text-white transition cursor-pointer"
            >
              <span>{vouchers.find((v) => v.code === 'HADE20')?.claimed ? 'Voucher Diklaim ✓' : 'Klaim Voucher →'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-3xl hade-hero-gradient border border-emerald-200 p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-4">
          <div className="space-y-2 flex-1">
            <h3 className="text-lg font-extrabold text-neutral-950">Promo Custom Sablon</h3>
            <p className="text-xs text-neutral-700 leading-relaxed">
              Diskon Biaya Setup & Harga Khusus untuk Order Minimal 100 pcs.
            </p>
            <button
              onClick={onStartSablon}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-hade-600 text-hade-800 text-xs font-extrabold hover:bg-emerald-50 cursor-pointer"
            >
              <span>Hitung Harga Sablon</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-end -space-x-4 shrink-0">
            <SpunbondBagIllustration model="HBPA" colorHex="#f8fafc" printStyle="your-logo" size="sm" />
            <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" printStyle="company" size="md" className="w-24 h-24 z-10" />
            <SpunbondBagIllustration model="HLS" colorHex="#f5deb3" printStyle="event" size="sm" />
          </div>
        </div>
      </section>

      {/* Program Member HADE */}
      <section className="hade-card rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row items-center justify-between gap-5">
        <div className="space-y-1 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 text-lg font-extrabold text-neutral-950">
            <Crown className="w-5 h-5 text-hade-700" />
            Program Member HADE
          </div>
          <p className="text-xs sm:text-sm text-neutral-600 max-w-md">
            Daftar jadi member dan nikmati diskon 2%–10% (Bronze hingga Diamond) serta promo lebih awal!
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {[
            { icon: Percent, label: 'Diskon Member' },
            { icon: Tag, label: 'Harga Grosir' },
            { icon: Star, label: 'Info Promo Awal' },
          ].map((m) => (
            <div key={m.label} className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-2.5 text-center min-w-[100px]">
              <m.icon className="w-4.5 h-4.5 text-hade-700 mx-auto mb-1" />
              <div className="text-[11px] font-bold text-neutral-800">{m.label}</div>
            </div>
          ))}
        </div>
        <button
          onClick={onOpenMember}
          className="hade-btn-primary px-6 py-3 rounded-full text-sm font-extrabold inline-flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <Crown className="w-4 h-4" />
          <span>Daftar Member →</span>
        </button>
      </section>
    </div>
  );
}
