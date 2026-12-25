import React from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Flag,
  Handshake,
  Layers,
  Leaf,
  Pencil,
  ShieldCheck,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useHadeStore } from '../../store/useHadeStore';
import { HaDeBadge, LeafAccent } from '../HaDeLogo';
import { SpunbondBagIllustration } from '../SpunbondBagIllustration';

interface TentangViewProps {
  onOpenContact: () => void;
}

export function TentangView({ onOpenContact }: TentangViewProps) {
  const { settings } = useHadeStore();

  return (
    <div className="space-y-6 pb-10">
      {/* Hero */}
      <section className="hade-hero-gradient rounded-3xl border border-emerald-200 p-6 sm:p-9 relative overflow-hidden">
        <LeafAccent className="absolute top-4 right-10 w-9 h-5 opacity-60" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-hade-700">— Tentang Kami</div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-neutral-950 leading-tight">
              Tentang Kami
              <br />
              <span className="text-hade-800">{settings.companyName}</span>
            </h1>
            <p className="text-sm text-neutral-700 max-w-xl leading-relaxed">
              {settings.brandName} adalah distributor terpercaya tas spunbond (non-woven) untuk kebutuhan promosi, retail, event, dan bisnis. Kami menyediakan berbagai model, ukuran, warna, serta layanan custom sablon dengan kualitas premium.
            </p>
          </div>
          <div className="lg:col-span-5 flex items-end justify-center -space-x-6">
            <SpunbondBagIllustration model="HLS" colorHex="#f8fafc" printStyle="hade" size="md" className="w-28 h-28 sm:w-36 sm:h-36 -rotate-3" />
            <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" printStyle="hade" size="lg" className="w-36 h-36 sm:w-44 sm:h-44 z-10" />
            <SpunbondBagIllustration model="HLS" colorHex="#f5deb3" printStyle="hade" size="md" className="w-28 h-28 sm:w-36 sm:h-36 rotate-3" />
          </div>
        </div>
      </section>

      {/* 4 Trust Badges */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { icon: Handshake, title: 'Distributor', sub: 'Resmi & Terpercaya' },
          { icon: ShieldCheck, title: 'Kualitas', sub: 'Premium 75 GSM' },
          { icon: Layers, title: 'Pilihan Model', sub: 'Lengkap' },
          { icon: Pencil, title: 'Layanan', sub: 'Custom & Sablon' },
        ].map((item) => (
          <div key={item.title} className="hade-card rounded-2xl p-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-hade-700 flex items-center justify-center shrink-0">
              <item.icon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-neutral-900">{item.title}</div>
              <div className="text-xs text-neutral-500">{item.sub}</div>
            </div>
          </div>
        ))}
      </section>

      {/* Storefront illustration + Profil Perusahaan table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 hade-card rounded-3xl overflow-hidden flex flex-col">
          {/* Stylized HADE storefront facade */}
          <div className="bg-neutral-900 px-6 py-7 flex items-center gap-3.5 border-b-8 border-red-600">
            <HaDeBadge size={54} />
            <div>
              <div className="text-2xl font-extrabold text-white tracking-tight leading-none">{settings.brandName}</div>
              <div className="text-sm italic text-emerald-300 font-semibold mt-1">{settings.tagline}</div>
            </div>
          </div>
          <div className="flex-1 bg-gradient-to-b from-emerald-50 to-white p-6 flex items-end justify-center gap-2">
            <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" size="sm" />
            <SpunbondBagIllustration model="HLS" colorHex="#e11d27" size="sm" />
            <SpunbondBagIllustration model="OVAL" colorHex="#fde014" size="sm" />
            <SpunbondBagIllustration model="THERMAL" colorHex="#1e3a5f" size="sm" />
          </div>
        </div>

        <div className="lg:col-span-7 hade-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-xl font-extrabold text-neutral-950">
            <Building2 className="w-6 h-6 text-hade-700" />
            Profil Perusahaan
          </div>
          <div className="divide-y divide-emerald-100 text-sm">
            {[
              ['Nama Perusahaan', settings.companyName],
              ['Brand', settings.brandName],
              ['Bidang Usaha', 'Distributor Tas Spunbond (Non-Woven)'],
              ['Kategori', 'Food · Retail · Bags · Printing · Packaging'],
              ['Alamat', settings.address],
              ['Status', settings.npwpStatus],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-1 sm:grid-cols-12 gap-1 py-2.5">
                <div className="sm:col-span-4 font-bold text-neutral-700">{k}</div>
                <div className="sm:col-span-8 text-neutral-900 font-medium">: {v}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Visi & Misi */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="hade-card rounded-3xl p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-xl font-extrabold text-neutral-950">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-hade-700 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            Visi
          </div>
          <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
            Menjadi pusat kebutuhan tas spunbond terlengkap, terpercaya, dan terdepan di Indonesia.
          </p>
        </div>

        <div className="hade-card rounded-3xl p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-xl font-extrabold text-neutral-950">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-hade-700 flex items-center justify-center">
              <Flag className="w-5 h-5" />
            </div>
            Misi
          </div>
          <ul className="space-y-2 text-sm text-neutral-700">
            {[
              'Menyediakan produk berkualitas, lengkap, dan kompetitif.',
              'Memberikan layanan custom sablon yang cepat dan presisi.',
              'Mendukung kebutuhan promosi dan kemasan ramah lingkungan.',
              'Membangun kemitraan jangka panjang yang saling menguntungkan.',
            ].map((m) => (
              <li key={m} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-hade-700 shrink-0 mt-0.5" />
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Nilai Perusahaan */}
      <section className="space-y-4">
        <div className="flex items-center justify-center gap-3">
          <div className="h-px flex-1 max-w-32 bg-hade-300" />
          <div className="inline-flex items-center gap-2 text-xl font-extrabold text-neutral-950">
            <Leaf className="w-5 h-5 text-hade-700" />
            Nilai Perusahaan
          </div>
          <div className="h-px flex-1 max-w-32 bg-hade-300" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {[
            { icon: ShieldCheck, title: 'Kualitas', desc: 'Produk tebal, kuat, dan tahan lama' },
            { icon: Users, title: 'Layanan', desc: 'Responsif, cepat, dan profesional' },
            { icon: Handshake, title: 'Kepercayaan', desc: 'Transparan dan dapat diandalkan' },
            { icon: Leaf, title: 'Ramah Lingkungan', desc: 'Mendukung pengurangan plastik' },
            { icon: TrendingUp, title: 'Bertumbuh Bersama', desc: 'Maju bersama mitra dan pelanggan' },
          ].map((v, idx) => (
            <div
              key={v.title}
              className={`hade-card rounded-2xl p-4 text-center space-y-1.5 ${idx === 4 ? 'col-span-2 sm:col-span-1' : ''}`}
            >
              <div className="w-11 h-11 rounded-full bg-emerald-50 text-hade-700 flex items-center justify-center mx-auto">
                <v.icon className="w-5 h-5" />
              </div>
              <div className="text-sm font-extrabold text-neutral-900">{v.title}</div>
              <div className="text-xs text-neutral-600 leading-snug">{v.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Dark Green Collaboration CTA */}
      <section className="rounded-3xl hade-header-gradient text-white p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg">
        <div className="flex items-center -space-x-4 shrink-0">
          <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" printStyle="hade" size="md" />
          <SpunbondBagIllustration model="HLS" colorHex="#ffffff" printStyle="hade" size="sm" />
        </div>
        <div className="flex-1 text-center md:text-left space-y-1.5">
          <h3 className="text-2xl font-extrabold leading-tight">
            Mari Berkolaborasi Bersama {settings.brandName}
          </h3>
          <p className="text-sm text-emerald-100">
            Wujudkan kebutuhan tas spunbond untuk bisnis, event, dan promosi Anda.
          </p>
        </div>
        <button
          onClick={onOpenContact}
          className="px-6 py-3 rounded-full bg-white text-hade-900 font-extrabold text-sm hover:bg-emerald-50 transition inline-flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <span>Hubungi Kami</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    </div>
  );
}
