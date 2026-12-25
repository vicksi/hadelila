import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Heart,
  Home,
  Minus,
  Plus,
  Printer,
  ShoppingCart,
  Star,
} from 'lucide-react';
import { HADE_COLORS, HADE_SIZES } from '../../data/seed';
import { useHadeStore } from '../../store/useHadeStore';
import { formatRupiah } from '../../lib/engines';
import { Product } from '../../types/hade';
import { SpunbondBagIllustration } from '../SpunbondBagIllustration';

interface ProductDetailViewProps {
  product: Product;
  onBackCatalog: () => void;
  onGoHome: () => void;
  onBuyNow: (preset: { product: Product; size: string; color: string; colorHex: string; qty: number; customSablon?: boolean }) => void;
}

export function ProductDetailView({ product, onBackCatalog, onGoHome, onBuyNow }: ProductDetailViewProps) {
  const { wishlist, toggleWishlist, addToCart } = useHadeStore();
  const [selectedSize, setSelectedSize] = useState(
    HADE_SIZES.find((s) => product.size.includes(s.dim.replace(/×/g, ' × ')))?.dim || '25×35×10'
  );
  const [selectedColor, setSelectedColor] = useState(
    HADE_COLORS.find((c) => c.name === product.color) || HADE_COLORS[1]
  );
  const [qty, setQty] = useState(product.minOrder);
  const [previewMode, setPreviewMode] = useState<'bag' | 'texture'>('bag');
  const [showAllColors, setShowAllColors] = useState(false);

  const isWished = wishlist.includes(product.id);
  const unitPrice = product.promoPrice ?? product.price;
  const quickColors = showAllColors ? HADE_COLORS : HADE_COLORS.slice(0, 6);

  return (
    <div className="space-y-4 pb-10">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-neutral-600 font-medium">
        <button onClick={onGoHome} className="inline-flex items-center gap-1 text-hade-700 hover:underline cursor-pointer">
          <Home className="w-3.5 h-3.5" /> Beranda
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
        <button onClick={onBackCatalog} className="text-hade-700 hover:underline cursor-pointer">
          {product.modelLabel}
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
        <span className="font-bold text-neutral-900">{product.name}</span>
      </div>

      {/* Main Detail Card (100% matching Screenshot_20261224_212852_ChatGPT) */}
      <section className="hade-card rounded-3xl p-4 sm:p-7 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left image showcase */}
          <div className="md:col-span-6 space-y-3">
            <div className="relative rounded-2xl bg-gradient-to-b from-neutral-50 to-emerald-50/40 border border-emerald-100 p-6 flex items-center justify-center min-h-[290px] sm:min-h-[340px]">
              <span className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-extrabold shadow-sm leading-tight">
                {product.badgeText}
                <br />
                <span className="text-[9px] font-semibold opacity-95">
                  {product.model === 'HBPA' ? 'Box Press' : product.model === 'HLS' ? 'Lipat Samping' : product.modelLabel}
                </span>
              </span>
              {previewMode === 'bag' ? (
                <SpunbondBagIllustration
                  model={product.model}
                  colorHex={selectedColor.hex}
                  printStyle="hade"
                  size="xl"
                  className="w-56 h-56 sm:w-64 sm:h-64"
                />
              ) : (
                <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-full hade-spunbond-texture border-8 border-white shadow-xl flex flex-col items-center justify-center text-white text-center p-4">
                  <div className="text-2xl font-extrabold">{product.gsm} GSM</div>
                  <div className="text-xs font-semibold opacity-90 mt-1">Serat Non-Woven Premium Tebal & Rapat</div>
                </div>
              )}
            </div>

            {/* Thumbnail strip */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {[
                { name: 'Hijau', hex: '#13a10e' },
                { name: 'Putih', hex: '#ffffff' },
                { name: 'Merah', hex: '#e11d27' },
                { name: 'Navy', hex: '#1e3a5f' },
              ].map((th) => {
                const active = previewMode === 'bag' && selectedColor.name === th.name;
                return (
                  <button
                    key={th.name}
                    onClick={() => {
                      const found = HADE_COLORS.find((c) => c.name === th.name);
                      if (found) setSelectedColor(found);
                      setPreviewMode('bag');
                    }}
                    className={`w-14 h-14 rounded-xl border-2 flex items-center justify-center bg-white shrink-0 cursor-pointer transition ${
                      active ? 'border-hade-600 ring-2 ring-hade-200' : 'border-neutral-200 hover:border-hade-400'
                    }`}
                    title={th.name}
                  >
                    <SpunbondBagIllustration model={product.model} colorHex={th.hex} size="xs" />
                  </button>
                );
              })}
              <button
                onClick={() => setPreviewMode('texture')}
                className={`w-14 h-14 rounded-xl border-2 hade-spunbond-texture shrink-0 cursor-pointer ${
                  previewMode === 'texture' ? 'border-hade-700 ring-2 ring-hade-200' : 'border-neutral-200'
                }`}
                title="Detail Serat Kain"
              />
            </div>
          </div>

          {/* Right Product Info */}
          <div className="md:col-span-6 space-y-4">
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 leading-tight">
                {product.name} ({product.model === 'HBPA' ? 'Box Press' : product.model === 'HLS' ? 'Lipat Samping' : product.modelLabel})
              </h1>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-hade-700 text-white text-xs font-extrabold">
                {product.gsm} GSM
              </span>
            </div>

            <ul className="space-y-2">
              {product.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm font-semibold text-neutral-800">
                  <CheckCircle2 className="w-4.5 h-4.5 text-hade-600 shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-2 text-sm pt-1">
              <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
              <span className="font-extrabold text-neutral-900">{String(product.rating).replace('.', ',')}</span>
              <span className="text-neutral-500">({product.soldCount.toLocaleString('id-ID')} terjual)</span>
              <span className="text-emerald-700 font-bold text-xs ml-auto bg-emerald-50 px-2.5 py-1 rounded-full">
                Stok: {(product.stockGudang + product.stockEtalase).toLocaleString('id-ID')} pcs
              </span>
            </div>

            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed pt-1 border-t border-emerald-100">
              {product.description}
            </p>
          </div>
        </div>

        {/* Ukuran */}
        <div className="space-y-2.5 pt-3 border-t border-emerald-100">
          <div className="text-sm font-extrabold text-neutral-900">
            Ukuran <span className="text-xs font-medium text-neutral-500">(P × L × T cm)</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
            {HADE_SIZES.map((sz) => {
              const active = selectedSize === sz.dim;
              return (
                <button
                  key={sz.dim}
                  onClick={() => setSelectedSize(sz.dim)}
                  className={`relative rounded-xl border-2 px-2 py-2.5 text-center transition cursor-pointer ${
                    active
                      ? 'border-hade-600 bg-emerald-50/70 text-hade-900'
                      : 'border-neutral-200 bg-white text-neutral-800 hover:border-hade-300'
                  }`}
                >
                  {active && (
                    <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-hade-600 text-white flex items-center justify-center shadow">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                  <div className="text-xs font-extrabold">{sz.label}</div>
                  <div className="text-[11px] font-medium text-neutral-600 tabular-nums">{sz.dim}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Warna */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-extrabold text-neutral-900">
              Warna: <span className="text-hade-700">{selectedColor.name}</span>
            </div>
            <button
              onClick={() => setShowAllColors((v) => !v)}
              className="text-xs font-bold text-hade-700 hover:underline cursor-pointer"
            >
              {showAllColors ? 'Tampilkan Ringkas' : `Lihat Semua (${HADE_COLORS.length})`}
            </button>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {quickColors.map((c) => {
              const active = selectedColor.name === c.name;
              return (
                <button
                  key={c.name}
                  onClick={() => {
                    setSelectedColor(c);
                    setPreviewMode('bag');
                  }}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <div
                    style={{ backgroundColor: c.hex }}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center transition ${
                      c.border ? 'border border-neutral-300' : 'border border-black/10'
                    } ${active ? 'ring-2 ring-hade-600 ring-offset-2 scale-105' : 'group-hover:scale-105'}`}
                  >
                    {active && (
                      <Check
                        className={`w-4 h-4 stroke-[3] ${
                          c.name === 'Putih' || c.name === 'Kuning' || c.name === 'Krem' ? 'text-hade-800' : 'text-white'
                        }`}
                      />
                    )}
                  </div>
                  <span className={`text-[11px] ${active ? 'font-extrabold text-hade-800' : 'font-medium text-neutral-600'}`}>
                    {c.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Qty & Price */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-emerald-100">
          <div className="flex items-center gap-3">
            <span className="text-sm font-extrabold text-neutral-900">Jumlah</span>
            <div className="inline-flex items-center rounded-xl border border-neutral-200 bg-white overflow-hidden">
              <button
                onClick={() => setQty((q) => Math.max(product.minOrder, q - (product.minOrder >= 50 ? 10 : 1)))}
                className="w-10 h-10 flex items-center justify-center text-neutral-700 hover:bg-emerald-50 cursor-pointer"
                aria-label="Kurangi jumlah"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                min={product.minOrder}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-16 text-center font-extrabold text-sm tabular-nums focus:outline-none"
              />
              <button
                onClick={() => setQty((q) => q + (product.minOrder >= 50 ? 10 : 1))}
                className="w-10 h-10 flex items-center justify-center text-neutral-700 hover:bg-emerald-50 cursor-pointer"
                aria-label="Tambah jumlah"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="text-right">
            <div className="text-2xl sm:text-3xl font-extrabold text-red-600 tabular-nums leading-none">
              {formatRupiah(unitPrice)}{' '}
              <span className="text-sm font-bold text-neutral-600">/pcs</span>
            </div>
            <div className="text-xs text-neutral-500 mt-1 tabular-nums">
              Total ({qty} pcs): <strong className="text-neutral-800">{formatRupiah(unitPrice * qty)}</strong> · {product.gsm} GSM
            </div>
          </div>
        </div>

        {/* Custom Sablon bar */}
        <div className="rounded-2xl bg-emerald-50/90 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-hade-700 flex items-center justify-center shadow-sm">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-neutral-900">Custom Sablon?</div>
              <div className="text-xs text-neutral-600">Minimal order 50 pcs · Otomatis hitung tier harga</div>
            </div>
          </div>
          <button
            onClick={() =>
              onBuyNow({
                product,
                size: selectedSize,
                color: selectedColor.name,
                colorHex: selectedColor.hex,
                qty: Math.max(50, qty),
                customSablon: true,
              })
            }
            className="px-4 py-2 rounded-full bg-white border border-hade-600 text-hade-800 text-xs font-bold hover:bg-hade-700 hover:text-white transition cursor-pointer"
          >
            Pilih Desain & Sablon →
          </button>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-3 pt-1">
          <button
            onClick={() => toggleWishlist(product.id)}
            className="w-12 h-12 rounded-2xl border-2 border-emerald-200 bg-white flex items-center justify-center hover:bg-rose-50 cursor-pointer shrink-0"
            aria-label="Simpan favorit"
          >
            <Heart className={`w-5 h-5 ${isWished ? 'fill-rose-500 text-rose-500' : 'text-hade-700'}`} />
          </button>
          <button
            onClick={() =>
              addToCart({
                id: `${product.id}-${selectedColor.name}-${selectedSize}-${Date.now()}`,
                productId: product.id,
                sku: product.sku,
                name: product.name,
                model: product.model,
                size: `${selectedSize} cm`,
                gsm: product.gsm,
                color: selectedColor.name,
                colorHex: selectedColor.hex,
                qty,
                unitPrice,
                orderType: product.isCustom ? 'Custom Sablon' : 'Polos',
              })
            }
            className="flex-1 py-3 rounded-2xl border-2 border-hade-600 text-hade-800 font-extrabold text-sm hover:bg-emerald-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>+ Keranjang</span>
          </button>
          <button
            onClick={() =>
              onBuyNow({
                product,
                size: selectedSize,
                color: selectedColor.name,
                colorHex: selectedColor.hex,
                qty,
              })
            }
            className="flex-1 hade-btn-primary py-3 rounded-2xl font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Beli Sekarang</span>
          </button>
        </div>
      </section>
    </div>
  );
}
