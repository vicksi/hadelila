import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarCheck2,
  CreditCard,
  Download,
  FileSignature,
  FolderKanban,
  IdCard,
  Plus,
  Printer,
  Receipt,
  Save,
  Search,
  Settings,
  Trash2,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useHadeStore } from '../../../store/useHadeStore';
import { formatRupiah, terbilangID } from '../../../lib/engines';
import { exportCsvFile, lsGet, lsSet, SlipContextData } from '../../../lib/erpStorage';
import { MemberLevel } from '../../../types/hade';
import { QrCodeSvg } from '../../QrCodeSvg';
import { HaDeBadge } from '../../HaDeLogo';

/* =================== 1. MANAJEMEN MEMBER — 1:1 REWRITE OF member_524a990b.html =================== */
interface ExtendedMember {
  id: string;
  code: string;
  name: string;
  wa: string;
  address: string;
  totalBelanja: number;
  level: MemberLevel;
  tanggal: string;
  pkp: boolean;
  npwp: string;
  namaPkp: string;
  alamatPkp: string;
  nik: string;
}

export function MemberErpView() {
  const { members, addMember, settings, showToast } = useHadeStore();

  const [list, setList] = useState<ExtendedMember[]>(() => {
    const saved = lsGet<ExtendedMember[]>('member_list_ext', []);
    if (saved.length > 0) return saved;
    return members.map((m) => ({
      id: m.id,
      code: m.code,
      name: m.name,
      wa: m.phone,
      address: m.address,
      totalBelanja: m.totalSpent,
      level: m.level,
      tanggal: m.joinedAt,
      pkp: false,
      npwp: '',
      namaPkp: '',
      alamatPkp: '',
      nik: '',
    }));
  });
  useEffect(() => { lsSet('member_list_ext', list); }, [list]);

  // Form 80% + Tools 20%
  const todayIso = new Date().toISOString().slice(0, 10);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [idMember, setIdMember] = useState(`M2026${String(list.length + 1).padStart(3, '0')}`);
  const [nama, setNama] = useState('');
  const [wa, setWa] = useState('');
  const [alamat, setAlamat] = useState('');
  const [totalBelanja, setTotalBelanja] = useState(0);
  const [tanggal, setTanggal] = useState(todayIso);
  const [isPkp, setIsPkp] = useState(false);
  const [npwp, setNpwp] = useState('');
  const [namaPkp, setNamaPkp] = useState('');
  const [alamatPkp, setAlamatPkp] = useState('');
  const [nik, setNik] = useState('');

  // Tools & Filter
  const [searchId, setSearchId] = useState('');
  const [sortBy, setSortBy] = useState<'code' | 'name' | 'totalBelanja' | 'level' | 'tanggal'>('code');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [filterLevel, setFilterLevel] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const computeLevel = (spent: number): MemberLevel => {
    if (spent >= settings.memberRules.Diamond.minSpent) return 'Diamond';
    if (spent >= settings.memberRules.Gold.minSpent) return 'Gold';
    if (spent >= settings.memberRules.Silver.minSpent) return 'Silver';
    return 'Bronze';
  };
  const autoLv = computeLevel(totalBelanja);

  const resetForm = () => {
    setEditingId(null);
    setIdMember(`M2026${String(list.length + 1).padStart(3, '0')}`);
    setNama(''); setWa(''); setAlamat(''); setTotalBelanja(0); setTanggal(todayIso);
    setIsPkp(false); setNpwp(''); setNamaPkp(''); setAlamatPkp(''); setNik('');
  };

  const handleSave = () => {
    if (!nama.trim()) { showToast('Nama member wajib diisi', 'error'); return; }
    const rec: ExtendedMember = {
      id: editingId || `mbr-${Date.now()}`,
      code: idMember || `M2026${String(list.length + 1).padStart(3, '0')}`,
      name: nama.trim(),
      wa: wa || '-',
      address: alamat || '-',
      totalBelanja,
      level: autoLv,
      tanggal,
      pkp: isPkp,
      npwp: isPkp ? npwp : '',
      namaPkp: isPkp ? namaPkp : '',
      alamatPkp: isPkp ? alamatPkp : '',
      nik: !isPkp ? nik : '',
    };
    if (editingId) {
      setList((p) => p.map((x) => (x.id === editingId ? rec : x)));
      showToast(`Member ${rec.code} diperbarui`);
    } else {
      setList((p) => [rec, ...p]);
      addMember({ name: rec.name, phone: rec.wa, email: '', address: rec.address, level: rec.level, discountPct: settings.memberRules[rec.level].discountPct });
      showToast(`Member ${rec.code} (${rec.level}) ditambahkan`);
    }
    resetForm();
  };

  const loadForEdit = (m: ExtendedMember) => {
    setEditingId(m.id);
    setIdMember(m.code);
    setNama(m.name);
    setWa(m.wa);
    setAlamat(m.address);
    setTotalBelanja(m.totalBelanja);
    setTanggal(m.tanggal);
    setIsPkp(m.pkp);
    setNpwp(m.npwp);
    setNamaPkp(m.namaPkp);
    setAlamatPkp(m.alamatPkp);
    setNik(m.nik);
  };

  const filtered = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    const out = list.filter((m) => {
      if (filterLevel && m.level !== filterLevel) return false;
      if (filterFrom && m.tanggal < filterFrom) return false;
      if (filterTo && m.tanggal > filterTo) return false;
      if (q && !`${m.code} ${m.name} ${m.wa} ${m.npwp}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...out].sort((a, b) => {
      const va = a[sortBy];
      const vb = b[sortBy];
      const mul = sortDir === 'asc' ? 1 : -1;
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * mul;
      return String(va).localeCompare(String(vb), 'id') * mul;
    });
  }, [list, searchId, filterLevel, filterFrom, filterTo, sortBy, sortDir]);

  return (
    <div className="space-y-4 text-xs">
      {/* 80% Form + 20% Tools matching member_524a990b.html */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 no-print">
        <div className="lg:col-span-9 hade-panel-card rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div><label className="font-bold block mb-1">ID Member</label><input value={idMember} readOnly className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-900 font-mono" /></div>
          <div><label className="font-bold block mb-1">Nama *</label><input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama Lengkap" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
          <div><label className="font-bold block mb-1">No. Tlp/WA</label><input value={wa} onChange={(e) => setWa(e.target.value)} placeholder="08xxxxxxxxxx" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
          <div className="sm:col-span-3"><label className="font-bold block mb-1">Alamat</label><textarea rows={2} value={alamat} onChange={(e) => setAlamat(e.target.value)} placeholder="Alamat lengkap" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
          <div><label className="font-bold block mb-1">Total Belanja (Rp)</label><input type="number" value={totalBelanja} onChange={(e) => setTotalBelanja(Number(e.target.value) || 0)} className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 tabular-nums" /></div>
          <div><label className="font-bold block mb-1">Level Member (Otomatis)</label><input value={`${autoLv} (-${settings.memberRules[autoLv].discountPct}%)`} readOnly className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 font-bold text-emerald-700 dark:text-emerald-300" /></div>
          <div><label className="font-bold block mb-1">Tanggal</label><input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
          <div>
            <label className="font-bold block mb-1">Status Pajak</label>
            <select value={isPkp ? 'true' : 'false'} onChange={(e) => setIsPkp(e.target.value === 'true')} className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
              <option value="false">Non-PKP</option><option value="true">PKP</option>
            </select>
          </div>
          {isPkp ? (
            <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div><label className="font-bold block mb-1">NPWP / NIK (OP PKP)</label><input value={npwp} onChange={(e) => setNpwp(e.target.value)} placeholder="99.999.999.9-999.999" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
              <div><label className="font-bold block mb-1">Nama PKP (Faktur)</label><input value={namaPkp} onChange={(e) => setNamaPkp(e.target.value)} placeholder="Nama pada Faktur Pajak" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
              <div className="sm:col-span-2"><label className="font-bold block mb-1">Alamat PKP</label><input value={alamatPkp} onChange={(e) => setAlamatPkp(e.target.value)} placeholder="Alamat Faktur Pajak" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
            </div>
          ) : (
            <div className="sm:col-span-2">
              <label className="font-bold block mb-1">NIK / KTP (opsional, bila ingin faktur)</label>
              <input value={nik} onChange={(e) => setNik(e.target.value)} placeholder="16 digit NIK" className="w-full px-3 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
            </div>
          )}
          <div className="sm:col-span-3 flex justify-end gap-2">
            <button onClick={resetForm} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">Reset</button>
            <button onClick={handleSave} className="px-5 py-2 rounded-lg bg-[#22c55e] text-white font-extrabold cursor-pointer">{editingId ? 'Update' : 'Simpan'}</button>
          </div>
        </div>

        {/* Tools 20% */}
        <div className="lg:col-span-3 hade-panel-card rounded-xl p-3 flex flex-col gap-2">
          <div className="flex gap-1.5">
            <input value={searchId} onChange={(e) => setSearchId(e.target.value)} placeholder="Cari ID / Nama..." className="flex-1 min-w-0 px-2.5 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
            <button
              onClick={() => {
                const hit = list.find((m) => m.code.toLowerCase() === searchId.trim().toLowerCase());
                if (hit) loadForEdit(hit);
              }}
              className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
            >
              Cari/Edit
            </button>
          </div>
          <div className="flex gap-1.5">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="flex-1 px-2 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
              <option value="code">Sort: ID</option><option value="name">Sort: Nama</option><option value="totalBelanja">Sort: Total Belanja</option><option value="level">Sort: Level</option><option value="tanggal">Sort: Tanggal</option>
            </select>
            <select value={sortDir} onChange={(e) => setSortDir(e.target.value as 'asc' | 'desc')} className="px-2 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
              <option value="asc">Asc</option><option value="desc">Desc</option>
            </select>
          </div>
          <button onClick={() => exportCsvFile('member_hade.csv', ['ID', 'Nama', 'PKP', 'NPWP', 'WA', 'Alamat', 'Total Belanja', 'Level', 'Tanggal'], filtered.map((m) => [m.code, m.name, m.pkp ? 'PKP' : 'Non-PKP', m.npwp || m.nik, m.wa, m.address, m.totalBelanja, m.level, m.tanggal]))} className="w-full py-2 rounded-lg bg-[#3b82f6] text-white font-bold cursor-pointer">Export Excel (.csv)</button>
          <button onClick={() => { if (!selectedIds.length) return; setList((p) => p.filter((x) => !selectedIds.includes(x.id))); setSelectedIds([]); showToast('Member terpilih dihapus'); }} disabled={!selectedIds.length} className="w-full py-2 rounded-lg bg-[#ef4444] text-white font-bold disabled:opacity-40 cursor-pointer">Hapus Terpilih ({selectedIds.length})</button>
          <button onClick={() => window.print()} className="w-full py-2 rounded-lg bg-[#f59e0b] text-slate-950 font-bold cursor-pointer">Print (Tabel)</button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="hade-panel-card rounded-xl p-3 flex flex-wrap gap-3 items-end no-print">
        <div>
          <label className="block font-bold mb-1">Level</label>
          <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
            <option value="">Semua</option><option>Bronze</option><option>Silver</option><option>Gold</option><option>Diamond</option>
          </select>
        </div>
        <div><label className="block font-bold mb-1">Dari Tanggal</label><input type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
        <div><label className="block font-bold mb-1">Sampai</label><input type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
        <div className="ml-auto font-bold text-slate-500">Total: {filtered.length} member</div>
      </div>

      {/* Table */}
      <div className="hade-panel-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[860px]">
            <thead>
              <tr className="bg-[#e5e7eb] dark:bg-slate-900 text-[#0b1220] dark:text-slate-100">
                <th className="p-2.5 w-8 border border-slate-200 dark:border-slate-700"><input type="checkbox" checked={filtered.length > 0 && selectedIds.length === filtered.length} onChange={(e) => setSelectedIds(e.target.checked ? filtered.map((m) => m.id) : [])} /></th>
                <th className="p-2.5 text-left border border-slate-200 dark:border-slate-700">ID</th>
                <th className="p-2.5 text-left border border-slate-200 dark:border-slate-700">Nama</th>
                <th className="p-2.5 text-left border border-slate-200 dark:border-slate-700">NPWP / Pajak</th>
                <th className="p-2.5 text-left border border-slate-200 dark:border-slate-700">WA</th>
                <th className="p-2.5 text-left border border-slate-200 dark:border-slate-700">Alamat</th>
                <th className="p-2.5 text-right border border-slate-200 dark:border-slate-700">Total Belanja</th>
                <th className="p-2.5 text-center border border-slate-200 dark:border-slate-700">Level</th>
                <th className="p-2.5 text-center border border-slate-200 dark:border-slate-700">Tanggal</th>
                <th className="p-2.5 text-center border border-slate-200 dark:border-slate-700 no-print">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m, i) => (
                <tr key={m.id} className={i % 2 === 1 ? 'bg-slate-50 dark:bg-slate-900/40' : ''}>
                  <td className="p-2 text-center border border-slate-200 dark:border-slate-800"><input type="checkbox" checked={selectedIds.includes(m.id)} onChange={() => setSelectedIds((p) => (p.includes(m.id) ? p.filter((x) => x !== m.id) : [...p, m.id]))} /></td>
                  <td className="p-2 font-mono font-bold text-blue-600 border border-slate-200 dark:border-slate-800">{m.code}</td>
                  <td className="p-2 font-bold border border-slate-200 dark:border-slate-800">{m.name}</td>
                  <td className="p-2 border border-slate-200 dark:border-slate-800">
                    {m.pkp ? <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">PKP · {m.npwp || '—'}</span> : <span className="text-slate-400">Non-PKP</span>}
                  </td>
                  <td className="p-2 font-mono border border-slate-200 dark:border-slate-800">{m.wa}</td>
                  <td className="p-2 border border-slate-200 dark:border-slate-800">{m.address}</td>
                  <td className="p-2 text-right font-bold tabular-nums border border-slate-200 dark:border-slate-800">{formatRupiah(m.totalBelanja)}</td>
                  <td className="p-2 text-center border border-slate-200 dark:border-slate-800"><span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">{m.level} (-{settings.memberRules[m.level].discountPct}%)</span></td>
                  <td className="p-2 text-center font-mono text-[11px] border border-slate-200 dark:border-slate-800">{m.tanggal}</td>
                  <td className="p-2 text-center border border-slate-200 dark:border-slate-800 no-print">
                    <button onClick={() => loadForEdit(m)} className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">Edit</button>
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

/* =================== 2. DATA SUPLIER — 1:1 REWRITE OF data_suplier_f40ad1b9.html =================== */
interface ExtendedSupplier {
  id: string;
  kode: string;
  nama: string;
  pkp: 'PKP' | 'NON';
  npwp: string;
  kontak: string;
  telp: string;
  email: string;
  alamat: string;
  termin: number;
  aktif: boolean;
  banks: { bank: string; norek: string; an: string }[];
}

export function DataSuplierView() {
  const { suppliers, addSupplier, showToast } = useHadeStore();

  const [list, setList] = useState<ExtendedSupplier[]>(() => {
    const saved = lsGet<ExtendedSupplier[]>('suppliers', []);
    if (saved.length > 0 && saved[0]?.kode) return saved;
    return suppliers.map((s) => ({
      id: s.id,
      kode: s.code,
      nama: s.name,
      pkp: 'NON',
      npwp: '',
      kontak: s.contactPerson,
      telp: s.phone,
      email: 'supplier@hade.id',
      alamat: s.city,
      termin: s.terminDays,
      aktif: s.status === 'Aktif',
      banks: [{ bank: 'BCA', norek: '1234567890', an: s.name }],
    }));
  });
  useEffect(() => { lsSet('suppliers', list); }, [list]);

  const [q, setQ] = useState('');
  const [fActive, setFActive] = useState('');
  const [fPkp, setFPkp] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Modal fields
  const [fKode, setFKode] = useState('');
  const [fNama, setFNama] = useState('');
  const [fKontak, setFKontak] = useState('');
  const [fTelp, setFTelp] = useState('');
  const [fEmail, setFEmail] = useState('');
  const [fPkpVal, setFPkpVal] = useState<'PKP' | 'NON'>('NON');
  const [fNpwp, setFNpwp] = useState('');
  const [fTermin, setFTermin] = useState(30);
  const [fAlamat, setFAlamat] = useState('');
  const [fBanks, setFBanks] = useState<{ bank: string; norek: string; an: string }[]>([{ bank: 'BCA', norek: '', an: '' }]);

  const openAdd = () => {
    setEditingId(null);
    setFKode(''); setFNama(''); setFKontak(''); setFTelp(''); setFEmail('');
    setFPkpVal('NON'); setFNpwp(''); setFTermin(30); setFAlamat('');
    setFBanks([{ bank: 'BCA', norek: '', an: '' }]);
    setModalOpen(true);
  };

  const openEdit = (s: ExtendedSupplier) => {
    setEditingId(s.id);
    setFKode(s.kode); setFNama(s.nama); setFKontak(s.kontak); setFTelp(s.telp); setFEmail(s.email);
    setFPkpVal(s.pkp); setFNpwp(s.npwp); setFTermin(s.termin); setFAlamat(s.alamat);
    setFBanks(s.banks.length ? s.banks : [{ bank: 'BCA', norek: '', an: '' }]);
    setModalOpen(true);
  };

  const saveSupplier = () => {
    if (!fNama.trim()) { showToast('Nama suplier wajib diisi', 'error'); return; }
    const rec: ExtendedSupplier = {
      id: editingId || `sup-${Date.now()}`,
      kode: fKode.trim() || `SUP-${String(list.length + 1).padStart(3, '0')}`,
      nama: fNama.trim(),
      pkp: fPkpVal,
      npwp: fNpwp,
      kontak: fKontak || '-',
      telp: fTelp || '-',
      email: fEmail || '-',
      alamat: fAlamat || '-',
      termin: fTermin,
      aktif: true,
      banks: fBanks.filter((b) => b.bank || b.norek),
    };
    if (editingId) {
      setList((p) => p.map((x) => (x.id === editingId ? rec : x)));
      showToast(`Suplier ${rec.nama} diperbarui`);
    } else {
      setList((p) => [rec, ...p]);
      addSupplier({ name: rec.nama, contactPerson: rec.kontak, phone: rec.telp, city: rec.alamat, category: 'Spunbond / Tinta', terminDays: rec.termin, balancePayable: 0, status: 'Aktif' });
      showToast(`Suplier ${rec.nama} ditambahkan`);
    }
    setModalOpen(false);
  };

  const filtered = list.filter((s) => {
    if (fActive === '1' && !s.aktif) return false;
    if (fActive === '0' && s.aktif) return false;
    if (fPkp && s.pkp !== fPkp) return false;
    if (q.trim() && !`${s.kode} ${s.nama} ${s.telp} ${s.email} ${s.alamat}`.toLowerCase().includes(q.trim().toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-3 text-xs">
      {/* Toolbar matching data_suplier_f40ad1b9.html */}
      <div className="hade-panel-card rounded-2xl p-3 space-y-2.5 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-extrabold mr-2 flex items-center gap-1.5"><Building2 className="w-4 h-4 text-sky-500" /> Data Suplier</h2>
          <button onClick={openAdd} className="px-3 py-1.5 rounded-lg bg-gradient-to-b from-sky-400 to-sky-500 text-white font-bold cursor-pointer">+ Tambah Suplier</button>
          <button onClick={() => exportCsvFile('data_suplier.csv', ['Kode', 'Nama', 'PKP', 'NPWP', 'Kontak', 'Telp', 'Email', 'Alamat', 'Termin', 'Status'], filtered.map((s) => [s.kode, s.nama, s.pkp, s.npwp, s.kontak, s.telp, s.email, s.alamat, s.termin, s.aktif ? 'Aktif' : 'Non-aktif']))} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer">Export CSV</button>
          <button onClick={() => window.print()} className="px-3 py-1.5 rounded-lg bg-emerald-500 text-white font-bold cursor-pointer">Print</button>
          <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800">Total: <b>{list.length}</b></span>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800">Aktif: <b>{list.filter((s) => s.aktif).length}</b></span>
        </div>
        <div className="flex flex-wrap gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama / kode / telp / email / alamat" className="flex-1 min-w-[200px] px-3 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
          <select value={fActive} onChange={(e) => setFActive(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
            <option value="">Semua Status</option><option value="1">Aktif</option><option value="0">Non-aktif</option>
          </select>
          <select value={fPkp} onChange={(e) => setFPkp(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
            <option value="">PKP &amp; Non-PKP</option><option value="PKP">PKP</option><option value="NON">Non-PKP</option>
          </select>
        </div>
      </div>

      {/* 11-column Table */}
      <div className="hade-panel-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[11.5px] min-w-[1000px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
                {['Kode', 'Nama', 'PKP', 'NPWP', 'Kontak', 'Telp/WA', 'Email', 'Alamat', 'Termin', 'Status', 'Aksi'].map((h) => (
                  <th key={h} className="p-2.5 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-sky-50/40 dark:hover:bg-slate-800/40">
                  <td className="p-2.5 font-mono font-bold text-sky-600">{s.kode}</td>
                  <td className="p-2.5 font-bold">{s.nama}</td>
                  <td className="p-2.5"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${s.pkp === 'PKP' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>{s.pkp === 'PKP' ? 'PKP' : 'Non-PKP'}</span></td>
                  <td className="p-2.5 font-mono text-[10px]">{s.npwp || '—'}</td>
                  <td className="p-2.5">{s.kontak}</td>
                  <td className="p-2.5 font-mono">{s.telp}</td>
                  <td className="p-2.5 text-slate-500">{s.email}</td>
                  <td className="p-2.5">{s.alamat}</td>
                  <td className="p-2.5">{s.termin} Hari</td>
                  <td className="p-2.5">
                    <button
                      onClick={() => setList((p) => p.map((x) => (x.id === s.id ? { ...x, aktif: !x.aktif } : x)))}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer ${s.aktif ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}
                    >
                      {s.aktif ? 'Aktif' : 'Non-aktif'}
                    </button>
                  </td>
                  <td className="p-2.5 whitespace-nowrap">
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(s)} className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">Edit</button>
                      <button onClick={() => setList((p) => p.filter((x) => x.id !== s.id))} className="px-2 py-0.5 rounded border border-rose-300 text-rose-600 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah/Edit Suplier + Multi-Rekening */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 no-print">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center font-bold text-sm">
              <span>{editingId ? 'Edit Suplier' : 'Tambah Suplier'}</span>
              <button onClick={() => setModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="font-semibold block mb-1">Kode Suplier</label><input value={fKode} onChange={(e) => setFKode(e.target.value)} placeholder="Otomatis jika kosong" className="w-full px-2.5 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800" /></div>
              <div><label className="font-semibold block mb-1">Nama Suplier *</label><input value={fNama} onChange={(e) => setFNama(e.target.value)} placeholder="PT / CV / Toko" className="w-full px-2.5 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800" /></div>
              <div><label className="font-semibold block mb-1">Kontak PIC</label><input value={fKontak} onChange={(e) => setFKontak(e.target.value)} className="w-full px-2.5 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800" /></div>
              <div><label className="font-semibold block mb-1">Telp / WA</label><input value={fTelp} onChange={(e) => setFTelp(e.target.value)} className="w-full px-2.5 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800" /></div>
              <div><label className="font-semibold block mb-1">Email</label><input value={fEmail} onChange={(e) => setFEmail(e.target.value)} className="w-full px-2.5 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800" /></div>
              <div><label className="font-semibold block mb-1">Status PKP</label><select value={fPkpVal} onChange={(e) => setFPkpVal(e.target.value as 'PKP' | 'NON')} className="w-full px-2.5 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800"><option value="NON">Non-PKP</option><option value="PKP">PKP</option></select></div>
              <div><label className="font-semibold block mb-1">NPWP (format DJP)</label><input value={fNpwp} onChange={(e) => setFNpwp(e.target.value)} placeholder="99.999.999.9-999.999" className="w-full px-2.5 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 font-mono" /></div>
              <div><label className="font-semibold block mb-1">Termin (hari)</label><input type="number" value={fTermin} onChange={(e) => setFTermin(Number(e.target.value) || 0)} className="w-full px-2.5 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800" /></div>
              <div className="sm:col-span-2"><label className="font-semibold block mb-1">Alamat</label><textarea rows={2} value={fAlamat} onChange={(e) => setFAlamat(e.target.value)} className="w-full px-2.5 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800" /></div>
              <div className="sm:col-span-2 space-y-2">
                <div className="flex justify-between items-center">
                  <label className="font-semibold">Rekening Bank</label>
                  <button type="button" onClick={() => setFBanks((p) => [...p, { bank: 'BCA', norek: '', an: '' }])} className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold cursor-pointer">+ Tambah Rekening</button>
                </div>
                {fBanks.map((b, i) => (
                  <div key={i} className="grid grid-cols-12 gap-1.5">
                    <input value={b.bank} onChange={(e) => setFBanks((p) => p.map((x, idx) => idx === i ? { ...x, bank: e.target.value } : x))} placeholder="Bank" className="col-span-3 px-2 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800" />
                    <input value={b.norek} onChange={(e) => setFBanks((p) => p.map((x, idx) => idx === i ? { ...x, norek: e.target.value } : x))} placeholder="Nomor Rekening" className="col-span-4 px-2 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 font-mono" />
                    <input value={b.an} onChange={(e) => setFBanks((p) => p.map((x, idx) => idx === i ? { ...x, an: e.target.value } : x))} placeholder="Atas Nama" className="col-span-4 px-2 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800" />
                    <button type="button" onClick={() => setFBanks((p) => p.filter((_, idx) => idx !== i))} className="col-span-1 text-rose-500 cursor-pointer">×</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button onClick={() => setModalOpen(false)} className="px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">Batal</button>
              <button onClick={saveSupplier} className="px-5 py-1.5 rounded-lg bg-sky-500 text-white font-bold cursor-pointer">Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =================== 3. HUTANG DAGANG & REKAP HUTANG (rekap_a8214bc6.html) =================== */
export function HutangDagangView() {
  const { suppliers, showToast } = useHadeStore();
  const [paidMap, setPaidMap] = useState<Record<string, number>>(() => lsGet('hutang_paid_map', {}));
  const [payInput, setPayInput] = useState<Record<string, number>>({});

  return (
    <div className="hade-panel-card rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm flex items-center gap-2">
        <CreditCard className="w-4 h-4 text-rose-600" /> Hutang Dagang — Pembelian ke Suplier
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs min-w-[780px]">
          <thead>
            <tr className="bg-slate-100 dark:bg-slate-900">
              <th className="p-2.5 text-left">Supplier</th>
              <th className="p-2.5 text-center">Termin</th>
              <th className="p-2.5 text-right">Saldo Awal Hutang</th>
              <th className="p-2.5 text-right">Sudah Dibayar</th>
              <th className="p-2.5 text-right">Sisa Hutang</th>
              <th className="p-2.5 text-center">Bayar Cicilan</th>
              <th className="p-2.5 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {suppliers.map((s) => {
              const paid = paidMap[s.id] || 0;
              const rem = Math.max(0, s.balancePayable - paid);
              const amt = payInput[s.id] ?? rem;
              return (
                <tr key={s.id}>
                  <td className="p-2.5 font-bold">{s.name}</td>
                  <td className="p-2.5 text-center">{s.terminDays} Hari</td>
                  <td className="p-2.5 text-right tabular-nums">{formatRupiah(s.balancePayable)}</td>
                  <td className="p-2.5 text-right tabular-nums text-emerald-600">{formatRupiah(paid)}</td>
                  <td className="p-2.5 text-right font-extrabold tabular-nums text-rose-600">{formatRupiah(rem)}</td>
                  <td className="p-2.5 text-center">
                    <input type="number" disabled={rem === 0} value={amt} onChange={(e) => setPayInput((p) => ({ ...p, [s.id]: Number(e.target.value) || 0 }))} className="w-28 px-2 py-1 border border-slate-300 dark:border-slate-700 rounded text-right bg-white dark:bg-slate-900" />
                  </td>
                  <td className="p-2.5 text-center space-x-1">
                    <button
                      disabled={rem === 0 || amt <= 0}
                      onClick={() => {
                        const next = { ...paidMap, [s.id]: Math.min(s.balancePayable, paid + amt) };
                        setPaidMap(next);
                        lsSet('hutang_paid_map', next);
                        showToast(`Pembayaran ${formatRupiah(amt)} ke ${s.name} dicatat`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[10px] disabled:opacity-30 cursor-pointer"
                    >
                      Bayar
                    </button>
                    <button
                      disabled={rem === 0}
                      onClick={() => {
                        const next = { ...paidMap, [s.id]: s.balancePayable };
                        setPaidMap(next);
                        lsSet('hutang_paid_map', next);
                        showToast(`Hutang ke ${s.name} ditandai Lunas`);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] disabled:opacity-30 cursor-pointer"
                    >
                      Lunasi
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function RekapHutangView() {
  const { suppliers } = useHadeStore();
  return (
    <div className="space-y-4">
      <div className="hade-panel-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">Ringkasan Hutang Supplier (10 Kolom)</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[880px]">
            <thead>
              <tr className="bg-slate-900 text-white">
                {['Supplier', 'NPWP', 'PKP', 'Nota', 'Total Beli', 'Total PPN', 'Lunas', 'Hutang', 'Overdue', 'Termin'].map((h) => (
                  <th key={h} className="p-2.5 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <td className="p-2.5 font-bold">{s.name}</td>
                  <td className="p-2.5 font-mono text-slate-400">—</td>
                  <td className="p-2.5">Non-PKP</td>
                  <td className="p-2.5 text-center">2</td>
                  <td className="p-2.5 tabular-nums">{formatRupiah(s.balancePayable * 1.4)}</td>
                  <td className="p-2.5 tabular-nums">{formatRupiah(0)}</td>
                  <td className="p-2.5 tabular-nums text-emerald-600">{formatRupiah(s.balancePayable * 0.4)}</td>
                  <td className="p-2.5 font-bold tabular-nums text-rose-600">{formatRupiah(s.balancePayable)}</td>
                  <td className="p-2.5 text-center text-slate-500">0</td>
                  <td className="p-2.5">{s.terminDays} hr</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="hade-panel-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">Detail Nota Faktur &amp; Jatuh Tempo (7 Kolom)</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-900">
                {['Supplier', 'No Nota', 'Tgl Faktur', 'Jth Tempo', 'Total', 'PPN', 'Status'].map((h) => (
                  <th key={h} className="p-2.5 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {suppliers.map((s, i) => (
                <tr key={s.id}>
                  <td className="p-2.5 font-bold">{s.name}</td>
                  <td className="p-2.5 font-mono">NT-2026-0{i + 1}</td>
                  <td className="p-2.5 font-mono">2026-12-10</td>
                  <td className="p-2.5 font-mono">2027-01-09</td>
                  <td className="p-2.5 font-bold tabular-nums">{formatRupiah(s.balancePayable)}</td>
                  <td className="p-2.5 tabular-nums">Rp 0</td>
                  <td className="p-2.5"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.balancePayable > 0 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{s.balancePayable > 0 ? 'Belum Lunas' : 'Lunas'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =================== 4. DATA KARYAWAN — 24 EXACT COLUMNS + SEARCH/FILTER (daftar_karyawan_e1a1e0bc.html) =================== */
export function DataKaryawanView() {
  const { employees, addEmployee, showToast } = useHadeStore();
  const [name, setName] = useState('');
  const [role, setRole] = useState('Operator Sablon');
  const [division, setDivision] = useState('Produksi');
  const [contractType, setContractType] = useState<'PKWTT' | 'PKWT' | 'PHL' | 'PKB' | 'PKL' | 'FRL'>('PKWT');
  const [salary, setSalary] = useState(3200000);
  const [q, setQ] = useState('');
  const [fKontrak, setFKontrak] = useState('');

  const filtered = employees.filter((e) => {
    if (fKontrak && e.contractType !== fKontrak) return false;
    if (q.trim() && !`${e.nik} ${e.name} ${e.role} ${e.division}`.toLowerCase().includes(q.trim().toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="hade-panel-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs items-end">
        <div className="sm:col-span-3"><label className="font-bold">Nama Lengkap</label><input value={name} onChange={(e) => setName(e.target.value)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
        <div className="sm:col-span-2"><label className="font-bold">Jabatan</label><input value={role} onChange={(e) => setRole(e.target.value)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
        <div className="sm:col-span-2"><label className="font-bold">Divisi</label><input value={division} onChange={(e) => setDivision(e.target.value)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
        <div className="sm:col-span-2"><label className="font-bold">Kontrak</label><select value={contractType} onChange={(e) => setContractType(e.target.value as typeof contractType)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900"><option>PKWTT</option><option>PKWT</option><option>PHL</option><option>PKB</option><option>PKL</option><option>FRL</option></select></div>
        <div className="sm:col-span-2"><label className="font-bold">Gaji Pokok</label><input type="number" value={salary} onChange={(e) => setSalary(Number(e.target.value) || 0)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 tabular-nums" /></div>
        <div className="sm:col-span-1"><button onClick={() => { if (!name.trim()) return; addEmployee({ name: name.trim(), role, division, contractType, phone: '0812-0000-0000', baseSalary: salary, allowance: 300000, status: 'Aktif' }); setName(''); showToast('Karyawan ditambahkan'); }} className="w-full py-2 rounded-xl bg-blue-600 text-white font-extrabold cursor-pointer">+</button></div>
      </div>

      <div className="hade-panel-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-extrabold text-sm flex items-center gap-2"><Users className="w-4 h-4 text-blue-600" /> Data Karyawan (24 Kolom)</div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari NIK / nama / jabatan..." className="pl-7 pr-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
            </div>
            <select value={fKontrak} onChange={(e) => setFKontrak(e.target.value)} className="px-2 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
              <option value="">Semua Kontrak</option><option>PKWTT</option><option>PKWT</option><option>PHL</option><option>PKB</option><option>PKL</option><option>FRL</option>
            </select>
            <button onClick={() => exportCsvFile('data_karyawan.csv', ['NIK', 'Nama', 'Jabatan', 'Divisi', 'Kontrak', 'Gaji Pokok', 'Status', 'TMT'], filtered.map((e) => [e.nik, e.name, e.role, e.division, e.contractType, e.baseSalary, e.status, e.joinedAt]))} className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-bold text-blue-600 cursor-pointer flex items-center gap-1"><Download className="w-3.5 h-3.5" /> CSV</button>
            <button onClick={() => window.print()} className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"><Printer className="w-3.5 h-3.5 inline" /></button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] min-w-[1750px]">
            <thead>
              <tr className="bg-slate-900 text-white whitespace-nowrap">
                {['Foto', 'NIK', 'No KTP', 'NPWP', 'BPJS Kes', 'BPJS TK', 'Nama', 'JK', 'Tgl Lahir', 'Usia', 'Jabatan', 'Cabang', 'Jenis', 'Tamatan', 'Sekolah', 'Alamat', 'Jenis Gaji', 'Gaji', 'Status', 'Alasan', 'TMT', 'Masa Kerja', 'Kontrak s/d', 'Flags'].map((h) => (
                  <th key={h} className="p-2 text-left border-r border-slate-700 last:border-0">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 whitespace-nowrap">
              {filtered.map((e, i) => (
                <tr key={e.id}>
                  <td className="p-2"><div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px]">{e.name.slice(0, 2).toUpperCase()}</div></td>
                  <td className="p-2 font-mono font-bold text-blue-600">{e.nik}</td>
                  <td className="p-2 font-mono">327101010190000{i + 1}</td>
                  <td className="p-2 font-mono">—</td>
                  <td className="p-2 font-mono">000123456{i}</td>
                  <td className="p-2 font-mono">200098765{i}</td>
                  <td className="p-2 font-bold">{e.name}</td>
                  <td className="p-2 text-center">L</td>
                  <td className="p-2 font-mono">1995-05-1{i}</td>
                  <td className="p-2 text-center">31 th</td>
                  <td className="p-2">{e.role}</td>
                  <td className="p-2">Bogor Pusat</td>
                  <td className="p-2 font-bold">{e.contractType}</td>
                  <td className="p-2">SMK</td>
                  <td className="p-2">—</td>
                  <td className="p-2">Bogor Barat</td>
                  <td className="p-2">Bulanan</td>
                  <td className="p-2 font-bold tabular-nums">{formatRupiah(e.baseSalary)}</td>
                  <td className="p-2"><span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">{e.status}</span></td>
                  <td className="p-2">—</td>
                  <td className="p-2 font-mono">{e.joinedAt}</td>
                  <td className="p-2">1 Th 2 Bln</td>
                  <td className="p-2 font-mono">{e.contractType === 'PKWTT' ? 'Tetap' : '2026-12-31'}</td>
                  <td className="p-2 text-emerald-600 font-bold">OK</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =================== 5. ANALISA & STRUKTUR PERUSAHAAN =================== */
export function AnalisaKaryawanView() {
  const { employees } = useHadeStore();
  const byType = useMemo(() => {
    const map: Record<string, number> = {};
    employees.forEach((e) => { map[e.contractType] = (map[e.contractType] || 0) + 1; });
    return Object.entries(map);
  }, [employees]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="hade-panel-card rounded-2xl p-5 space-y-3">
        <div className="font-extrabold text-sm flex items-center gap-2"><BarChart3 className="w-4 h-4 text-blue-600" /> Komposisi Jenis Kontrak</div>
        {byType.map(([type, count]) => (
          <div key={type} className="space-y-1 text-xs">
            <div className="flex justify-between font-bold"><span>{type}</span><span>{count} orang</span></div>
            <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.round((count / Math.max(1, employees.length)) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="hade-panel-card rounded-2xl p-5 space-y-2 text-xs">
        <div className="font-extrabold text-sm mb-2">Total Beban Gaji Pokok + Tunjangan</div>
        <div className="text-3xl font-black text-blue-600 tabular-nums">
          {formatRupiah(employees.reduce((s, e) => s + e.baseSalary + e.allowance, 0))}
        </div>
        <div className="text-slate-500">Per bulan untuk {employees.length} karyawan terdaftar.</div>
      </div>
    </div>
  );
}

export function StrukturPerusahaanView() {
  const { employees, settings } = useHadeStore();
  return (
    <div className="hade-panel-card rounded-2xl p-6 space-y-6 text-center">
      <div className="inline-flex items-center gap-2 font-extrabold text-base"><FolderKanban className="w-5 h-5 text-violet-600" /> Struktur Organisasi — {settings.companyName}</div>
      <div className="flex justify-center">
        <div className="px-6 py-3 rounded-2xl bg-slate-900 text-white font-extrabold text-sm shadow-lg">Direktur Utama</div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto">
        {['Operasional & Produksi', 'Penjualan & Kasir', 'Keuangan & HR'].map((div) => (
          <div key={div} className="p-4 rounded-2xl border-2 border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-slate-900 space-y-2">
            <div className="font-extrabold text-xs text-blue-800 dark:text-blue-300">{div}</div>
            {employees.filter((e) => div.toLowerCase().includes(e.division.toLowerCase().slice(0, 4))).map((e) => (
              <div key={e.id} className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
                <div className="font-bold">{e.name}</div>
                <div className="text-[10px] text-slate-500">{e.role}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* =================== 6. ABSENSI & REKAP (absensi_ad1439fe.html) =================== */
export function AbsensiView() {
  const { attendance, employees, clockInEmployee } = useHadeStore();
  const [nikInput, setNikInput] = useState(employees[0]?.nik || '');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    lsSet('data_absensi', attendance.map((a) => ({ tanggal: a.date, nik: a.nik, nama: a.name, jam_masuk: a.clockIn, jam_pulang: a.clockOut, status: a.status })));
  }, [attendance]);

  return (
    <div className="space-y-4">
      <div className="hade-panel-card rounded-2xl p-4 flex flex-wrap gap-2 items-center text-xs">
        <CalendarCheck2 className="w-4 h-4 text-emerald-600" />
        <select value={nikInput} onChange={(e) => setNikInput(e.target.value)} className="border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900 font-semibold">
          {employees.map((e) => <option key={e.id} value={e.nik}>{e.nik} — {e.name}</option>)}
        </select>
        <button onClick={() => { const res = clockInEmployee(nikInput); setMsg(res.msg); }} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-extrabold cursor-pointer">
          Catat Absen Masuk
        </button>
        {msg && <span className="font-bold text-emerald-600">{msg}</span>}
      </div>

      <div className="hade-panel-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-900">
                <th className="p-2.5 text-left">Tanggal</th>
                <th className="p-2.5 text-left">NIK</th>
                <th className="p-2.5 text-left">Nama</th>
                <th className="p-2.5 text-center">Jam Masuk</th>
                <th className="p-2.5 text-center">Jam Pulang</th>
                <th className="p-2.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {attendance.map((a) => (
                <tr key={a.id}>
                  <td className="p-2.5 font-mono">{a.date}</td>
                  <td className="p-2.5 font-mono font-bold">{a.nik}</td>
                  <td className="p-2.5 font-bold">{a.name}</td>
                  <td className="p-2.5 text-center font-mono">{a.clockIn}</td>
                  <td className="p-2.5 text-center font-mono">{a.clockOut || '—'}</td>
                  <td className="p-2.5 text-center"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${a.status === 'Hadir' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{a.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =================== 7. ID CARD KARYAWAN (id_card_29b30804.html) =================== */
export function IdCardView() {
  const { employees, settings } = useHadeStore();
  return (
    <div className="space-y-3">
      <div className="no-print flex justify-between items-center hade-panel-card p-3 rounded-2xl text-xs">
        <span className="font-extrabold flex items-center gap-1.5"><IdCard className="w-4 h-4 text-blue-600" /> Pratinjau ID Card Karyawan ({employees.length})</span>
        <button onClick={() => window.print()} className="px-4 py-1.5 rounded-xl bg-blue-600 text-white font-bold cursor-pointer"><Printer className="w-3.5 h-3.5 inline mr-1" /> Cetak Semua</button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print-card-grid">
        {employees.map((e) => (
          <div key={e.id} className="bg-white text-slate-900 rounded-2xl border-2 border-slate-900 overflow-hidden shadow-md w-full max-w-[280px] mx-auto text-center">
            <div className="bg-gradient-to-r from-emerald-700 to-green-600 text-white p-3 flex items-center justify-center gap-2">
              <HaDeBadge size={28} />
              <div className="text-left leading-tight"><div className="font-black text-xs">{settings.brandName}</div><div className="text-[9px] opacity-90">{settings.companyName}</div></div>
            </div>
            <div className="p-4 space-y-2">
              <div className="w-16 h-16 rounded-full bg-slate-900 text-white font-black text-xl flex items-center justify-center mx-auto">{e.name.slice(0, 2).toUpperCase()}</div>
              <div className="font-black text-sm">{e.name}</div>
              <div className="text-xs font-bold text-emerald-700">{e.role}</div>
              <div className="text-[11px] font-mono text-slate-500">NIK: {e.nik} · {e.division}</div>
              <div className="flex justify-center pt-1"><QrCodeSvg value={e.nik} size={64} /></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =================== 8. PENGATURAN KARYAWAN (pengaturan_c88e9695.html) =================== */
export function PengaturanKaryawanView() {
  const { showToast } = useHadeStore();
  const [cfg, setCfg] = useState(() =>
    lsGet('pengaturanKaryawan', { jamMasuk: '08:00', jamPulang: '17:00', toleransiTelatMenit: 15, bpjsKesPersenPekerja: 1, bpjsKesPersenPerusahaan: 4, tarifLemburJam: 25000 })
  );
  return (
    <div className="hade-panel-card rounded-2xl p-5 max-w-xl space-y-3 text-xs">
      <div className="font-extrabold text-sm">Pengaturan Karyawan &amp; Parameter Payroll</div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="font-bold">Jam Masuk</label><input type="time" value={cfg.jamMasuk} onChange={(e) => setCfg({ ...cfg, jamMasuk: e.target.value })} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
        <div><label className="font-bold">Jam Pulang</label><input type="time" value={cfg.jamPulang} onChange={(e) => setCfg({ ...cfg, jamPulang: e.target.value })} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
        <div><label className="font-bold">Toleransi Telat (menit)</label><input type="number" value={cfg.toleransiTelatMenit} onChange={(e) => setCfg({ ...cfg, toleransiTelatMenit: Number(e.target.value) })} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
        <div><label className="font-bold">Tarif Lembur / Jam (Rp)</label><input type="number" value={cfg.tarifLemburJam} onChange={(e) => setCfg({ ...cfg, tarifLemburJam: Number(e.target.value) })} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
      </div>
      <button onClick={() => { lsSet('pengaturanKaryawan', cfg); showToast('Pengaturan karyawan disimpan'); }} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-extrabold cursor-pointer flex items-center gap-1.5"><Save className="w-4 h-4" /> Simpan</button>
    </div>
  );
}

/* =================== 9. TUNJANGAN & THR — 12 COLUMNS EDITABLE (thr_7b8f0dda.html) =================== */
export function TunjanganThrView() {
  const { employees, showToast } = useHadeStore();
  const [thrOverride, setThrOverride] = useState<Record<string, { status: string; note: string }>>(() => lsGet('thr_status_map', {}));

  return (
    <div className="hade-panel-card rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm flex items-center justify-between">
        <span className="flex items-center gap-2"><Wallet className="w-4 h-4 text-emerald-600" /> Tunjangan &amp; THR (12 Kolom)</span>
        <button onClick={() => window.print()} className="text-xs font-bold text-blue-600 cursor-pointer flex items-center gap-1"><Printer className="w-3.5 h-3.5" /> Cetak</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[11px] min-w-[1150px]">
          <thead>
            <tr className="bg-slate-900 text-white whitespace-nowrap">
              {['No', 'Nama', 'Jabatan', 'NIK', 'Jenis Pekerja', 'Masa Kerja', 'Gaji Pokok (Bulan)', 'Tunjangan Tetap (Bulan)', 'Jumlah (THR)', 'Periode (THR)', 'Status', 'Catatan'].map((h) => (
                <th key={h} className="p-2 text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {employees.map((e, i) => {
              const st = thrOverride[e.nik]?.status || 'Terjadwal';
              return (
                <tr key={e.id}>
                  <td className="p-2 text-center">{i + 1}</td>
                  <td className="p-2 font-bold">{e.name}</td>
                  <td className="p-2">{e.role}</td>
                  <td className="p-2 font-mono">{e.nik}</td>
                  <td className="p-2">{e.contractType}</td>
                  <td className="p-2">12 Bulan</td>
                  <td className="p-2 text-right tabular-nums">{formatRupiah(e.baseSalary)}</td>
                  <td className="p-2 text-right tabular-nums">{formatRupiah(e.allowance)}</td>
                  <td className="p-2 text-right font-extrabold tabular-nums text-emerald-600">{formatRupiah(e.baseSalary + e.allowance)}</td>
                  <td className="p-2">Idul Fitri 2026</td>
                  <td className="p-2">
                    <select
                      value={st}
                      onChange={(ev) => {
                        const next = { ...thrOverride, [e.nik]: { status: ev.target.value, note: thrOverride[e.nik]?.note || '1× upah penuh' } };
                        setThrOverride(next);
                        lsSet('thr_status_map', next);
                        showToast(`Status THR ${e.name} → ${ev.target.value}`);
                      }}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border-0 cursor-pointer ${st === 'Dibayar' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}
                    >
                      <option>Terjadwal</option><option>Diproses</option><option>Dibayar</option>
                    </select>
                  </td>
                  <td className="p-2 text-slate-500">1× upah penuh</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =================== 10. BPJS — 16 EXACT COLUMNS (bpjs_9b203933.html) =================== */
export function BpjsView() {
  const { employees } = useHadeStore();
  const [pPer, setPPer] = useState(4);
  const [pKar, setPKar] = useState(1);
  const [cap, setCap] = useState(12000000);

  return (
    <div className="space-y-3 text-xs">
      <div className="hade-panel-card rounded-2xl p-3 flex flex-wrap items-center gap-3">
        <span className="font-extrabold">Parameter BPJS:</span>
        <label className="flex items-center gap-1">% Perusahaan <input type="number" step="0.1" value={pPer} onChange={(e) => setPPer(Number(e.target.value) || 0)} className="w-16 px-2 py-1 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-900" /></label>
        <label className="flex items-center gap-1">% Karyawan <input type="number" step="0.1" value={pKar} onChange={(e) => setPKar(Number(e.target.value) || 0)} className="w-16 px-2 py-1 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-900" /></label>
        <label className="flex items-center gap-1">CAP Upah <input type="number" value={cap} onChange={(e) => setCap(Number(e.target.value) || 0)} className="w-28 px-2 py-1 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-900" /></label>
      </div>

      <div className="hade-panel-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">BPJS Kesehatan &amp; Ketenagakerjaan (16 Kolom)</div>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] min-w-[1380px]">
            <thead>
              <tr className="bg-slate-900 text-white whitespace-nowrap">
                {['No', 'Nama', 'Jabatan', 'NIK', 'Jenis Pekerja', 'Jenis BPJS', 'No. BPJS', 'Dasar Upah', '% Perus.', '% Kary.', 'CAP', 'Iuran Perusahaan', 'Iuran Karyawan', 'Periode', 'Status', 'Catatan'].map((h) => (
                  <th key={h} className="p-2 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 whitespace-nowrap">
              {employees.map((e, i) => {
                const base = Math.min(e.baseSalary, cap);
                return (
                  <tr key={e.id}>
                    <td className="p-2 text-center">{i + 1}</td>
                    <td className="p-2 font-bold">{e.name}</td>
                    <td className="p-2">{e.role}</td>
                    <td className="p-2 font-mono">{e.nik}</td>
                    <td className="p-2">{e.contractType}</td>
                    <td className="p-2">BPJS Kes</td>
                    <td className="p-2 font-mono">000123456{i}</td>
                    <td className="p-2 text-right tabular-nums">{formatRupiah(base)}</td>
                    <td className="p-2 text-center">{pPer}%</td>
                    <td className="p-2 text-center">{pKar}%</td>
                    <td className="p-2 text-right tabular-nums">{formatRupiah(cap)}</td>
                    <td className="p-2 text-right font-bold tabular-nums">{formatRupiah(Math.round((base * pPer) / 100))}</td>
                    <td className="p-2 text-right font-bold text-rose-600 tabular-nums">{formatRupiah(Math.round((base * pKar) / 100))}</td>
                    <td className="p-2">Des 2026</td>
                    <td className="p-2"><span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">Aktif</span></td>
                    <td className="p-2 text-slate-500">Auto</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =================== 11. LEMBUR, BORONGAN & KOMISI — INTERACTIVE CRUD =================== */
interface VarEntry {
  id: string;
  nik: string;
  name: string;
  qty: number;
  amount: number;
  date: string;
}

export function VariabelGajiView() {
  const { employees, showToast } = useHadeStore();
  const [tab, setTab] = useState<'lembur' | 'borongan' | 'komisi'>('lembur');
  const [entries, setEntries] = useState<Record<'lembur' | 'borongan' | 'komisi', VarEntry[]>>(() =>
    lsGet('variabel_gaji_entries', {
      lembur: employees.map((e, i) => ({ id: `l-${e.id}`, nik: e.nik, name: e.name, qty: (i + 1) * 4, amount: (i + 1) * 100000, date: '2026-12-20' })),
      borongan: employees.map((e, i) => ({ id: `b-${e.id}`, nik: e.nik, name: e.name, qty: (i + 2) * 500, amount: (i + 2) * 75000, date: '2026-12-20' })),
      komisi: employees.map((e, i) => ({ id: `k-${e.id}`, nik: e.nik, name: e.name, qty: (i + 1) * 15000000, amount: (i + 1) * 150000, date: '2026-12-20' })),
    })
  );
  useEffect(() => { lsSet('variabel_gaji_entries', entries); }, [entries]);

  const [empNik, setEmpNik] = useState(employees[0]?.nik || '');
  const [qty, setQty] = useState(4);
  const [rate, setRate] = useState(25000);

  const addEntry = () => {
    const emp = employees.find((e) => e.nik === empNik) || employees[0];
    if (!emp) return;
    const item: VarEntry = {
      id: `${tab}-${Date.now()}`,
      nik: emp.nik,
      name: emp.name,
      qty,
      amount: qty * rate,
      date: new Date().toISOString().slice(0, 10),
    };
    setEntries((p) => ({ ...p, [tab]: [item, ...p[tab]] }));
    showToast(`Entri ${tab} untuk ${emp.name} ditambahkan`);
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        {(['lembur', 'borongan', 'komisi'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-1.5 rounded-full font-bold capitalize cursor-pointer ${tab === t ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700'}`}>{t}</button>
        ))}
      </div>
      <div className="hade-panel-card rounded-2xl p-3 flex flex-wrap items-end gap-2">
        <div>
          <label className="font-bold block mb-1">Karyawan</label>
          <select value={empNik} onChange={(e) => setEmpNik(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
            {employees.map((e) => <option key={e.id} value={e.nik}>{e.nik} — {e.name}</option>)}
          </select>
        </div>
        <div><label className="font-bold block mb-1">{tab === 'lembur' ? 'Jam' : tab === 'borongan' ? 'Output (pcs)' : 'Qty'}</label><input type="number" value={qty} onChange={(e) => setQty(Number(e.target.value) || 0)} className="w-24 px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
        <div><label className="font-bold block mb-1">Tarif / Unit (Rp)</label><input type="number" value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className="w-32 px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
        <button onClick={addEntry} className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer">+ Tambah {tab}</button>
      </div>
      <div className="hade-panel-card rounded-2xl overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-slate-100 dark:bg-slate-900">
              <th className="p-2.5 text-left">Tanggal</th>
              <th className="p-2.5 text-left">NIK</th>
              <th className="p-2.5 text-left">Nama</th>
              <th className="p-2.5 text-center">{tab === 'lembur' ? 'Jam Lembur' : tab === 'borongan' ? 'Output (pcs)' : 'Omzet Penjualan'}</th>
              <th className="p-2.5 text-right">Nominal {tab}</th>
              <th className="p-2.5 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {entries[tab].map((row) => (
              <tr key={row.id}>
                <td className="p-2.5 font-mono">{row.date}</td>
                <td className="p-2.5 font-mono">{row.nik}</td>
                <td className="p-2.5 font-bold">{row.name}</td>
                <td className="p-2.5 text-center">{tab === 'lembur' ? `${row.qty} jam` : tab === 'borongan' ? `${row.qty} pcs` : formatRupiah(row.qty)}</td>
                <td className="p-2.5 text-right font-extrabold text-emerald-600 tabular-nums">{formatRupiah(row.amount)}</td>
                <td className="p-2.5 text-center"><button onClick={() => setEntries((p) => ({ ...p, [tab]: p[tab].filter((x) => x.id !== row.id) }))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5 inline" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =================== 12. KASBON (8 COLUMNS) — INTERACTIVE INSTALLMENTS =================== */
interface KasbonRow {
  id: string;
  tanggal: string;
  nik: string;
  nama: string;
  jumlah: number;
  cicilan: number;
  paid: number;
  history: string[];
}

export function KasbonPotonganView() {
  const { employees, showToast } = useHadeStore();
  const [rows, setRows] = useState<KasbonRow[]>(() => {
    const saved = lsGet<KasbonRow[]>('kasbon', []);
    if (saved.length > 0 && saved[0]?.nik) return saved;
    return employees.slice(0, 3).map((e, i) => ({
      id: `ksb-${e.id}`,
      tanggal: `2026-12-0${i + 1}`,
      nik: e.nik,
      nama: e.name,
      jumlah: 500000,
      cicilan: 250000,
      paid: 250000,
      history: ['Cicilan #1: Rp 250.000'],
    }));
  });
  useEffect(() => { lsSet('kasbon', rows); }, [rows]);

  const [empNik, setEmpNik] = useState(employees[0]?.nik || '');
  const [jml, setJml] = useState(500000);
  const [ccl, setCcl] = useState(250000);

  return (
    <div className="space-y-3 text-xs">
      <div className="hade-panel-card rounded-2xl p-3 flex flex-wrap items-end gap-2">
        <div>
          <label className="font-bold block mb-1">Karyawan</label>
          <select value={empNik} onChange={(e) => setEmpNik(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
            {employees.map((e) => <option key={e.id} value={e.nik}>{e.nik} — {e.name}</option>)}
          </select>
        </div>
        <div><label className="font-bold block mb-1">Jumlah Kasbon (Rp)</label><input type="number" value={jml} onChange={(e) => setJml(Number(e.target.value) || 0)} className="w-36 px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
        <div><label className="font-bold block mb-1">Cicilan / Bulan</label><input type="number" value={ccl} onChange={(e) => setCcl(Number(e.target.value) || 0)} className="w-36 px-2.5 py-1.5 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
        <button
          onClick={() => {
            const emp = employees.find((e) => e.nik === empNik) || employees[0];
            if (!emp) return;
            setRows((p) => [{ id: `ksb-${Date.now()}`, tanggal: new Date().toISOString().slice(0, 10), nik: emp.nik, nama: emp.name, jumlah: jml, cicilan: ccl, paid: 0, history: [] }, ...p]);
            showToast(`Kasbon ${emp.name} dicatat`);
          }}
          className="px-4 py-1.5 rounded-lg bg-blue-600 text-white font-bold cursor-pointer"
        >
          + Tambah Kasbon
        </button>
      </div>

      <div className="hade-panel-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm">Kasbon, Potongan &amp; PPh21 (8 Kolom)</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs min-w-[780px]">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-900">
                {['Tanggal', 'NIK', 'Nama', 'Jumlah', 'Cicilan', 'Sisa', 'Riwayat', 'Aksi'].map((h) => (
                  <th key={h} className="p-2.5 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((r) => {
                const sisa = Math.max(0, r.jumlah - r.paid);
                return (
                  <tr key={r.id}>
                    <td className="p-2.5 font-mono">{r.tanggal}</td>
                    <td className="p-2.5 font-mono font-bold">{r.nik}</td>
                    <td className="p-2.5 font-bold">{r.nama}</td>
                    <td className="p-2.5 tabular-nums">{formatRupiah(r.jumlah)}</td>
                    <td className="p-2.5 tabular-nums">{formatRupiah(r.cicilan)}</td>
                    <td className={`p-2.5 font-bold tabular-nums ${sisa === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{sisa === 0 ? 'LUNAS' : formatRupiah(sisa)}</td>
                    <td className="p-2.5 text-slate-500">{r.history.length ? r.history[r.history.length - 1] : 'Belum ada cicilan'}</td>
                    <td className="p-2.5 space-x-1">
                      <button
                        disabled={sisa === 0}
                        onClick={() => {
                          const pay = Math.min(sisa, r.cicilan);
                          setRows((p) => p.map((x) => x.id === r.id ? { ...x, paid: x.paid + pay, history: [...x.history, `Cicilan #${x.history.length + 1}: ${formatRupiah(pay)}`] } : x));
                          showToast(`Cicilan ${r.nama} ${formatRupiah(pay)} dipotong`);
                        }}
                        className="px-2 py-1 rounded bg-blue-600 text-white font-bold text-[10px] disabled:opacity-30 cursor-pointer"
                      >
                        Bayar 1×
                      </button>
                      <button onClick={() => setRows((p) => p.filter((x) => x.id !== r.id))} className="px-1.5 py-1 rounded border border-rose-300 text-rose-600 text-[10px] cursor-pointer"><Trash2 className="w-3 h-3 inline" /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =================== 13. REKAP GAJI AUTO → SLIP CONTEXT (rekap_gaji_bd79e336.html) =================== */
export function RekapGajiView({ onOpenSlip }: { onOpenSlip: () => void }) {
  const { employees, showToast } = useHadeStore();
  const varEntries = lsGet<Record<'lembur' | 'borongan' | 'komisi', VarEntry[]>>('variabel_gaji_entries', { lembur: [], borongan: [], komisi: [] });
  const kasbonRows = lsGet<KasbonRow[]>('kasbon', []);

  const rows: SlipContextData[] = employees.map((e, i) => {
    const lembur = varEntries.lembur.filter((x) => x.nik === e.nik).reduce((s, x) => s + x.amount, 0) || (i + 1) * 100000;
    const borongan = varEntries.borongan.filter((x) => x.nik === e.nik).reduce((s, x) => s + x.amount, 0) || (i + 1) * 75000;
    const komisi = varEntries.komisi.filter((x) => x.nik === e.nik).reduce((s, x) => s + x.amount, 0) || (i === 1 ? 250000 : 0);
    const bpjsKar = Math.round(e.baseSalary * 0.01);
    const bpjsPer = Math.round(e.baseSalary * 0.04);
    const kasbonHit = kasbonRows.find((k) => k.nik === e.nik && k.jumlah > k.paid);
    const kasbon = kasbonHit ? Math.min(kasbonHit.cicilan, kasbonHit.jumlah - kasbonHit.paid) : (i === 0 ? 250000 : 0);
    const totIn = e.baseSalary + e.allowance + lembur + borongan + komisi;
    const totOut = bpjsKar + kasbon;
    return {
      periode: 'Desember 2026',
      nik: e.nik,
      name: e.name,
      role: e.role,
      division: e.division,
      contractType: e.contractType,
      gajiPokok: e.baseSalary,
      tunjanganTetap: e.allowance,
      tunjanganTidakTetap: 0,
      lembur,
      borongan,
      komisi,
      thr: 0,
      bpjsPerusahaan: bpjsPer,
      bpjsKaryawan: bpjsKar,
      kasbon,
      potonganLain: 0,
      pph21: 0,
      totalPendapatan: totIn,
      totalPotongan: totOut,
      gajiBersih: totIn - totOut,
    };
  });

  return (
    <div className="hade-panel-card rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <span className="font-extrabold text-sm">Rekap Gaji Otomatis (BPJS, Lembur, Borongan, Komisi &amp; Kasbon)</span>
        <button
          onClick={() => {
            lsSet('karyawan_slip_gaji', rows.map((r) => ({ ...r, nama: r.name, gaji_bersih: r.gajiBersih, status: 'Final', status_slip: 'Final', thp: r.gajiBersih })));
            showToast(`${rows.length} slip disinkronkan ke Dashboard HR`);
          }}
          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
        >
          Finalisasi ke Dashboard
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs min-w-[920px]">
          <thead>
            <tr className="bg-slate-900 text-white">
              <th className="p-2.5 text-left">NIK / Nama</th>
              <th className="p-2.5 text-right">Gaji Pokok</th>
              <th className="p-2.5 text-right">Tunjangan</th>
              <th className="p-2.5 text-right">Lembur/Boro/Komisi</th>
              <th className="p-2.5 text-right">BPJS (Kary)</th>
              <th className="p-2.5 text-right">Kasbon</th>
              <th className="p-2.5 text-right">THP (Bersih)</th>
              <th className="p-2.5 text-center">Slip</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((r) => (
              <tr key={r.nik}>
                <td className="p-2.5"><div className="font-bold">{r.name}</div><div className="font-mono text-[10px] text-slate-500">{r.nik} · {r.role}</div></td>
                <td className="p-2.5 text-right tabular-nums">{formatRupiah(r.gajiPokok)}</td>
                <td className="p-2.5 text-right tabular-nums">{formatRupiah(r.tunjanganTetap)}</td>
                <td className="p-2.5 text-right tabular-nums text-emerald-600">{formatRupiah(r.lembur + r.borongan + r.komisi)}</td>
                <td className="p-2.5 text-right tabular-nums text-rose-600">-{formatRupiah(r.bpjsKaryawan)}</td>
                <td className="p-2.5 text-right tabular-nums text-rose-600">-{formatRupiah(r.kasbon)}</td>
                <td className="p-2.5 text-right font-extrabold tabular-nums text-blue-600">{formatRupiah(r.gajiBersih)}</td>
                <td className="p-2.5 text-center">
                  <button
                    onClick={() => {
                      lsSet('slipContext', r);
                      showToast(`Slip gaji ${r.name} siap dicetak`);
                      onOpenSlip();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Receipt className="w-3 h-3" /> Slip
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =================== 14. SLIP GAJI KARTU (slip_gaji_4fe25527.html) =================== */
export function SlipGajiView({ onBackRekap }: { onBackRekap: () => void }) {
  const { settings, employees } = useHadeStore();
  const slip: SlipContextData = lsGet<SlipContextData | null>('slipContext', null) || {
    periode: 'Desember 2026',
    nik: employees[0]?.nik || 'KHI-2026-001',
    name: employees[0]?.name || 'Karyawan',
    role: employees[0]?.role || 'Staf',
    division: employees[0]?.division || 'Produksi',
    contractType: employees[0]?.contractType || 'PKWT',
    gajiPokok: employees[0]?.baseSalary || 3500000,
    tunjanganTetap: employees[0]?.allowance || 500000,
    tunjanganTidakTetap: 0,
    lembur: 100000,
    borongan: 75000,
    komisi: 0,
    thr: 0,
    bpjsPerusahaan: 140000,
    bpjsKaryawan: 35000,
    kasbon: 0,
    potonganLain: 0,
    pph21: 0,
    totalPendapatan: 4175000,
    totalPotongan: 35000,
    gajiBersih: 4140000,
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2 no-print">
        <button onClick={onBackRekap} className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer">← Rekap Gaji</button>
        <button onClick={() => window.print()} className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"><Printer className="w-4 h-4" /> Cetak Slip Gaji</button>
      </div>
      <div className="print-a4 bg-white text-slate-900 rounded-2xl border-2 border-slate-900 p-6 max-w-2xl mx-auto space-y-4 text-xs">
        <div className="flex justify-between border-b-2 border-slate-900 pb-3">
          <div><div className="font-black text-lg">{settings.companyName}</div><div>{settings.address}</div></div>
          <div className="text-right"><div className="font-black text-base text-blue-700">SLIP GAJI</div><div className="font-bold">{slip.periode}</div></div>
        </div>
        <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div><strong>NIK:</strong> {slip.nik}</div><div><strong>Jabatan:</strong> {slip.role}</div>
          <div><strong>Nama:</strong> {slip.name}</div><div><strong>Kontrak:</strong> {slip.contractType}</div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="font-extrabold border-b border-slate-300 pb-1 text-emerald-700">PENDAPATAN</div>
            <div className="flex justify-between"><span>Gaji Pokok</span><span className="tabular-nums">{formatRupiah(slip.gajiPokok)}</span></div>
            <div className="flex justify-between"><span>Tunjangan Tetap</span><span className="tabular-nums">{formatRupiah(slip.tunjanganTetap)}</span></div>
            <div className="flex justify-between"><span>Lembur</span><span className="tabular-nums">{formatRupiah(slip.lembur)}</span></div>
            <div className="flex justify-between"><span>Borongan</span><span className="tabular-nums">{formatRupiah(slip.borongan)}</span></div>
            <div className="flex justify-between"><span>Komisi</span><span className="tabular-nums">{formatRupiah(slip.komisi)}</span></div>
            <div className="flex justify-between font-black border-t border-slate-300 pt-1"><span>Total Pendapatan</span><span>{formatRupiah(slip.totalPendapatan)}</span></div>
          </div>
          <div className="space-y-1">
            <div className="font-extrabold border-b border-slate-300 pb-1 text-rose-700">POTONGAN</div>
            <div className="flex justify-between"><span>BPJS (Karyawan)</span><span className="tabular-nums">{formatRupiah(slip.bpjsKaryawan)}</span></div>
            <div className="flex justify-between"><span>Kasbon</span><span className="tabular-nums">{formatRupiah(slip.kasbon)}</span></div>
            <div className="flex justify-between"><span>Potongan Lain</span><span className="tabular-nums">{formatRupiah(slip.potonganLain)}</span></div>
            <div className="flex justify-between"><span>PPh 21</span><span className="tabular-nums">{formatRupiah(slip.pph21)}</span></div>
            <div className="flex justify-between font-black border-t border-slate-300 pt-1"><span>Total Potongan</span><span>{formatRupiah(slip.totalPotongan)}</span></div>
          </div>
        </div>
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex justify-between items-center text-base font-black">
          <span>GAJI BERSIH (THP)</span><span className="text-blue-800 tabular-nums">{formatRupiah(slip.gajiBersih)}</span>
        </div>
        <div className="italic text-[11px] text-slate-600">Terbilang: {terbilangID(slip.gajiBersih)}</div>
      </div>
    </div>
  );
}

/* =================== 15. KONTRAK & 6 TEMPLATE SURAT (PKWTT/PKWT/PHL/PKB/PKL/FRL) =================== */
const CONTRACT_TEMPLATES: Record<string, { title: string; subtitle: string; body: string }> = {
  PKWTT: { title: 'PERJANJIAN KERJA WAKTU TIDAK TERTENTU (PKWTT)', subtitle: 'Karyawan Tetap', body: 'Pihak Pertama mengangkat Pihak Kedua sebagai Karyawan Tetap dengan masa percobaan sesuai peraturan ketenagakerjaan yang berlaku di Indonesia.' },
  PKWT: { title: 'PERJANJIAN KERJA WAKTU TERTENTU (PKWT)', subtitle: 'Karyawan Kontrak', body: 'Perjanjian kerja ini berlaku untuk jangka waktu tertentu (12 bulan) dan dapat diperpanjang atau diakhiri sesuai evaluasi kinerja.' },
  PHL: { title: 'PERJANJIAN KERJA HARIAN LEPAS (PHL)', subtitle: 'Pekerja Harian Lepas', body: 'Pihak Kedua bekerja berdasarkan kehadiran harian untuk mendukung operasional produksi dan pengemasan tas spunbond.' },
  PKB: { title: 'PERJANJIAN KERJA BORONGAN (PKB)', subtitle: 'Pekerja Borongan', body: 'Upah Pihak Kedua dihitung berdasarkan jumlah unit/pcs hasil produksi (jahit, sablon, atau finishing) yang lolos kontrol kualitas.' },
  PKL: { title: 'PERJANJIAN PRAKTIK KERJA LAPANGAN (PKL)', subtitle: 'Magang / Pelajar / Mahasiswa', body: 'Pihak Pertama memberikan kesempatan pelatihan dan praktik kerja lapangan kepada Pihak Kedua sesuai periode surat pengantar sekolah/kampus.' },
  FRL: { title: 'PERJANJIAN KERJA FREELANCE (FRL)', subtitle: 'Mitra Lepas / Desain / Marketing', body: 'Pihak Kedua bertindak sebagai mitra independen berdasarkan target proyek atau komisi penjualan yang disepakati bersama.' },
};

export function KontrakView() {
  const { employees, settings } = useHadeStore();
  const [tpl, setTpl] = useState<string>('PKWT');
  const [empId, setEmpId] = useState<string>(employees[0]?.id || '');
  const emp = employees.find((e) => e.id === empId) || employees[0];
  const meta = CONTRACT_TEMPLATES[tpl];

  return (
    <div className="space-y-3">
      <div className="hade-panel-card rounded-2xl p-3 flex flex-wrap gap-2 items-center text-xs no-print">
        <FileSignature className="w-4 h-4 text-blue-600" />
        {Object.keys(CONTRACT_TEMPLATES).map((k) => (
          <button key={k} onClick={() => setTpl(k)} className={`px-3 py-1.5 rounded-full font-extrabold cursor-pointer ${tpl === k ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{k}</button>
        ))}
        <select value={empId} onChange={(e) => setEmpId(e.target.value)} className="ml-auto border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-white dark:bg-slate-900 font-semibold">
          {employees.map((e) => <option key={e.id} value={e.id}>{e.nik} — {e.name}</option>)}
        </select>
        <button onClick={() => window.print()} className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"><Printer className="w-3.5 h-3.5 inline mr-1" /> Cetak</button>
      </div>

      <div className="print-a4 bg-white text-slate-900 rounded-2xl border border-slate-300 p-8 max-w-3xl mx-auto space-y-5 text-xs leading-relaxed">
        <div className="text-center border-b-2 border-slate-900 pb-3">
          <div className="font-black text-base">{settings.companyName}</div>
          <div className="text-[11px] text-slate-600">{settings.address} · Telp/WA: {settings.whatsapp}</div>
          <div className="text-lg font-black mt-3 underline">{meta.title}</div>
          <div className="text-slate-500 font-semibold">{meta.subtitle}</div>
        </div>
        <p>Pada hari ini, tanggal <strong>{new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}</strong>, yang bertanda tangan di bawah ini:</p>
        <div className="pl-4 space-y-1">
          <div><strong>Pihak Pertama:</strong> {settings.companyName} (Selanjutnya disebut Perusahaan)</div>
          <div><strong>Pihak Kedua:</strong> {emp?.name} · NIK: {emp?.nik} · Jabatan: {emp?.role} ({emp?.division})</div>
        </div>
        <p>{meta.body}</p>
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
          <strong>Kompensasi Pokok:</strong> {formatRupiah(emp?.baseSalary || 0)} / bulan · <strong>Tunjangan:</strong> {formatRupiah(emp?.allowance || 0)}
        </div>
        <div className="grid grid-cols-2 gap-8 pt-10 text-center">
          <div><div>Pihak Pertama,</div><div className="h-16" /><div className="border-t border-slate-900 pt-1 font-bold">{settings.companyName}</div></div>
          <div><div>Pihak Kedua,</div><div className="h-16" /><div className="border-t border-slate-900 pt-1 font-bold">{emp?.name}</div></div>
        </div>
      </div>
    </div>
  );
}

/* =================== 16. PENGATURAN UMUM UNIFIED (umum_53c33f90.html) =================== */
export function PengaturanUmumView() {
  const { settings, updateSettings, resetAllData } = useHadeStore();
  const [form, setForm] = useState(settings);

  return (
    <div className="hade-panel-card rounded-2xl p-5 max-w-3xl space-y-4 text-xs">
      <div className="font-extrabold text-sm flex items-center gap-2"><Settings className="w-4 h-4 text-blue-600" /> Pengaturan Umum (Unified)</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className="font-bold">Nama Perusahaan</label><input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
        <div><label className="font-bold">Brand</label><input value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
        <div className="sm:col-span-2"><label className="font-bold">Alamat Toko / Pabrik</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
        <div><label className="font-bold">WhatsApp</label><input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
        <div><label className="font-bold">Tarif PPN (%)</label><input type="number" value={form.ppnRate} onChange={(e) => setForm({ ...form, ppnRate: Number(e.target.value) || 0 })} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
        <div><label className="font-bold">Markup Online (%)</label><input type="number" value={form.onlineMarkupPct} onChange={(e) => setForm({ ...form, onlineMarkupPct: Number(e.target.value) || 0 })} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
        <div><label className="font-bold">Pembulatan Harga (Rp)</label><input type="number" value={form.roundingStep} onChange={(e) => setForm({ ...form, roundingStep: Number(e.target.value) || 1 })} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 bg-white dark:bg-slate-900" /></div>
      </div>
      <div className="flex flex-wrap gap-2 pt-2">
        <button onClick={() => updateSettings(form)} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-extrabold cursor-pointer flex items-center gap-1.5"><Save className="w-4 h-4" /> Simpan Pengaturan</button>
        <button onClick={resetAllData} className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer">Reset Data Demo</button>
      </div>
    </div>
  );
}

/* =================== 17. ROADMAP REFERENSI (HR / KASIR / LOGIC) =================== */
export function RoadmapView() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
      {[
        { title: 'Roadmap Logic ERP', file: 'roadmap_logic_5e2f3825.html', items: ['UOM: 1 Lusin = 12 pcs, 1 Kodi = 20 pcs', 'Sablon: S{S}W{W}-{BASE_SKU}', 'Harga Sablon: Qty × harga_dasar × S × W', 'PPN & Pembulatan terpusat di Pengaturan'] },
        { title: 'Roadmap Kasir & Dokumen', file: 'roadmap_kasir_5e4297ff.html', items: ['Draft transaksi & Reprint', 'Payload kanonik: kasir_print_payload', 'Terhubung ke Invoice, Struk 58mm, SJ & PO', 'Mode Pelanggan Umum / Member / Dropship'] },
        { title: 'Roadmap HR & Payroll', file: 'roadmap_hr_12aa56c7.html', items: ['Data Karyawan 24 kolom & Absensi harian', 'Komponen BPJS, Lembur, Borongan, Komisi & THR', 'Rekap Gaji menulis slipContext', 'Slip Gaji Kartu & 6 Template Kontrak'] },
      ].map((card) => (
        <div key={card.title} className="hade-panel-card rounded-2xl p-5 space-y-2.5">
          <div className="font-extrabold text-sm flex items-center gap-2"><BookOpen className="w-4 h-4 text-blue-600" /> {card.title}</div>
          <div className="font-mono text-[10px] text-slate-400">Ref: {card.file}</div>
          <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
            {card.items.map((it) => <li key={it}>{it}</li>)}
          </ul>
        </div>
      ))}
    </div>
  );
}
