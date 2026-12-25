import React, { useState } from 'react';
import {
  Calendar,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { useHadeStore } from '../../store/useHadeStore';
import { SpunbondBagIllustration } from '../SpunbondBagIllustration';
import { LeafAccent } from '../HaDeLogo';

export function KontakView() {
  const { settings, addContactMessage } = useHadeStore();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [subject, setSubject] = useState('Pertanyaan Produk & Harga Grosir');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim() || !message.trim()) return;
    addContactMessage({ name, contact, subject, message });
    setName('');
    setContact('');
    setMessage('');
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Hero */}
      <section className="hade-hero-gradient rounded-3xl border border-emerald-200 p-6 sm:p-9 relative overflow-hidden">
        <LeafAccent className="absolute top-3 left-[46%] w-8 h-5 opacity-55" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 space-y-2.5">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-hade-800">Kontak Kami</h1>
            <p className="text-sm sm:text-base text-neutral-700 max-w-md leading-relaxed">
              Hubungi tim <strong>{settings.brandName}</strong> untuk informasi produk, harga grosir, custom sablon, kerja sama, atau kebutuhan bisnis Anda.
            </p>
            <div className="h-1.5 w-20 rounded-full bg-hade-700" />
          </div>
          <div className="lg:col-span-6 flex items-end justify-center -space-x-6">
            <SpunbondBagIllustration model="HLS" colorHex="#f8fafc" printStyle="hade" size="md" className="w-28 h-28 sm:w-36 sm:h-36 -rotate-3" />
            <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" printStyle="hade" size="lg" className="w-36 h-36 sm:w-44 sm:h-44 z-10" />
            <SpunbondBagIllustration model="HLS" colorHex="#f5deb3" printStyle="hade" size="md" className="w-28 h-28 sm:w-36 sm:h-36 rotate-3" />
          </div>
        </div>
      </section>

      {/* 4 Quick Contact Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { icon: MessageCircle, title: 'WhatsApp', sub: 'Chat Cepat' },
          { icon: Mail, title: 'Email', sub: settings.email },
          { icon: Phone, title: 'Telepon', sub: settings.phone },
          { icon: MapPin, title: 'Lokasi Toko', sub: 'Bogor, Jawa Barat' },
        ].map((item) => (
          <div key={item.title} className="hade-card rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-hade-700 flex items-center justify-center shrink-0">
              <item.icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-neutral-900">{item.title}</div>
              <div className="text-xs text-neutral-500 truncate">{item.sub}</div>
            </div>
          </div>
        ))}
      </section>

      {/* Form + Info */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-7 hade-card rounded-3xl p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-neutral-950 flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-hade-700" />
            Kirim Pesan ke Kami
          </h2>
          <div className="space-y-1">
            <label className="text-xs font-extrabold text-neutral-800">
              Nama Lengkap <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masukkan nama Anda"
              className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-hade-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-extrabold text-neutral-800">
              Email / WhatsApp <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Contoh: 0812 3456 7890"
              className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-hade-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-extrabold text-neutral-800">Subjek</label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-hade-500"
            >
              <option>Pertanyaan Produk & Harga Grosir</option>
              <option>Custom Sablon & Desain Logo</option>
              <option>Kerja Sama / Pengadaan Perusahaan</option>
              <option>Status Pesanan & Pengiriman</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-extrabold text-neutral-800">
              Pesan <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tulis pesan atau pertanyaan Anda..."
              className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-hade-500 resize-none"
            />
          </div>
          <button
            type="submit"
            className="hade-btn-primary w-full py-3 rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Kirim Pesan</span>
          </button>
        </form>

        <div className="lg:col-span-5 hade-card rounded-3xl p-6 space-y-5">
          <h2 className="text-xl font-extrabold text-neutral-950">Informasi Kontak</h2>
          <div className="space-y-4">
            {[
              { icon: MessageCircle, title: 'WhatsApp Business', value: settings.whatsapp, sub: 'Chat cepat & konsultasi produk' },
              { icon: Phone, title: 'Telepon', value: settings.phone, sub: 'Senin – Sabtu, 08.00 – 17.00 WIB' },
              { icon: Mail, title: 'Email', value: settings.email, sub: 'Respon maks. 1×24 jam' },
              { icon: MapPin, title: 'Alamat Toko / Kantor', value: settings.companyName, sub: settings.address },
            ].map((c) => (
              <div key={c.title} className="flex items-start gap-3 pb-3 border-b border-emerald-50 last:border-none last:pb-0">
                <div className="w-10 h-10 rounded-xl bg-hade-700 text-white flex items-center justify-center shrink-0">
                  <c.icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-neutral-500">{c.title}</div>
                  <div className="text-sm font-extrabold text-neutral-900">{c.value}</div>
                  <div className="text-xs text-neutral-600">{c.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hours + Map Card */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <div className="md:col-span-4 hade-card rounded-3xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-lg font-extrabold text-neutral-950">
            <Calendar className="w-5 h-5 text-hade-700" />
            Jam Operasional
          </div>
          <div className="text-sm font-bold text-neutral-900">{settings.operatingHours}</div>
          <div className="text-sm text-neutral-600">{settings.holidayInfo}</div>
        </div>

        <div className="md:col-span-8 hade-card rounded-3xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-lg font-extrabold text-neutral-950">
              <MapPin className="w-5 h-5 text-hade-700" />
              Lokasi Kami
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-hade-700">
              Bogor, Jawa Barat <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </div>
          {/* Clean styled map illustration */}
          <div className="relative h-44 rounded-2xl overflow-hidden bg-gradient-to-br from-emerald-50 via-slate-100 to-emerald-100/70 border border-emerald-200 flex items-center justify-center">
            <div
              className="absolute inset-0 opacity-35"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />
            <div className="absolute w-full h-3 bg-white/85 -rotate-6 shadow-sm" />
            <div className="absolute h-full w-3 bg-white/85 rotate-12 shadow-sm" />
            <div className="relative z-10 flex items-center gap-2 bg-white px-4 py-2.5 rounded-2xl shadow-lg border border-emerald-200">
              <span className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </span>
              <div>
                <div className="text-xs font-extrabold text-neutral-950">{settings.brandName}</div>
                <div className="text-[11px] text-neutral-500">{settings.tagline}</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
