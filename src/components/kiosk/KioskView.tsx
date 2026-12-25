import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Home,
  Leaf,
  PackageCheck,
  Palette,
  Percent,
  QrCode,
  ShoppingBag,
  Store,
  UserPlus,
} from 'lucide-react';
import { formatIndonesianClock } from '../../lib/engines';
import { BagModelCode } from '../../types/hade';
import { HaDeLogo, LeafAccent } from '../HaDeLogo';
import { SpunbondBagIllustration } from '../SpunbondBagIllustration';

interface KioskViewProps {
  onGoStorefront: () => void;
  onStartWizard: (preset?: { model?: BagModelCode; customSablon?: boolean }) => void;
  onOpenCatalog: () => void;
  onOpenPromo: () => void;
  onOpenAbout: () => void;
  onOpenContact: () => void;
  onOpenOrderTracker: () => void;
  onOpenQrMember: () => void;
  onOpenSizeGuide: () => void;
}

export function KioskView({
  onGoStorefront,
  onStartWizard,
  onOpenCatalog,
  onOpenPromo,
  onOpenAbout,
  onOpenContact,
  onOpenOrderTracker,
  onOpenQrMember,
  onOpenSizeGuide,
}: KioskViewProps) {
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const tiles = [
    { icon: ShoppingBag, label: 'Katalog Produk', onClick: onOpenCatalog },
    { icon: Palette, label: 'Custom & Sablon', onClick: () => onStartWizard({ customSablon: true }) },
    { icon: Calculator, label: 'Simulasi Harga', onClick: () => onStartWizard() },
    { icon: PackageCheck, label: 'Cek Pesanan', onClick: onOpenOrderTracker },
    { icon: QrCode, label: 'Scan QR Member', onClick: onOpenQrMember },
    { icon: Percent, label: 'Promo & Voucher', onClick: onOpenPromo },
    { icon: Store, label: 'Info Toko & Kontak', onClick: onOpenContact },
    { icon: BookOpen, label: 'Panduan Ukuran', onClick: onOpenSizeGuide },
    { icon: Leaf, label: 'Tentang HADE', onClick: onOpenAbout },
    { icon: Headphones, label: 'Bantuan', onClick: onOpenContact },
  ];

  return (
    <div className="min-h-screen hade-eco-bg flex flex-col">
      {/* Top Kiosk Bar */}
      <header className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4 pb-3 flex items-center justify-between gap-3">
        <HaDeLogo size="md" />
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-neutral-800 bg-white/85 border border-emerald-200 px-3.5 py-2 rounded-2xl shadow-sm">
            <Calendar className="w-4 h-4 text-hade-700" />
            <span>{formatIndonesianClock(clock)}</span>
          </div>
          <button
            onClick={onGoStorefront}
            className="w-11 h-11 rounded-2xl bg-hade-800 text-white hover:bg-hade-900 flex items-center justify-center shadow-md cursor-pointer"
            title="Kembali ke Toko Online"
            aria-label="Kembali ke Toko Online"
          >
            <Home className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pb-8 space-y-5">
        {/* Welcome Hero */}
        <section className="relative rounded-3xl overflow-hidden hade-hero-gradient border border-emerald-200 px-6 py-6 sm:px-9 sm:py-8 shadow-md">
          <LeafAccent className="absolute top-3 left-[44%] w-9 h-5 opacity-55" />
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-6 space-y-2.5">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-neutral-950 leading-tight">
                Selamat Datang
                <br />
                <span className="text-hade-800">di Kiosk HADE</span>
              </h1>
              <p className="text-sm sm:text-base text-neutral-700 max-w-md">
                Pilih produk, cek harga, custom sablon, dan buat pesanan dengan mudah.
              </p>
              <button
                onClick={() => onStartWizard()}
                className="hade-btn-primary inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-extrabold cursor-pointer mt-1"
              >
                <span>Belanja Lebih Mudah</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="md:col-span-6 flex items-end justify-center -space-x-6">
              <SpunbondBagIllustration model="HLS" colorHex="#f8fafc" printStyle="hade" size="md" className="w-28 h-28 sm:w-36 sm:h-36 -rotate-3" />
              <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" printStyle="hade" size="lg" className="w-36 h-36 sm:w-44 sm:h-44 z-10" />
              <SpunbondBagIllustration model="HLS" colorHex="#f5deb3" printStyle="hade" size="md" className="w-28 h-28 sm:w-36 sm:h-36 rotate-3" />
            </div>
          </div>
        </section>

        {/* Big Touchscreen Tile Grid */}
        <section className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-3.5">
          {tiles.map((t) => (
            <button
              key={t.label}
              onClick={t.onClick}
              className="hade-card hade-card-hover rounded-3xl p-4 sm:p-5 flex flex-col items-center justify-center text-center gap-2.5 min-h-[120px] sm:min-h-[132px] cursor-pointer"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-hade-700 flex items-center justify-center">
                <t.icon className="w-7 h-7 stroke-[2]" />
              </div>
              <span className="text-xs sm:text-sm font-extrabold text-neutral-900 leading-tight">{t.label}</span>
            </button>
          ))}
        </section>

        {/* Quick Model Selection */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-extrabold text-neutral-950">Pilih Model Tas</h2>
            <button onClick={onOpenCatalog} className="text-xs font-bold text-hade-700 hover:underline cursor-pointer">
              Lihat Semua Model →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { code: 'HBPA' as BagModelCode, name: 'HBPA', sub: '(Box Press)', hex: '#13a10e' },
              { code: 'HLS' as BagModelCode, name: 'HLS', sub: '(Lipat Samping)', hex: '#e11d27' },
              { code: 'OVAL' as BagModelCode, name: 'Oval', sub: '(D-Cut)', hex: '#fde014' },
              { code: 'THERMAL' as BagModelCode, name: 'Thermal Bag', sub: '(Insulated)', hex: '#1e3a5f' },
            ].map((m) => (
              <button
                key={m.code}
                onClick={() => onStartWizard({ model: m.code })}
                className="hade-card hade-card-hover rounded-2xl p-3 flex flex-col items-center text-center cursor-pointer"
              >
                <SpunbondBagIllustration model={m.code} colorHex={m.hex} size="sm" className="w-24 h-24" />
                <div className="font-extrabold text-sm text-neutral-900 mt-1">{m.name}</div>
                <div className="text-[11px] text-neutral-500">{m.sub}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Premium 75 GSM Strip */}
        <section className="hade-hero-gradient rounded-3xl border border-emerald-200 p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xl font-extrabold text-neutral-950 flex items-center gap-2 flex-wrap">
              <span>Tas Spunbond Premium</span>
              <span className="px-3 py-0.5 rounded-full bg-hade-700 text-white text-xs font-extrabold">75 GSM</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-neutral-800">
              {['Tebal & Kuat', 'Ramah Lingkungan', 'Cocok untuk Berbagai Kebutuhan'].map((f) => (
                <span key={f} className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-hade-700" /> {f}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-16 h-16 rounded-full hade-spunbond-texture border-4 border-white shadow-lg" />
            <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" size="sm" className="w-20 h-20" />
          </div>
        </section>

        {/* Giant Mulai di Sini Button */}
        <div className="flex flex-wrap items-center gap-3 justify-center pt-1">
          <button
            onClick={() => onStartWizard()}
            className="hade-btn-primary w-full sm:w-auto sm:min-w-[340px] py-4 px-10 rounded-full text-lg sm:text-xl font-extrabold inline-flex items-center justify-center gap-3 shadow-xl cursor-pointer"
          >
            <UserPlus className="w-6 h-6 hidden" />
            <span>Mulai di Sini</span>
            <ArrowRight className="w-6 h-6" />
          </button>
          <button
            onClick={onGoStorefront}
            className="py-3.5 px-6 rounded-full bg-white border-2 border-hade-600 text-hade-800 font-bold text-sm hover:bg-emerald-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Mode Toko Web</span>
          </button>
        </div>
      </main>
    </div>
  );
}
