import React, { useEffect, useState } from 'react';
import {
  Building2,
  Clock,
  Crown,
  Package,
  Palette,
  RefreshCcw,
  Save,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react';
import { useHadeStore } from '../../store/useHadeStore';
import { formatIndonesianClock, formatRupiah } from '../../lib/engines';
import { ErpPage } from '../../types/hade';

/* =================== DASHBOARD ERP =================== */
export function ErpDashboardView({ onNavigate }: { onNavigate: (page: ErpPage) => void }) {
  const { products, orders, sablonOrders, members, suppliers, employees } = useHadeStore();

  const totalRevenue = orders.reduce((a, b) => a + b.grandTotal, 0);
  const totalStock = products.reduce((a, b) => a + b.stockGudang + b.stockEtalase, 0);
  const totalPayable = suppliers.reduce((a, b) => a + b.balancePayable, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { label: 'Total Omzet Pesanan', value: formatRupiah(totalRevenue), sub: `${orders.length} transaksi`, icon: Wallet, action: () => onNavigate('kasir') },
          { label: 'Total Stok Tersedia', value: `${totalStock.toLocaleString('id-ID')} pcs`, sub: `${products.length} SKU aktif`, icon: Package, action: () => onNavigate('stok_gudang') },
          { label: 'Antrian Sablon', value: `${sablonOrders.length} SPK`, sub: 'Produksi berjalan', icon: Palette, action: () => onNavigate('sablon') },
          { label: 'Hutang Suplier', value: formatRupiah(totalPayable), sub: `${suppliers.length} suplier aktif`, icon: Building2, action: () => onNavigate('suplier') },
        ].map((k) => (
          <button key={k.label} onClick={k.action} className="hade-card hade-card-hover rounded-2xl p-4 text-left space-y-1 cursor-pointer">
            <div className="flex items-center justify-between text-xs font-bold text-neutral-500">
              <span>{k.label}</span>
              <k.icon className="w-4.5 h-4.5 text-hade-700" />
            </div>
            <div className="text-xl font-extrabold text-neutral-950 tabular-nums">{k.value}</div>
            <div className="text-[11px] text-hade-700 font-semibold">{k.sub}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="hade-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-neutral-950">Pesanan Terbaru</h3>
            <button onClick={() => onNavigate('kasir')} className="text-xs font-bold text-hade-700 hover:underline cursor-pointer">Buka POS →</button>
          </div>
          <div className="divide-y divide-emerald-50 text-xs">
            {orders.slice(0, 5).map((o) => (
              <div key={o.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-mono font-bold text-neutral-900">{o.orderNo}</div>
                  <div className="text-neutral-500">{o.customerName} · {o.source}</div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-hade-900 tabular-nums">{formatRupiah(o.grandTotal)}</div>
                  <div className="text-[10px] font-bold text-amber-700">{o.paymentStatus}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="hade-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-neutral-950">Ringkasan SDM & Member</h3>
            <button onClick={() => onNavigate('karyawan')} className="text-xs font-bold text-hade-700 hover:underline cursor-pointer">Kelola HR →</button>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl bg-emerald-50 p-4 flex items-center gap-3">
              <Crown className="w-7 h-7 text-hade-700" />
              <div>
                <div className="text-xl font-extrabold text-neutral-950">{members.length}</div>
                <div className="text-neutral-600 font-semibold">Member Aktif</div>
              </div>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-4 flex items-center gap-3">
              <Users className="w-7 h-7 text-hade-700" />
              <div>
                <div className="text-xl font-extrabold text-neutral-950">{employees.length}</div>
                <div className="text-neutral-600 font-semibold">Karyawan</div>
              </div>
            </div>
          </div>
          <button
            onClick={() => onNavigate('perbandingan')}
            className="w-full py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-extrabold flex items-center justify-center gap-2 hover:bg-slate-800 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-amber-300" /> Lihat Perbandingan Pricelist Pabrik JS vs WC →
          </button>
        </div>
      </div>
    </div>
  );
}

/* =================== MEMBER & SUPLIER =================== */
export function ErpMemberView() {
  const { members, addMember } = useHadeStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    addMember({ name, phone, email: '-', address: 'Bogor', level: 'Bronze', discountPct: 2 });
    setName('');
    setPhone('');
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleAdd} className="hade-card rounded-3xl p-4 flex flex-wrap gap-2.5 items-end text-xs">
        <div className="flex-1 min-w-[160px]">
          <label className="font-bold text-neutral-700">Nama Member Baru</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2" />
        </div>
        <div className="w-44">
          <label className="font-bold text-neutral-700">No. WhatsApp</label>
          <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2" />
        </div>
        <button type="submit" className="hade-btn-primary px-5 py-2.5 rounded-xl font-extrabold cursor-pointer">
          + Tambah Member
        </button>
      </form>

      <div className="hade-card rounded-3xl p-5 overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[620px]">
          <thead>
            <tr className="bg-emerald-50 text-hade-900">
              <th className="p-2.5 text-left rounded-l-xl">Kode</th>
              <th className="p-2.5 text-left">Nama Member</th>
              <th className="p-2.5 text-left">No. WA</th>
              <th className="p-2.5 text-center">Level</th>
              <th className="p-2.5 text-right">Total Belanja</th>
              <th className="p-2.5 text-right rounded-r-xl">Poin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-50">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="p-2.5 font-mono font-bold">{m.code}</td>
                <td className="p-2.5 font-extrabold text-neutral-900">{m.name}</td>
                <td className="p-2.5">{m.phone}</td>
                <td className="p-2.5 text-center">
                  <span className="px-2.5 py-0.5 rounded-full bg-hade-700 text-white text-[10px] font-bold">
                    {m.level} (-{m.discountPct}%)
                  </span>
                </td>
                <td className="p-2.5 text-right font-bold tabular-nums">{formatRupiah(m.totalSpent)}</td>
                <td className="p-2.5 text-right font-bold tabular-nums text-hade-800">{m.points.toLocaleString('id-ID')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ErpSupplierView() {
  const { suppliers } = useHadeStore();
  return (
    <div className="hade-card rounded-3xl p-5 overflow-x-auto">
      <h2 className="text-lg font-extrabold text-neutral-950 mb-3">Data Suplier & Rekap Hutang Dagang</h2>
      <table className="w-full text-xs border-collapse min-w-[680px]">
        <thead>
          <tr className="bg-emerald-50 text-hade-900">
            <th className="p-2.5 text-left rounded-l-xl">Kode</th>
            <th className="p-2.5 text-left">Nama Suplier</th>
            <th className="p-2.5 text-left">Kategori</th>
            <th className="p-2.5 text-left">Kota / Telp</th>
            <th className="p-2.5 text-center">Termin</th>
            <th className="p-2.5 text-right rounded-r-xl">Saldo Hutang</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-emerald-50">
          {suppliers.map((s) => (
            <tr key={s.id}>
              <td className="p-2.5 font-mono font-bold">{s.code}</td>
              <td className="p-2.5 font-extrabold text-neutral-900">{s.name}</td>
              <td className="p-2.5">{s.category}</td>
              <td className="p-2.5">{s.city} · {s.phone}</td>
              <td className="p-2.5 text-center">{s.terminDays} hr</td>
              <td className="p-2.5 text-right font-extrabold tabular-nums text-red-600">{formatRupiah(s.balancePayable)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* =================== HR, ABSENSI & PAYROLL =================== */
export function ErpHrView() {
  const { employees, attendance, clockInEmployee } = useHadeStore();
  const [nikInput, setNikInput] = useState('KHI-2024-001');
  const [clockMsg, setClockMsg] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(t);
  }, []);

  const handleClockIn = (e: React.FormEvent) => {
    e.preventDefault();
    const res = clockInEmployee(nikInput);
    setClockMsg(res.msg);
  };

  return (
    <div className="space-y-5">
      {/* Absensi Kiosk Widget */}
      <div className="hade-header-gradient text-white rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
            <Clock className="w-4 h-4" /> Absensi Digital Karyawan
          </div>
          <div className="text-2xl font-extrabold mt-0.5">{formatIndonesianClock(now)}</div>
          <div className="text-xs text-emerald-100 mt-0.5">Datang tepat waktu, jaga kualitas spunbond HADE INDONESIA!</div>
        </div>
        <form onSubmit={handleClockIn} className="flex items-center gap-2">
          <input
            value={nikInput}
            onChange={(e) => setNikInput(e.target.value)}
            placeholder="Masukkan NIK"
            className="rounded-xl px-3.5 py-2 text-xs font-mono font-bold text-neutral-900 bg-white w-40"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-amber-400 text-neutral-950 font-extrabold text-xs hover:bg-amber-300 cursor-pointer">
            Clock In
          </button>
        </form>
        {clockMsg && <div className="w-full text-xs font-bold text-amber-200">{clockMsg}</div>}
      </div>

      {/* Daftar Karyawan & Payroll */}
      <div className="hade-card rounded-3xl p-5 overflow-x-auto">
        <h3 className="font-extrabold text-sm text-neutral-950 mb-3">Daftar Karyawan & Estimasi Gaji</h3>
        <table className="w-full text-xs border-collapse min-w-[680px]">
          <thead>
            <tr className="bg-emerald-50 text-hade-900">
              <th className="p-2.5 text-left rounded-l-xl">NIK</th>
              <th className="p-2.5 text-left">Nama</th>
              <th className="p-2.5 text-left">Jabatan / Divisi</th>
              <th className="p-2.5 text-center">Kontrak</th>
              <th className="p-2.5 text-right">Gaji Pokok</th>
              <th className="p-2.5 text-right">Tunjangan</th>
              <th className="p-2.5 text-right rounded-r-xl">Total THP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-50">
            {employees.map((e) => (
              <tr key={e.id}>
                <td className="p-2.5 font-mono font-bold">{e.nik}</td>
                <td className="p-2.5 font-extrabold text-neutral-900">{e.name}</td>
                <td className="p-2.5">{e.role} · <span className="text-neutral-500">{e.division}</span></td>
                <td className="p-2.5 text-center">
                  <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold text-[10px]">{e.contractType}</span>
                </td>
                <td className="p-2.5 text-right tabular-nums">{formatRupiah(e.baseSalary)}</td>
                <td className="p-2.5 text-right tabular-nums">{formatRupiah(e.allowance)}</td>
                <td className="p-2.5 text-right font-extrabold tabular-nums text-hade-900">{formatRupiah(e.baseSalary + e.allowance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Log Absensi */}
      <div className="hade-card rounded-3xl p-5">
        <h3 className="font-extrabold text-sm text-neutral-950 mb-3">Rekap Kehadiran Hari Ini</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {attendance.slice(0, 8).map((a) => (
            <div key={a.id} className="rounded-2xl border border-emerald-100 p-3 flex items-center justify-between">
              <div>
                <div className="font-extrabold text-neutral-900">{a.name}</div>
                <div className="font-mono text-[10px] text-neutral-500">{a.nik} · {a.clockIn}</div>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${a.status === 'Hadir' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                {a.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =================== PENGATURAN GLOBAL =================== */
export function ErpSettingsView() {
  const { settings, updateSettings, resetAllData } = useHadeStore();
  const [draft, setDraft] = useState(settings);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(draft);
  };

  return (
    <form onSubmit={handleSave} className="hade-card rounded-3xl p-5 sm:p-6 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 pb-3">
        <h2 className="text-lg font-extrabold text-neutral-950">Pengaturan Global ERP & Toko</h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={resetAllData}
            className="px-3.5 py-2 rounded-xl border border-rose-300 text-rose-700 font-bold inline-flex items-center gap-1.5 hover:bg-rose-50 cursor-pointer"
          >
            <RefreshCcw className="w-3.5 h-3.5" /> Reset Data Awal
          </button>
          <button type="submit" className="hade-btn-primary px-5 py-2 rounded-xl font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
            <Save className="w-4 h-4" /> Simpan Perubahan
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="font-bold text-neutral-700">Nama Perusahaan</label>
          <input value={draft.companyName} onChange={(e) => setDraft({ ...draft, companyName: e.target.value })} className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2" />
        </div>
        <div>
          <label className="font-bold text-neutral-700">Brand</label>
          <input value={draft.brandName} onChange={(e) => setDraft({ ...draft, brandName: e.target.value })} className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2" />
        </div>
        <div className="md:col-span-2">
          <label className="font-bold text-neutral-700">Alamat Toko / Kantor</label>
          <input value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2" />
        </div>
        <div>
          <label className="font-bold text-neutral-700">WhatsApp Business</label>
          <input value={draft.whatsapp} onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })} className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2" />
        </div>
        <div>
          <label className="font-bold text-neutral-700">Email</label>
          <input value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2" />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-emerald-100">
        <div>
          <label className="font-bold text-neutral-700">Tarif PPN (%)</label>
          <input type="number" step="0.5" value={draft.ppnRate} onChange={(e) => setDraft({ ...draft, ppnRate: Number(e.target.value) || 0 })} className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2 font-bold tabular-nums" />
        </div>
        <div>
          <label className="font-bold text-neutral-700">Markup Online (%)</label>
          <input type="number" value={draft.onlineMarkupPct} onChange={(e) => setDraft({ ...draft, onlineMarkupPct: Number(e.target.value) || 0 })} className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2 font-bold tabular-nums" />
        </div>
        <div>
          <label className="font-bold text-neutral-700">Pembulatan (Rp)</label>
          <input type="number" value={draft.roundingStep} onChange={(e) => setDraft({ ...draft, roundingStep: Number(e.target.value) || 1 })} className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2 font-bold tabular-nums" />
        </div>
        <div>
          <label className="font-bold text-neutral-700">Prefix Invoice</label>
          <input value={draft.invPrefix} onChange={(e) => setDraft({ ...draft, invPrefix: e.target.value })} className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2 font-mono font-bold" />
        </div>
      </div>

      <div className="pt-2 border-t border-emerald-100">
        <div className="font-extrabold text-sm text-neutral-900 mb-2">Tier Harga Dasar Jasa Sablon (Rp)</div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {(
            [
              ['t50', '50–99 pcs'],
              ['t100', '100–999 pcs'],
              ['t1000', '1.000–9.999'],
              ['t10000', '10.000–99.999'],
              ['t100000', '≥100.000 pcs'],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label className="font-bold text-neutral-600">{label}</label>
              <input
                type="number"
                value={draft.sablonTiers[key]}
                onChange={(e) =>
                  setDraft({ ...draft, sablonTiers: { ...draft.sablonTiers, [key]: Number(e.target.value) || 0 } })
                }
                className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2 font-bold tabular-nums"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
