import React, { useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Minus,
  Plus,
  QrCode,
  Search,
  ShoppingCart,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { HADE_SIZES } from '../data/seed';
import { useHadeStore } from '../store/useHadeStore';
import { formatRupiah, generateDocNumber } from '../lib/engines';
import { SpunbondBagIllustration } from './SpunbondBagIllustration';
import { QrCodeSvg } from './QrCodeSvg';
import { SalesOrder } from '../types/hade';

/* 1. CART DRAWER */
export function CartDrawer({
  open,
  onClose,
  onCheckoutSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onCheckoutSuccess: (orderNo: string) => void;
}) {
  const { cart, activeMember, settings, orders, updateCartQty, removeFromCart, clearCart, addOrder, showToast } =
    useHadeStore();

  if (!open) return null;

  const subtotal = cart.reduce((acc, i) => acc + (i.unitPrice + (i.sablonUnitFee || 0)) * i.qty, 0);
  const memberDiscPct = activeMember?.discountPct || 0;
  const memberDisc = Math.round((subtotal * memberDiscPct) / 100);
  const total = subtotal - memberDisc;

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const orderNo = generateDocNumber('HD', 568 + orders.length, true);
    const ord: SalesOrder = {
      id: `ord-${Date.now()}`,
      orderNo,
      invoiceNo: generateDocNumber(settings.invPrefix, orders.length + 1),
      suratJalanNo: generateDocNumber(settings.sjPrefix, orders.length + 1),
      date: new Date().toISOString(),
      customerName: activeMember?.name || 'Pelanggan Umum',
      customerPhone: activeMember?.phone || '-',
      memberId: activeMember?.id,
      deliveryType: 'Ambil di Toko',
      paymentMethod: 'QRIS',
      paymentStatus: 'Diproses',
      items: cart,
      subtotal,
      memberDiscountPct: memberDiscPct,
      memberDiscountAmount: memberDisc,
      voucherDiscountAmount: 0,
      taxRate: 0,
      taxAmount: 0,
      grandTotal: total,
      estimatedReady: 'Hari ini, 16:00 WIB',
      source: 'Web',
    };
    addOrder(ord);
    clearCart();
    onClose();
    showToast(`Pesanan ${orderNo} berhasil dibuat!`);
    onCheckoutSuccess(orderNo);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        <div className="hade-header-gradient text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-extrabold text-base">
            <ShoppingCart className="w-5 h-5" />
            Keranjang Belanja ({cart.reduce((a, b) => a + b.qty, 0)} pcs)
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer" aria-label="Tutup">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-neutral-500 gap-2 py-12">
              <ShoppingCart className="w-12 h-12 text-emerald-200" />
              <div className="font-bold text-neutral-800">Keranjang masih kosong</div>
              <p className="text-xs max-w-xs">Pilih tas spunbond favorit Anda di katalog untuk mulai memesan.</p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="rounded-2xl border border-emerald-100 p-3 flex gap-3 items-center bg-emerald-50/25">
                <div className="w-16 h-16 rounded-xl bg-white border border-emerald-100 flex items-center justify-center shrink-0">
                  <SpunbondBagIllustration model={item.model} colorHex={item.colorHex} size="xs" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-extrabold text-xs sm:text-sm text-neutral-900 truncate">{item.name}</div>
                  <div className="text-[11px] text-neutral-500">{item.size} · {item.color} · {item.orderType}</div>
                  <div className="text-xs font-extrabold text-red-600 tabular-nums mt-0.5">
                    {formatRupiah(item.unitPrice + (item.sablonUnitFee || 0))} /pcs
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-white">
                      <button
                        onClick={() => updateCartQty(item.id, item.qty - 1)}
                        className="w-7 h-7 flex items-center justify-center hover:bg-emerald-50 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-extrabold tabular-nums">{item.qty}</span>
                      <button
                        onClick={() => updateCartQty(item.id, item.qty + 1)}
                        className="w-7 h-7 flex items-center justify-center hover:bg-emerald-50 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-emerald-100 p-4 space-y-2.5 bg-white">
          <div className="flex justify-between text-xs text-neutral-600">
            <span>Subtotal</span>
            <span className="font-bold tabular-nums">{formatRupiah(subtotal)}</span>
          </div>
          {memberDisc > 0 && (
            <div className="flex justify-between text-xs text-hade-700 font-bold">
              <span>Diskon Member {activeMember?.level} ({memberDiscPct}%)</span>
              <span className="tabular-nums">{formatRupiah(-memberDisc)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-extrabold text-neutral-950 pt-1">
            <span>Total</span>
            <span className="text-hade-800 tabular-nums">{formatRupiah(total)}</span>
          </div>
          <button
            disabled={cart.length === 0}
            onClick={handleCheckout}
            className="hade-btn-primary w-full py-3 rounded-full text-sm font-extrabold disabled:opacity-40 cursor-pointer"
          >
            Checkout Sekarang →
          </button>
        </div>
      </div>
    </div>
  );
}

/* 2. MEMBER PICKER / REGISTRATION MODAL */
export function MemberModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { members, activeMember, setActiveMember, addMember, showToast } = useHadeStore();
  const [tab, setTab] = useState<'pilih' | 'daftar'>('pilih');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  if (!open) return null;

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    const created = addMember({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || '-',
      address: address.trim() || 'Bogor',
      level: 'Bronze',
      discountPct: 2,
    });
    setActiveMember(created);
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="hade-header-gradient text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-extrabold">
            <Crown className="w-5 h-5 text-amber-300" />
            Member HADE INDONESIA
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex border-b border-emerald-100">
          <button
            onClick={() => setTab('pilih')}
            className={`flex-1 py-2.5 text-xs font-extrabold cursor-pointer ${
              tab === 'pilih' ? 'border-b-2 border-hade-700 text-hade-800 bg-emerald-50/40' : 'text-neutral-500'
            }`}
          >
            Pilih Member Aktif ({members.length})
          </button>
          <button
            onClick={() => setTab('daftar')}
            className={`flex-1 py-2.5 text-xs font-extrabold cursor-pointer ${
              tab === 'daftar' ? 'border-b-2 border-hade-700 text-hade-800 bg-emerald-50/40' : 'text-neutral-500'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5 inline mr-1" /> Daftar Member Baru
          </button>
        </div>
        <div className="p-4 overflow-y-auto flex-1 space-y-2.5">
          {tab === 'pilih' ? (
            <>
              <button
                onClick={() => {
                  setActiveMember(null);
                  showToast('Beralih ke mode Pelanggan Umum (tanpa diskon member)', 'info');
                  onClose();
                }}
                className={`w-full rounded-2xl border-2 p-3 text-left text-xs font-bold cursor-pointer ${
                  !activeMember ? 'border-hade-600 bg-emerald-50' : 'border-neutral-200 hover:border-hade-300'
                }`}
              >
                Pelanggan Umum (Tanpa Diskon Member)
              </button>
              {members.map((m) => {
                const selected = activeMember?.id === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      setActiveMember(m);
                      showToast(`Member aktif: ${m.name} (Diskon ${m.discountPct}%)`);
                      onClose();
                    }}
                    className={`w-full rounded-2xl border-2 p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer ${
                      selected ? 'border-hade-600 bg-emerald-50/70' : 'border-neutral-200 hover:border-hade-300'
                    }`}
                  >
                    <div>
                      <div className="font-extrabold text-sm text-neutral-950 flex items-center gap-2">
                        {m.name}
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-hade-700 text-white font-bold">
                          {m.level} · -{m.discountPct}%
                        </span>
                      </div>
                      <div className="text-[11px] text-neutral-500 mt-0.5">{m.code} · {m.phone}</div>
                    </div>
                    {selected && <CheckCircle2 className="w-5 h-5 text-hade-700 shrink-0" />}
                  </button>
                );
              })}
            </>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-neutral-700">Nama Lengkap *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full mt-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-neutral-700">No. WhatsApp *</label>
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full mt-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-neutral-700">Email</label>
                <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full mt-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold text-neutral-700">Alamat</label>
                <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full mt-1 rounded-xl border border-neutral-200 px-3 py-2 text-sm" />
              </div>
              <button type="submit" className="hade-btn-primary w-full py-3 rounded-full text-sm font-extrabold cursor-pointer">
                Daftar & Aktifkan Diskon Bronze (2%)
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* 3. SIZE GUIDE MODAL */
export function SizeGuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative bg-white rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden">
        <div className="hade-header-gradient text-white px-5 py-4 flex items-center justify-between">
          <div className="font-extrabold">Panduan Ukuran Tas Spunbond (P × L × T cm)</div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-x-auto">
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-emerald-50 text-hade-900">
                <th className="text-left p-2.5 rounded-l-xl font-extrabold">Size</th>
                <th className="text-left p-2.5 font-extrabold">Dimensi (cm)</th>
                <th className="text-left p-2.5 rounded-r-xl font-extrabold">Rekomendasi Kegunaan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-50">
              {HADE_SIZES.map((s) => (
                <tr key={s.dim}>
                  <td className="p-2.5 font-extrabold text-hade-800">{s.label}</td>
                  <td className="p-2.5 font-mono tabular-nums">{s.dim} cm</td>
                  <td className="p-2.5 text-neutral-600">
                    {s.group === 'S'
                      ? 'Souvenir, kosmetik, bakery kecil, apotek'
                      : s.group === 'M'
                      ? 'Retail pakaian, map A4, snack box & event'
                      : s.group === 'L'
                      ? 'Box nasi/catering, katalog besar, belanja'
                      : 'Dus sepatu, hampers besar, frozen food jumbo'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* 4. ORDER TRACKER MODAL */
export function OrderTrackerModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { orders } = useHadeStore();
  const [query, setQuery] = useState('HD-241223-000568');
  if (!open) return null;

  const found = orders.find(
    (o) =>
      o.orderNo.toLowerCase().includes(query.trim().toLowerCase()) ||
      o.customerPhone.replace(/\s/g, '').includes(query.replace(/\s/g, ''))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="hade-header-gradient text-white px-5 py-4 flex items-center justify-between">
          <div className="font-extrabold">Cek Status Pesanan</div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-2 border border-emerald-200 rounded-2xl px-3 py-2 bg-emerald-50/40">
            <Search className="w-4 h-4 text-hade-700" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Masukkan No. Pesanan (HD-...) atau No. WA"
              className="flex-1 bg-transparent text-sm focus:outline-none"
            />
          </div>
          {found ? (
            <div className="rounded-2xl border border-emerald-200 p-4 space-y-2 text-xs sm:text-sm bg-emerald-50/30">
              <div className="flex items-center justify-between">
                <span className="font-mono font-extrabold text-neutral-950">{found.orderNo}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                  {found.paymentStatus}
                </span>
              </div>
              <div>Pemesan: <strong>{found.customerName}</strong> ({found.customerPhone})</div>
              <div>Produk: <strong>{found.items[0]?.name} ({found.items[0]?.qty} pcs)</strong></div>
              <div>Pengambilan: <strong>{found.deliveryType}</strong> · {found.estimatedReady}</div>
              <div className="pt-2 border-t border-emerald-100 flex justify-between font-extrabold text-hade-900">
                <span>Total</span>
                <span className="tabular-nums">{formatRupiah(found.grandTotal)}</span>
              </div>
            </div>
          ) : (
            <div className="text-center text-sm text-neutral-500 py-4">
              Pesanan tidak ditemukan. Coba <span className="font-mono font-bold">HD-241223-000568</span>.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* 5. QR MEMBER MODAL */
export function QrMemberModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { activeMember } = useHadeStore();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative bg-white rounded-3xl max-w-sm w-full shadow-2xl overflow-hidden text-center">
        <div className="hade-header-gradient text-white px-5 py-4 flex items-center justify-between">
          <div className="font-extrabold inline-flex items-center gap-2">
            <QrCode className="w-5 h-5" /> Kartu QR Member
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 flex flex-col items-center gap-3">
          <QrCodeSvg value={activeMember?.code || 'HADE-GUEST'} size={190} showCenterLogo />
          <div className="font-extrabold text-lg text-neutral-950">{activeMember?.name || 'Pelanggan Umum'}</div>
          {activeMember && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-hade-900 text-xs font-extrabold">
              <Crown className="w-3.5 h-3.5" /> {activeMember.level} · Diskon {activeMember.discountPct}%
            </div>
          )}
          <div className="font-mono text-xs text-neutral-500">{activeMember?.code || 'Daftar member untuk poin & diskon'}</div>
        </div>
      </div>
    </div>
  );
}
