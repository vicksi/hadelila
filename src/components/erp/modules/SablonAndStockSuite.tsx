import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Boxes,
  Calculator,
  ClipboardCheck,
  Download,
  PackageCheck,
  Printer,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useHadeStore } from '../../../store/useHadeStore';
import {
  calculateSablon,
  formatRupiah,
  generateDocNumber,
  SABLON_STATUS_FLOW,
} from '../../../lib/engines';
import { exportCsvFile, lsGet, lsSet, PRICELIST_20_COLORS } from '../../../lib/erpStorage';
import { SablonOrder, SablonStatusCode } from '../../../types/hade';
import { QrCodeSvg } from '../../QrCodeSvg';

/* =================== SHARED TYPES FOR CANONICAL LEGACY KEYS =================== */
interface LegacySablonRow {
  id: string;
  tanggal: string;
  batas_kirim: string;
  sumber: string;
  nama: string;
  no_preorder: string;
  invoice: string;
  gambar?: string;
  model: string;
  ukuran: string;
  warna_tas: string;
  warna_tinta: string;
  gramasi: string;
  sku: string;
  sisi: number;
  warna_count: number;
  qty: number;
  harga_pcs: number;
  subtotal: number;
  status: SablonStatusCode;
  keterangan: string;
}

const STATUS_BADGE_MAP: Record<SablonStatusCode, { bg: string; fg: string; label: string }> = {
  ML: { bg: 'rgba(148,163,253,0.18)', fg: '#c7d2fe', label: 'Menunggu logo' },
  AD: { bg: 'rgba(56,189,248,0.16)', fg: '#7dd3fc', label: 'Antrian design' },
  SD: { bg: 'rgba(96,165,250,0.18)', fg: '#bfdbfe', label: 'Sedang di design' },
  AC: { bg: 'rgba(34,197,94,0.16)', fg: '#bbf7d0', label: 'Antrian cetak' },
  SDC: { bg: 'rgba(132,204,22,0.16)', fg: '#d9f99d', label: 'Sedang di cetak' },
  PAK: { bg: 'rgba(245,158,11,0.16)', fg: '#fed7aa', label: 'Packing' },
  KRM: { bg: 'rgba(249,115,22,0.16)', fg: '#fed7aa', label: 'Pengiriman' },
  SLS: { bg: 'rgba(22,163,74,0.22)', fg: '#bbf7d0', label: 'Selesai' },
  RET: { bg: 'rgba(239,68,68,0.22)', fg: '#fecaca', label: 'Retur' },
};

const FLOW_ORDER: SablonStatusCode[] = ['ML', 'AD', 'SD', 'AC', 'SDC', 'PAK', 'KRM', 'SLS'];

function chunkArr<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function fmtRpDot(n: number): string {
  return 'Rp.' + (Math.round(Number(n)) || 0).toLocaleString('id-ID');
}

/* =================== 1. SABLON CENTER — 1:1 REWRITE OF sablon_pesanan_17c81b52.html =================== */
export function SablonPesananView() {
  const { sablonOrders, addSablonOrder, updateSablonStatus, products, settings, showToast } = useHadeStore();

  // Theme synced with canonical key `sp_theme` (defaults to deep navy dark per original HTML)
  const [spTheme, setSpTheme] = useState<'dark' | 'light'>(() => {
    const t = localStorage.getItem('sp_theme');
    return t === 'light' ? 'light' : 'dark';
  });
  const toggleSpTheme = () => {
    const next = spTheme === 'dark' ? 'light' : 'dark';
    setSpTheme(next);
    localStorage.setItem('sp_theme', next);
  };

  // Load canonical `pesanan_sablon_list` merged with store seed orders
  const [rows, setRows] = useState<LegacySablonRow[]>(() => {
    const saved = lsGet<LegacySablonRow[]>('pesanan_sablon_list', []);
    if (saved.length > 0) return saved;
    return sablonOrders.map((o) => ({
      id: o.id,
      tanggal: o.date,
      batas_kirim: o.deadline,
      sumber: 'Offline',
      nama: o.customerName,
      no_preorder: o.orderNo.replace(/^SPK/, 'PO'),
      invoice: o.orderNo,
      gambar: '',
      model: o.model,
      ukuran: o.ukuran,
      warna_tas: o.warna,
      warna_tinta: (o.inkPalette || ['Putih']).join(', '),
      gramasi: String(o.gramasi || '65').replace(/\D/g, '') || '65',
      sku: o.sablonSku,
      sisi: o.sides,
      warna_count: o.inkColors,
      qty: o.qty,
      harga_pcs: o.qty > 0 ? Math.round(o.serviceSubtotal / o.qty) : o.baseServicePrice,
      subtotal: o.serviceSubtotal,
      status: o.status,
      keterangan: o.note || '',
    }));
  });

  useEffect(() => {
    lsSet('pesanan_sablon_list', rows);
  }, [rows]);

  // View mode & selection
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Filter controls matching sablon_pesanan_17c81b52.html
  const [qSearch, setQSearch] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [sortStatus, setSortStatus] = useState<'' | 'asc' | 'flow'>('');
  const [fFrom, setFFrom] = useState('');
  const [fTo, setFTo] = useState('');
  const [editKey, setEditKey] = useState('');

  // Kartu Produksi toolbar controls
  const [cardGroupMode, setCardGroupMode] = useState<'invoice' | 'po'>('invoice');
  const [cardStatus, setCardStatus] = useState('');
  const [cardSplit, setCardSplit] = useState(4);
  const [cardCopy, setCardCopy] = useState(1);
  const [cardFont, setCardFont] = useState(1);
  const [cardKeyInput, setCardKeyInput] = useState('');
  const [cardSourceIds, setCardSourceIds] = useState<string[] | null>(null);

  // Modal Form & Image Preview
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imgModalRow, setImgModalRow] = useState<LegacySablonRow | null>(null);
  const [imgUrlDraft, setImgUrlDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form fields
  const todayIso = new Date().toISOString().slice(0, 10);
  const defaultDl = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
  const [formTanggal, setFormTanggal] = useState(todayIso);
  const [formBatas, setFormBatas] = useState(defaultDl);
  const [formSumber, setFormSumber] = useState('Offline');
  const [formNama, setFormNama] = useState('');
  const [formInvoice, setFormInvoice] = useState('');
  const [formPo, setFormPo] = useState('');
  const [formStatus, setFormStatus] = useState<SablonStatusCode>('ML');
  const [formKet, setFormKet] = useState('');

  // Batch item fields
  const [skuSearch, setSkuSearch] = useState('');
  const [showSuggest, setShowSuggest] = useState(false);
  const [bSku, setBSku] = useState('');
  const [bGramasi, setBGramasi] = useState('65');
  const [bModel, setBModel] = useState('HLS');
  const [bUkuran, setBUkuran] = useState('25x35x8 cm');
  const [bWarnaTas, setBWarnaTas] = useState('HITAM');
  const [bQty, setBQty] = useState(100);
  const [bSisi, setBSisi] = useState(1);
  const [bInkPalette, setBInkPalette] = useState<string[]>(['PUTIH']);
  const [bHargaManual, setBHargaManual] = useState('');
  const [bImgUrl, setBImgUrl] = useState('');
  const [batchItems, setBatchItems] = useState<
    Omit<LegacySablonRow, 'id' | 'tanggal' | 'batas_kirim' | 'sumber' | 'nama' | 'no_preorder' | 'invoice' | 'status' | 'keterangan'>[]
  >([]);

  const importInputRef = useRef<HTMLInputElement>(null);

  // Filtered & sorted rows
  const filteredRows = useMemo(() => {
    const q = qSearch.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (q && !`${r.invoice} ${r.no_preorder} ${r.nama} ${r.sku} ${r.model}`.toLowerCase().includes(q)) return false;
      if (fStatus && r.status !== fStatus) return false;
      if (fFrom && r.tanggal < fFrom) return false;
      if (fTo && r.tanggal > fTo) return false;
      return true;
    });
    if (sortStatus === 'asc') return [...list].sort((a, b) => a.status.localeCompare(b.status));
    if (sortStatus === 'flow') return [...list].sort((a, b) => FLOW_ORDER.indexOf(a.status) - FLOW_ORDER.indexOf(b.status));
    return list;
  }, [rows, qSearch, fStatus, fFrom, fTo, sortStatus]);

  const totPcs = filteredRows.reduce((s, r) => s + (Number(r.qty) || 0), 0);
  const totRp = filteredRows.reduce((s, r) => s + (Number(r.subtotal) || 0), 0);

  // Quick date helpers
  const applyQuickDate = (type: 'today' | 'week' | 'month' | 'reset') => {
    const now = new Date();
    if (type === 'reset') {
      setFFrom('');
      setFTo('');
      setQSearch('');
      setFStatus('');
      setSortStatus('');
      return;
    }
    const end = now.toISOString().slice(0, 10);
    if (type === 'today') {
      setFFrom(end);
      setFTo(end);
    } else if (type === 'week') {
      setFFrom(new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10));
      setFTo(end);
    } else {
      setFFrom(new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10));
      setFTo(end);
    }
  };

  // SKU autocomplete suggestions
  const skuMatches = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    if (!q) return products.slice(0, 8);
    return products.filter((p) => `${p.sku} ${p.name} ${p.model} ${p.color}`.toLowerCase().includes(q)).slice(0, 10);
  }, [products, skuSearch]);

  const autoCalcPrice = (qty: number, sisi: number, warnaCnt: number, sku: string) => {
    const tiers = lsGet('pls_harga', settings.sablonTiers);
    return calculateSablon(qty, sisi, Math.max(1, warnaCnt), sku || 'HLS25-HITAM', tiers);
  };

  const handleAddBatch = () => {
    const warnaCnt = Math.max(1, bInkPalette.length);
    const calc = autoCalcPrice(bQty, bSisi, warnaCnt, bSku || `${bModel}-${bWarnaTas}`);
    const hargaPcs = bHargaManual ? Number(bHargaManual.replace(/\D/g, '')) || calc.basePrice : calc.basePrice;
    const finalSku = bSku.trim() ? (bSku.startsWith('S') ? bSku.trim().toUpperCase() : calc.sablonSku) : `S${bSisi}W${warnaCnt}-${bModel}-${bWarnaTas}`.toUpperCase();
    setBatchItems((prev) => [
      ...prev,
      {
        gambar: bImgUrl.trim(),
        model: bModel.trim() || 'HLS',
        ukuran: bUkuran.trim() || '25x35x8 cm',
        warna_tas: bWarnaTas.trim() || 'HITAM',
        warna_tinta: bInkPalette.join(', ') || 'PUTIH',
        gramasi: bGramasi.trim() || '65',
        sku: finalSku,
        sisi: bSisi,
        warna_count: warnaCnt,
        qty: Math.max(1, bQty),
        harga_pcs: hargaPcs,
        subtotal: hargaPcs * Math.max(1, bQty),
      },
    ]);
    setBHargaManual('');
    setBImgUrl('');
    showToast('Batch ditambahkan ke daftar');
  };

  const openNewModal = () => {
    setEditingId(null);
    setFormTanggal(todayIso);
    setFormBatas(defaultDl);
    setFormSumber('Offline');
    setFormNama('');
    setFormInvoice('');
    setFormPo('');
    setFormStatus('ML');
    setFormKet('');
    setBatchItems([]);
    setModalOpen(true);
  };

  const openEditRow = (r: LegacySablonRow) => {
    setEditingId(r.id);
    setFormTanggal(r.tanggal);
    setFormBatas(r.batas_kirim);
    setFormSumber(r.sumber);
    setFormNama(r.nama);
    setFormInvoice(r.invoice);
    setFormPo(r.no_preorder);
    setFormStatus(r.status);
    setFormKet(r.keterangan);
    setBatchItems([
      {
        gambar: r.gambar,
        model: r.model,
        ukuran: r.ukuran,
        warna_tas: r.warna_tas,
        warna_tinta: r.warna_tinta,
        gramasi: r.gramasi,
        sku: r.sku,
        sisi: r.sisi,
        warna_count: r.warna_count,
        qty: r.qty,
        harga_pcs: r.harga_pcs,
        subtotal: r.subtotal,
      },
    ]);
    setModalOpen(true);
  };

  const handleEditByKey = () => {
    const k = editKey.trim().toLowerCase();
    if (!k) return;
    const hit = rows.find((r) => r.invoice.toLowerCase() === k || r.no_preorder.toLowerCase() === k);
    if (!hit) {
      showToast(`Invoice/PO "${editKey}" tidak ditemukan`, 'error');
      return;
    }
    openEditRow(hit);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNama.trim()) {
      showToast('Isi Nama Pelanggan', 'error');
      return;
    }
    const itemsToSave =
      batchItems.length > 0
        ? batchItems
        : [
            (() => {
              const wc = Math.max(1, bInkPalette.length);
              const calc = autoCalcPrice(bQty, bSisi, wc, bSku || 'HLS25-HITAM');
              const hp = bHargaManual ? Number(bHargaManual.replace(/\D/g, '')) || calc.basePrice : calc.basePrice;
              return {
                gambar: bImgUrl.trim(),
                model: bModel.trim() || 'HLS',
                ukuran: bUkuran.trim() || '25x35x8 cm',
                warna_tas: bWarnaTas.trim() || 'HITAM',
                warna_tinta: bInkPalette.join(', ') || 'PUTIH',
                gramasi: bGramasi.trim() || '65',
                sku: bSku.trim() || calc.sablonSku,
                sisi: bSisi,
                warna_count: wc,
                qty: Math.max(1, bQty),
                harga_pcs: hp,
                subtotal: hp * Math.max(1, bQty),
              };
            })(),
          ];

    const autoInv = formInvoice.trim() || generateDocNumber(settings.sablonPrefix, rows.length + 1);
    const autoPo = formPo.trim() || autoInv.replace(/^[A-Z]+/, 'PO');

    if (editingId) {
      const first = itemsToSave[0];
      setRows((prev) =>
        prev.map((r) =>
          r.id === editingId
            ? {
                ...r,
                tanggal: formTanggal,
                batas_kirim: formBatas,
                sumber: formSumber,
                nama: formNama.trim(),
                no_preorder: autoPo,
                invoice: autoInv,
                status: formStatus,
                keterangan: formKet,
                ...first,
              }
            : r
        )
      );
      showToast(`Pesanan ${autoInv} diperbarui`);
    } else {
      const created: LegacySablonRow[] = itemsToSave.map((item, idx) => ({
        id: `sp-${Date.now()}-${idx}`,
        tanggal: formTanggal,
        batas_kirim: formBatas,
        sumber: formSumber,
        nama: formNama.trim(),
        no_preorder: autoPo,
        invoice: autoInv,
        status: formStatus,
        keterangan: formKet,
        ...item,
      }));
      setRows((prev) => [...created, ...prev]);
      created.forEach((c) => {
        const orderObj: SablonOrder = {
          id: c.id,
          orderNo: c.invoice,
          date: c.tanggal,
          customerName: c.nama,
          customerPhone: '-',
          baseSku: c.sku.replace(/^S\d+W\d+-/, ''),
          sablonSku: c.sku,
          model: c.model,
          ukuran: c.ukuran,
          warna: c.warna_tas,
          gramasi: `${c.gramasi} GSM`,
          qty: c.qty,
          sides: c.sisi,
          inkColors: c.warna_count,
          inkPalette: c.warna_tinta.split(',').map((s) => s.trim()),
          baseServicePrice: c.harga_pcs,
          serviceSubtotal: c.subtotal,
          bagUnitPrice: 0,
          grandTotal: c.subtotal,
          status: c.status,
          deadline: c.batas_kirim,
          note: c.keterangan,
        };
        addSablonOrder(orderObj);
      });
      showToast(`${created.length} batch pesanan ${autoInv} disimpan`);
    }
    setModalOpen(false);
  };

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || '').split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) return;
      const imported: LegacySablonRow[] = lines.slice(1).map((line, i) => {
        const c = line.split(',').map((x) => x.replace(/^"|"$/g, '').trim());
        const qty = Number(c[15]) || 1;
        const hp = Number(c[16]) || 1000;
        return {
          id: `imp-${Date.now()}-${i}`,
          tanggal: c[0] || todayIso,
          batas_kirim: c[1] || defaultDl,
          sumber: c[2] || 'Offline',
          nama: c[3] || 'Pelanggan Import',
          no_preorder: c[4] || `PO-IMP-${i + 1}`,
          invoice: c[5] || `INV-IMP-${i + 1}`,
          gambar: '',
          model: c[7] || 'HLS',
          ukuran: c[8] || '25x35x8 cm',
          warna_tas: c[9] || 'HITAM',
          warna_tinta: c[10] || 'PUTIH',
          gramasi: c[11] || '65',
          sku: c[12] || 'HLS25-HITAM',
          sisi: Number(c[13]) || 1,
          warna_count: Number(c[14]) || 1,
          qty,
          harga_pcs: hp,
          subtotal: qty * hp,
          status: (FLOW_ORDER.includes(c[18] as SablonStatusCode) ? c[18] : 'ML') as SablonStatusCode,
          keterangan: c[19] || '',
        };
      });
      setRows((prev) => [...imported, ...prev]);
      showToast(`${imported.length} baris diimpor`);
    };
    reader.readAsText(f);
    e.target.value = '';
  };

  // Kartu Produksi grouped & split data
  const kartuList = useMemo(() => {
    const base = cardSourceIds
      ? rows.filter((r) => cardSourceIds.includes(r.id))
      : filteredRows;
    const byStatus = cardStatus ? base.filter((r) => r.status === cardStatus) : base;
    const byKey = cardKeyInput.trim().toLowerCase()
      ? byStatus.filter(
          (r) =>
            r.invoice.toLowerCase().includes(cardKeyInput.trim().toLowerCase()) ||
            r.no_preorder.toLowerCase().includes(cardKeyInput.trim().toLowerCase())
        )
      : byStatus;
    const groups = new Map<string, LegacySablonRow[]>();
    byKey.forEach((r) => {
      const k = cardGroupMode === 'invoice' ? r.invoice : r.no_preorder;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(r);
    });
    const cards: { key: string; part: number; totalParts: number; items: LegacySablonRow[] }[] = [];
    groups.forEach((items, key) => {
      const chunks = chunkArr(items, cardSplit);
      chunks.forEach((ch, idx) => {
        for (let cp = 0; cp < cardCopy; cp++) {
          cards.push({ key, part: idx + 1, totalParts: chunks.length, items: ch });
        }
      });
    });
    return cards;
  }, [rows, filteredRows, cardSourceIds, cardStatus, cardKeyInput, cardGroupMode, cardSplit, cardCopy]);

  // Theme colors matching sablon_pesanan_17c81b52.html
  const isDark = spTheme === 'dark';
  const wrapStyle = isDark
    ? 'bg-[#001630] text-white border-[#003152]'
    : 'bg-[#e6f0ff] text-[#001630] border-[#c7d2fe]';
  const cardBg = isDark ? 'bg-[#002244] border-[#003152]' : 'bg-white border-[#c7d2fe]';
  const fgSoft = isDark ? 'text-[#b0c4de]' : 'text-[#5b6ea6]';
  const inputCls = isDark
    ? 'bg-[#001630] border-[#003152] text-white placeholder:text-[#b0c4de]/70 focus:border-[#38bdf8]'
    : 'bg-white border-[#c7d2fe] text-[#001630] placeholder:text-[#5b6ea6]/70 focus:border-[#2563eb]';
  const accentBg = isDark ? 'bg-[#38bdf8] text-[#001630]' : 'bg-[#2563eb] text-white';

  return (
    <div className={`rounded-2xl border p-3.5 space-y-2.5 transition-colors ${wrapStyle}`}>
      {/* TOPBAR — Sablon Center */}
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <button
          onClick={() => setViewMode('table')}
          className={`flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full border shadow-sm cursor-pointer ${cardBg}`}
        >
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-sm text-white shadow"
            style={{ background: isDark ? 'linear-gradient(135deg,#38bdf8,#22c55e)' : 'linear-gradient(135deg,#2563eb,#16a34a)' }}
          >
            SB
          </div>
          <div className="text-left leading-tight">
            <div className="font-extrabold text-[13px] uppercase tracking-wide">Sablon Center</div>
            <div className={`text-[10px] ${fgSoft}`}>Pesanan &amp; Kartu Produksi</div>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button
            onClick={() => { setCardSourceIds(null); setViewMode('cards'); }}
            className={`px-3 py-1.5 rounded-full border font-semibold cursor-pointer ${cardBg} ${fgSoft} hover:opacity-90`}
          >
            📇 Kartu (Semua)
          </button>
          <button
            onClick={() => {
              if (selectedIds.length === 0) {
                showToast('Centang minimal 1 pesanan dulu', 'error');
                return;
              }
              setCardSourceIds(selectedIds);
              setViewMode('cards');
            }}
            className={`px-3 py-1.5 rounded-full border font-semibold cursor-pointer ${cardBg} ${fgSoft} hover:opacity-90`}
          >
            🎴 Kartu (Centang{selectedIds.length ? `: ${selectedIds.length}` : ''})
          </button>
          <button
            onClick={() =>
              exportCsvFile(
                'pesanan_sablon.csv',
                ['TANGGAL', 'BATAS KIRIM', 'SUMBER', 'NAMA', 'NO. PRE ORDER', 'INVOICE', 'GAMBAR', 'MODEL', 'UKURAN', 'WARNA TAS', 'WARNA TINTA', 'GRAMASI', 'SKU', 'SISI', 'WARNA', 'QTY', 'HARGA/PCS', 'SUBTOTAL', 'STATUS', 'KETERANGAN'],
                filteredRows.map((r) => [r.tanggal, r.batas_kirim, r.sumber, r.nama, r.no_preorder, r.invoice, r.gambar || '', r.model, r.ukuran, r.warna_tas, r.warna_tinta, r.gramasi, r.sku, r.sisi, r.warna_count, r.qty, r.harga_pcs, r.subtotal, r.status, r.keterangan])
              )
            }
            className={`px-3 py-1.5 rounded-full border font-semibold cursor-pointer ${cardBg} ${fgSoft}`}
          >
            ⬇️ Export CSV/XLS
          </button>
          <label className={`px-3 py-1.5 rounded-full border font-semibold cursor-pointer ${cardBg} ${fgSoft}`}>
            ⬆️ Import CSV
            <input ref={importInputRef} type="file" accept=".csv,.txt" hidden onChange={handleImportCsv} />
          </label>
          <button onClick={() => window.print()} className={`px-3 py-1.5 rounded-full border font-semibold cursor-pointer ${cardBg} ${fgSoft}`}>
            🖨️ Print Tabel
          </button>
          <button onClick={openNewModal} className={`px-3 py-1.5 rounded-full font-bold cursor-pointer ${accentBg}`}>
            ＋ Pesanan Baru
          </button>
          <button
            onClick={toggleSpTheme}
            title="Light/Dark Sablon Center"
            className={`w-7 h-7 rounded-full border flex items-center justify-center cursor-pointer ${cardBg}`}
          >
            {isDark ? '🌙' : '☀️'}
          </button>
        </div>
      </div>

      {/* FILTER / SORT WRAP */}
      {viewMode === 'table' && (
        <div className={`rounded-[14px] border p-2.5 no-print ${cardBg}`}>
          <div className="flex flex-wrap items-end gap-2 text-[10px]">
            <div>
              <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Cari Invoice / PO</div>
              <input value={qSearch} onChange={(e) => setQSearch(e.target.value)} placeholder="Ketik nomor invoice atau no." className={`rounded-lg border px-2 py-1 text-[10px] w-44 outline-none ${inputCls}`} />
            </div>
            <div>
              <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Filter Status</div>
              <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className={`rounded-lg border px-2 py-1 text-[10px] outline-none ${inputCls}`}>
                <option value="">Semua</option>
                {SABLON_STATUS_FLOW.map((s) => (
                  <option key={s.code} value={s.code}>{s.code} - {s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Urut Status</div>
              <select value={sortStatus} onChange={(e) => setSortStatus(e.target.value as '' | 'asc' | 'flow')} className={`rounded-lg border px-2 py-1 text-[10px] outline-none ${inputCls}`}>
                <option value="">Default</option>
                <option value="asc">A-Z</option>
                <option value="flow">Flow Proses</option>
              </select>
            </div>
            <div>
              <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Dari tanggal</div>
              <input type="date" value={fFrom} onChange={(e) => setFFrom(e.target.value)} className={`rounded-lg border px-2 py-1 text-[10px] outline-none ${inputCls}`} />
            </div>
            <div>
              <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Sampai</div>
              <input type="date" value={fTo} onChange={(e) => setFTo(e.target.value)} className={`rounded-lg border px-2 py-1 text-[10px] outline-none ${inputCls}`} />
            </div>
            <div>
              <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Filter cepat</div>
              <div className="flex gap-1">
                {(['today', 'week', 'month', 'reset'] as const).map((k) => (
                  <button
                    key={k}
                    onClick={() => applyQuickDate(k)}
                    className={`px-2 py-1 rounded-full border text-[10px] font-semibold cursor-pointer ${isDark ? 'border-[#003152] text-[#b0c4de] hover:border-[#38bdf8]' : 'border-[#c7d2fe] text-[#5b6ea6] hover:border-[#2563eb]'}`}
                  >
                    {k === 'today' ? 'Hari ini' : k === 'week' ? 'Minggu' : k === 'month' ? 'Bulan' : 'Reset'}
                  </button>
                ))}
              </div>
            </div>
            <div className="ml-auto">
              <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Edit by Invoice / PO</div>
              <div className="flex gap-1">
                <input value={editKey} onChange={(e) => setEditKey(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleEditByKey()} placeholder="Masukkan nomor" className={`rounded-lg border px-2 py-1 text-[10px] w-32 outline-none ${inputCls}`} />
                <button onClick={handleEditByKey} className={`px-2.5 py-1 rounded-full border text-[10px] font-semibold cursor-pointer ${cardBg}`}>✏️ Edit</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW TABLE — EXACT 22 COLUMNS */}
      {viewMode === 'table' ? (
        <div className={`rounded-[14px] border p-1.5 shadow-lg ${cardBg}`}>
          <div className="overflow-x-auto rounded-lg">
            <table className="w-full border-collapse text-[9.5px] min-w-[1480px]">
              <thead>
                <tr className={`${isDark ? 'bg-[#94a3fd]/10 text-[#b0c4de]' : 'bg-blue-50 text-[#5b6ea6]'} uppercase text-[8.5px]`}>
                  <th className={`border p-1.5 w-7 ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>
                    <input
                      type="checkbox"
                      checked={filteredRows.length > 0 && selectedIds.length === filteredRows.length}
                      onChange={(e) => setSelectedIds(e.target.checked ? filteredRows.map((r) => r.id) : [])}
                    />
                  </th>
                  {['TANGGAL', 'BATAS KIRIM', 'SUMBER', 'NAMA', 'NO. PRE ORDER', 'INVOICE', 'GAMBAR', 'MODEL', 'UKURAN', 'WARNA TAS', 'WARNA TINTA', 'GRAMASI', 'SKU', 'SISI', 'WARNA', 'QTY', 'HARGA/PCS', 'SUBTOTAL', 'STATUS', 'KETERANGAN', 'AKSI'].map((h) => (
                    <th key={h} className={`border p-1.5 whitespace-nowrap ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'} ${['SISI', 'WARNA', 'QTY', 'HARGA/PCS', 'SUBTOTAL'].includes(h) ? 'text-right' : 'text-left'}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((r, i) => {
                  const daysLeft = (Date.parse(r.batas_kirim) - Date.now()) / 86400000;
                  const slaCls = r.status === 'SLS' ? '' : daysLeft <= 1 ? 'bg-rose-500/10' : daysLeft <= 3 ? 'bg-amber-400/10' : '';
                  const stripe = i % 2 === 1 ? (isDark ? 'bg-black/15' : 'bg-slate-50') : '';
                  const bdg = STATUS_BADGE_MAP[r.status] || STATUS_BADGE_MAP.ML;
                  const borderTd = isDark ? 'border-[#003152]' : 'border-[#c7d2fe]';
                  return (
                    <tr key={r.id} className={`${stripe} ${slaCls} ${isDark ? 'hover:bg-[#38bdf8]/10' : 'hover:bg-blue-50/70'}`}>
                      <td className={`border p-1 text-center ${borderTd}`}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(r.id)}
                          onChange={() => setSelectedIds((prev) => (prev.includes(r.id) ? prev.filter((x) => x !== r.id) : [...prev, r.id]))}
                        />
                      </td>
                      <td className={`border p-1 font-mono whitespace-nowrap ${borderTd}`}>{r.tanggal}</td>
                      <td className={`border p-1 font-mono whitespace-nowrap ${daysLeft <= 1 && r.status !== 'SLS' ? 'text-rose-400 font-bold' : ''} ${borderTd}`}>{r.batas_kirim}</td>
                      <td className={`border p-1 ${borderTd}`}>{r.sumber}</td>
                      <td className={`border p-1 font-semibold ${borderTd}`}>{r.nama}</td>
                      <td className={`border p-1 font-mono ${borderTd}`}>{r.no_preorder}</td>
                      <td className={`border p-1 font-mono font-bold ${isDark ? 'text-[#38bdf8]' : 'text-[#2563eb]'} ${borderTd}`}>{r.invoice}</td>
                      <td className={`border p-1 text-center ${borderTd}`}>
                        <button
                          type="button"
                          onClick={() => { setImgModalRow(r); setImgUrlDraft(r.gambar || ''); }}
                          className={`inline-flex items-center justify-center w-8 h-8 rounded border overflow-hidden cursor-pointer ${borderTd}`}
                          title="Pratinjau / Ubah Gambar"
                        >
                          {r.gambar ? <img src={r.gambar} alt={r.sku} className="w-full h-full object-cover" /> : <span className="text-[10px]">🖼️</span>}
                        </button>
                      </td>
                      <td className={`border p-1 ${borderTd}`}>{r.model}</td>
                      <td className={`border p-1 whitespace-nowrap ${borderTd}`}>{r.ukuran}</td>
                      <td className={`border p-1 ${borderTd}`}>{r.warna_tas}</td>
                      <td className={`border p-1 ${borderTd}`}>{r.warna_tinta}</td>
                      <td className={`border p-1 text-center ${borderTd}`}>{r.gramasi}</td>
                      <td className={`border p-1 font-mono font-semibold whitespace-nowrap ${borderTd}`}>{r.sku}</td>
                      <td className={`border p-1 text-right tabular-nums ${borderTd}`}>{r.sisi}</td>
                      <td className={`border p-1 text-right tabular-nums ${borderTd}`}>{r.warna_count}</td>
                      <td className={`border p-1 text-right font-bold tabular-nums ${borderTd}`}>{r.qty.toLocaleString('id-ID')}</td>
                      <td className={`border p-1 text-right tabular-nums ${borderTd}`}>{fmtRpDot(r.harga_pcs)}</td>
                      <td className={`border p-1 text-right font-bold tabular-nums ${borderTd}`}>{fmtRpDot(r.subtotal)}</td>
                      <td className={`border p-1 ${borderTd}`}>
                        <div className="flex items-center gap-1">
                          <span className="px-1.5 py-0.5 rounded-full text-[8px] font-bold" style={{ background: bdg.bg, color: isDark ? bdg.fg : '#0f172a' }}>
                            {r.status}
                          </span>
                          <select
                            value={r.status}
                            onChange={(e) => {
                              const next = e.target.value as SablonStatusCode;
                              setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: next } : x)));
                              updateSablonStatus(r.id, next);
                            }}
                            className={`rounded border px-1 py-0.5 text-[8.5px] bg-transparent ${borderTd}`}
                          >
                            {FLOW_ORDER.map((code) => (
                              <option key={code} value={code} className="text-slate-900">{code}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className={`border p-1 max-w-[140px] truncate ${borderTd}`}>{r.keterangan || '-'}</td>
                      <td className={`border p-1 whitespace-nowrap no-print ${borderTd}`}>
                        <div className="flex gap-1">
                          <button onClick={() => openEditRow(r)} className="px-1.5 py-0.5 rounded border border-current/25 cursor-pointer" title="Edit">✏️</button>
                          <button onClick={() => { setCardSourceIds([r.id]); setViewMode('cards'); }} className="px-1.5 py-0.5 rounded border border-current/25 cursor-pointer" title="Kartu">📇</button>
                          <button onClick={() => setConfirmDeleteId(r.id)} className="px-1.5 py-0.5 rounded border border-rose-500/40 text-rose-400 cursor-pointer" title="Hapus">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredRows.length === 0 && (
                  <tr>
                    <td colSpan={22} className={`border p-6 text-center ${fgSoft} ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>
                      Tidak ada pesanan sablon sesuai filter. Klik <b>＋ Pesanan Baru</b> untuk membuat SPK baru.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className={`font-extrabold ${isDark ? 'bg-[#001630]' : 'bg-blue-50'}`}>
                  <th colSpan={16} className={`border p-1.5 text-right ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>Total</th>
                  <th className={`border p-1.5 text-right tabular-nums ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{totPcs.toLocaleString('id-ID')}</th>
                  <th className={`border p-1.5 ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`} />
                  <th className={`border p-1.5 text-right tabular-nums ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{fmtRpDot(totRp)}</th>
                  <th colSpan={3} className={`border p-1.5 ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`} />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : (
        /* VIEW CARDS — KARTU PRODUKSI 3x3 GRID */
        <div className={`rounded-[14px] border p-2.5 space-y-2.5 ${cardBg}`}>
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] no-print">
            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold" style={{ background: isDark ? 'rgba(56,189,248,0.18)' : 'rgba(37,99,235,0.1)', color: isDark ? '#38bdf8' : '#2563eb' }}>
              Mode Kartu Produksi
            </span>
            <span className={fgSoft}>Group:</span>
            <select value={cardGroupMode} onChange={(e) => setCardGroupMode(e.target.value as 'invoice' | 'po')} className={`rounded-lg border px-2 py-1 text-[10px] ${inputCls}`}>
              <option value="invoice">Per Invoice</option>
              <option value="po">Per No. Pre Order</option>
            </select>
            <span className={fgSoft}>Status:</span>
            <select value={cardStatus} onChange={(e) => setCardStatus(e.target.value)} className={`rounded-lg border px-2 py-1 text-[10px] ${inputCls}`}>
              <option value="">Semua</option>
              {FLOW_ORDER.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <span className={fgSoft}>Split:</span>
            <select value={cardSplit} onChange={(e) => setCardSplit(Number(e.target.value))} className={`rounded-lg border px-2 py-1 text-[10px] ${inputCls}`}>
              {[2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} baris</option>)}
            </select>
            <span className={fgSoft}>Copy:</span>
            <select value={cardCopy} onChange={(e) => setCardCopy(Number(e.target.value))} className={`rounded-lg border px-2 py-1 text-[10px] ${inputCls}`}>
              {[1, 2, 3].map((n) => <option key={n} value={n}>{n}x</option>)}
            </select>
            <span className={fgSoft}>Font:</span>
            <select value={cardFont} onChange={(e) => setCardFont(Number(e.target.value))} className={`rounded-lg border px-2 py-1 text-[10px] ${inputCls}`}>
              <option value={1}>100%</option>
              <option value={0.9}>90%</option>
              <option value={0.8}>80%</option>
            </select>
            <input value={cardKeyInput} onChange={(e) => setCardKeyInput(e.target.value)} placeholder="Nomor Invoice / PO" className={`rounded-lg border px-2 py-1 text-[10px] w-40 ${inputCls}`} />
            <button onClick={() => setCardSourceIds(selectedIds.length ? selectedIds : null)} className={`px-2.5 py-1 rounded-full border cursor-pointer ${cardBg}`}>☑️ Dari Centang</button>
            <button onClick={() => { setCardSourceIds(null); setCardKeyInput(''); setCardStatus(''); }} className={`px-2.5 py-1 rounded-full border cursor-pointer ${cardBg}`}>📚 Semua</button>
            <button onClick={() => window.print()} className={`px-3 py-1 rounded-full font-bold cursor-pointer ${accentBg}`}>🖨️ Print Kartu ({kartuList.length})</button>
            <button onClick={() => setViewMode('table')} className={`px-2.5 py-1 rounded-full border cursor-pointer ${fgSoft} ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>⬅️ Kembali Tabel</button>
          </div>

          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 print-card-grid"
            style={{ fontSize: `${9.5 * cardFont}px` }}
          >
            {kartuList.map((card, idx) => {
              const first = card.items[0];
              const borderC = isDark ? 'border-[#003152]' : 'border-[#c7d2fe]';
              return (
                <div
                  key={`${card.key}-${card.part}-${idx}`}
                  className={`rounded-xl border p-2.5 flex flex-col gap-1.5 break-inside-avoid print:bg-white print:text-black print:border-black print:min-h-[8.5cm] ${isDark ? 'bg-[#001630] border-[#003152]' : 'bg-white border-[#c7d2fe]'}`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className={`font-extrabold uppercase tracking-wide ${isDark ? 'text-[#38bdf8]' : 'text-[#2563eb]'}`}>
                        {settings.companyName} · KARTU PRODUKSI
                      </div>
                      <div className={`text-[0.85em] ${fgSoft}`}>
                        {cardGroupMode === 'invoice' ? 'INV' : 'PO'}: <b className="font-mono">{card.key}</b> · {first.nama} ({first.sumber})
                      </div>
                      <div className={`text-[0.8em] ${fgSoft}`}>
                        Tgl: {first.tanggal} · Batas Kirim: <b className="text-rose-400">{first.batas_kirim}</b>
                      </div>
                    </div>
                    <div className="shrink-0 bg-white p-0.5 rounded">
                      <QrCodeSvg value={card.key} size={38} />
                    </div>
                  </div>
                  <table className="w-full border-collapse text-[0.78em]">
                    <thead>
                      <tr className={isDark ? 'bg-[#94a3fd]/15' : 'bg-blue-50'}>
                        <th className={`border p-1 ${borderC}`}>IMG</th>
                        <th className={`border p-1 text-left ${borderC}`}>SKU / MODEL</th>
                        <th className={`border p-1 ${borderC}`}>UKR</th>
                        <th className={`border p-1 ${borderC}`}>TAS / TINTA</th>
                        <th className={`border p-1 ${borderC}`}>S/W</th>
                        <th className={`border p-1 text-right ${borderC}`}>QTY</th>
                      </tr>
                    </thead>
                    <tbody>
                      {card.items.map((it) => (
                        <tr key={it.id}>
                          <td className={`border p-0.5 text-center ${borderC}`}>
                            {it.gambar ? <img src={it.gambar} alt="" className="w-6 h-6 object-cover rounded mx-auto" /> : '—'}
                          </td>
                          <td className={`border p-1 ${borderC}`}>
                            <div className="font-mono font-bold">{it.sku}</div>
                            <div className="opacity-75">{it.model} · {it.gramasi}G</div>
                          </td>
                          <td className={`border p-1 text-center ${borderC}`}>{it.ukuran}</td>
                          <td className={`border p-1 ${borderC}`}>{it.warna_tas} / {it.warna_tinta}</td>
                          <td className={`border p-1 text-center font-mono ${borderC}`}>{it.sisi}S/{it.warna_count}W</td>
                          <td className={`border p-1 text-right font-extrabold ${borderC}`}>{it.qty}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="mt-auto pt-2 flex items-end justify-between gap-2 text-[0.72em]">
                    <div className={`flex-1 ${fgSoft}`}>Ket: {first.keterangan || '-'}</div>
                    <div className={`font-bold ${isDark ? 'text-[#38bdf8]' : 'text-[#2563eb]'}`}>Hal {card.part}/{card.totalParts}</div>
                    <div className="grid grid-cols-4 gap-1 flex-1 text-center">
                      {['DESAIN', 'AFDRUK', 'CETAK', 'PACK'].map((s) => (
                        <div key={s} className={`border-t pt-0.5 ${borderC}`}>{s}</div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL FORM PESANAN SABLON */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 no-print">
          <div className={`w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[18px] border p-4 shadow-2xl ${cardBg}`}>
            <div className={`flex items-center justify-between pb-2 mb-3 border-b ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>
              <div className="font-bold text-sm flex items-center gap-2">📝 <span>{editingId ? 'Edit Pesanan Sablon' : 'Form Pesanan Sablon'}</span></div>
              <button onClick={() => setModalOpen(false)} className="text-lg opacity-70 hover:opacity-100 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveForm} className="space-y-3 text-[11px]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div><div className={`text-[9px] mb-0.5 ${fgSoft}`}>Tanggal</div><input type="date" value={formTanggal} onChange={(e) => setFormTanggal(e.target.value)} className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} /></div>
                <div><div className={`text-[9px] mb-0.5 ${fgSoft}`}>Batas Kirim</div><input type="date" value={formBatas} onChange={(e) => setFormBatas(e.target.value)} className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Sumber</div>
                  <select value={formSumber} onChange={(e) => setFormSumber(e.target.value)} className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`}>
                    {['Offline', 'Shopee', 'Tokopedia', 'Lazada', 'TikTok', 'Blibli'].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div><div className={`text-[9px] mb-0.5 ${fgSoft}`}>Nama Pelanggan</div><input value={formNama} onChange={(e) => setFormNama(e.target.value)} placeholder="Nama pelanggan" className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} /></div>
                <div><div className={`text-[9px] mb-0.5 ${fgSoft}`}>Invoice</div><input value={formInvoice} onChange={(e) => setFormInvoice(e.target.value)} placeholder="Otomatis jika kosong" className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div><div className={`text-[9px] mb-0.5 ${fgSoft}`}>No. Pre Order</div><input value={formPo} onChange={(e) => setFormPo(e.target.value)} placeholder="Otomatis jika kosong" className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} /></div>
                <div>
                  <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Status</div>
                  <select value={formStatus} onChange={(e) => setFormStatus(e.target.value as SablonStatusCode)} className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`}>
                    {SABLON_STATUS_FLOW.map((s) => <option key={s.code} value={s.code}>{s.label} ({s.code})</option>)}
                  </select>
                </div>
              </div>

              <fieldset className={`border border-dashed rounded-xl p-3 space-y-2 ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>
                <legend className={`px-2 text-[10px] font-bold ${fgSoft}`}>Item Batch</legend>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="relative">
                    <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Cari / Ketik SKU</div>
                    <input
                      value={skuSearch}
                      onFocus={() => setShowSuggest(true)}
                      onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
                      onChange={(e) => { setSkuSearch(e.target.value); setShowSuggest(true); }}
                      placeholder="Cth: HLS20-HITAM"
                      className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`}
                    />
                    {showSuggest && skuMatches.length > 0 && (
                      <div className={`absolute z-20 left-0 right-0 top-full mt-1 max-h-44 overflow-auto rounded-lg border shadow-xl ${cardBg}`}>
                        {skuMatches.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onMouseDown={() => {
                              setSkuSearch(p.sku);
                              setBSku(p.sku);
                              setBModel(p.model);
                              setBUkuran(p.size);
                              setBWarnaTas(p.color.toUpperCase());
                              setBGramasi(String(p.gsm));
                              setShowSuggest(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 border-b last:border-0 text-[10px] cursor-pointer ${isDark ? 'border-[#003152] hover:bg-[#38bdf8]/15' : 'border-[#c7d2fe] hover:bg-blue-50'}`}
                          >
                            <div className={`font-mono font-bold ${isDark ? 'text-[#38bdf8]' : 'text-[#2563eb]'}`}>{p.sku}</div>
                            <div className="opacity-75">{p.name} · {p.size} · {p.color}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div><div className={`text-[9px] mb-0.5 ${fgSoft}`}>SKU</div><input value={bSku} onChange={(e) => setBSku(e.target.value)} placeholder="HLS20-HITAM" className={`w-full rounded-lg border px-2 py-1.5 font-mono ${inputCls}`} /></div>
                  <div><div className={`text-[9px] mb-0.5 ${fgSoft}`}>Gramasi (GSM)</div><input value={bGramasi} onChange={(e) => setBGramasi(e.target.value)} placeholder="65 / 75" className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} /></div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div><div className={`text-[9px] mb-0.5 ${fgSoft}`}>Model</div><input value={bModel} onChange={(e) => setBModel(e.target.value)} className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} /></div>
                  <div><div className={`text-[9px] mb-0.5 ${fgSoft}`}>Ukuran</div><input value={bUkuran} onChange={(e) => setBUkuran(e.target.value)} className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} /></div>
                  <div><div className={`text-[9px] mb-0.5 ${fgSoft}`}>Warna Tas</div><input value={bWarnaTas} onChange={(e) => setBWarnaTas(e.target.value)} className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} /></div>
                  <div><div className={`text-[9px] mb-0.5 ${fgSoft}`}>Jumlah (pcs)</div><input type="number" min={1} value={bQty} onChange={(e) => setBQty(Number(e.target.value) || 1)} className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} /></div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <div><div className={`text-[9px] mb-0.5 ${fgSoft}`}>Jumlah Sisi (S)</div><input type="number" min={1} max={4} value={bSisi} onChange={(e) => setBSisi(Number(e.target.value) || 1)} className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} /></div>
                  <div className="sm:col-span-2">
                    <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Warna Tinta ({bInkPalette.length} terpilih)</div>
                    <div className={`flex flex-wrap gap-1 max-h-20 overflow-y-auto rounded-lg border p-1.5 ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>
                      {PRICELIST_20_COLORS.map((c) => {
                        const active = bInkPalette.includes(c.label);
                        return (
                          <button
                            key={c.label}
                            type="button"
                            onClick={() => setBInkPalette((prev) => (prev.includes(c.label) ? prev.filter((x) => x !== c.label) : [...prev, c.label]))}
                            style={{ background: c.bg, color: c.fg }}
                            className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold cursor-pointer border ${active ? 'ring-2 ring-cyan-400 border-white' : 'border-black/20 opacity-65'}`}
                          >
                            {active ? '✓ ' : ''}{c.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Harga (pcs)</div>
                    <input value={bHargaManual} onChange={(e) => setBHargaManual(e.target.value)} placeholder="Otomatis jika kosong" className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} />
                    <input value={bImgUrl} onChange={(e) => setBImgUrl(e.target.value)} placeholder="URL gambar (opsional)" className={`w-full mt-1 rounded-lg border px-2 py-1 text-[9.5px] ${inputCls}`} />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="button" onClick={handleAddBatch} className="px-3 py-1.5 rounded-full bg-[#22c55e] text-[#001630] font-bold cursor-pointer">
                    ➕ Tambah Batch
                  </button>
                </div>

                {batchItems.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-[9.5px]">
                      <thead>
                        <tr className={isDark ? 'bg-[#001630]' : 'bg-blue-50'}>
                          {['Model', 'Ukuran', 'Tas', 'Tinta', 'GSM', 'SKU', 'S/W', 'Qty', 'Hrg/pcs', 'Subtotal', ''].map((h) => (
                            <th key={h} className={`border p-1 ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {batchItems.map((b, i) => (
                          <tr key={i}>
                            <td className={`border p-1 ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{b.model}</td>
                            <td className={`border p-1 ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{b.ukuran}</td>
                            <td className={`border p-1 ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{b.warna_tas}</td>
                            <td className={`border p-1 ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{b.warna_tinta}</td>
                            <td className={`border p-1 text-center ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{b.gramasi}</td>
                            <td className={`border p-1 font-mono ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{b.sku}</td>
                            <td className={`border p-1 text-center ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{b.sisi}S/{b.warna_count}W</td>
                            <td className={`border p-1 text-right ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{b.qty}</td>
                            <td className={`border p-1 text-right ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{fmtRpDot(b.harga_pcs)}</td>
                            <td className={`border p-1 text-right font-bold ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>{fmtRpDot(b.subtotal)}</td>
                            <td className={`border p-1 text-center ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>
                              <button type="button" onClick={() => setBatchItems((p) => p.filter((_, idx) => idx !== i))} className="text-rose-400 cursor-pointer">×</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </fieldset>

              <div>
                <div className={`text-[9px] mb-0.5 ${fgSoft}`}>Keterangan</div>
                <textarea rows={2} value={formKet} onChange={(e) => setFormKet(e.target.value)} placeholder="Catatan produksi/pengiriman" className={`w-full rounded-lg border px-2 py-1.5 ${inputCls}`} />
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => { setBatchItems([]); setFormKet(''); }} className={`px-4 py-1.5 rounded-full border cursor-pointer ${fgSoft} ${isDark ? 'border-[#003152]' : 'border-[#c7d2fe]'}`}>↺ Reset</button>
                <button type="submit" className={`px-5 py-1.5 rounded-full font-extrabold cursor-pointer ${accentBg}`}>💾 Simpan Pesanan</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PRATINJAU GAMBAR */}
      {imgModalRow && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 no-print">
          <div className={`w-full max-w-sm rounded-2xl border p-4 space-y-3 ${cardBg}`}>
            <div className="flex justify-between items-center font-bold text-xs">
              <span>🖼️ Pratinjau / Ubah Gambar ({imgModalRow.sku})</span>
              <button onClick={() => setImgModalRow(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="text-center">
              {imgUrlDraft ? <img src={imgUrlDraft} alt="" className="max-h-52 mx-auto rounded-lg border border-current/20" /> : <div className="py-10 opacity-50 text-xs">Belum ada gambar</div>}
            </div>
            <input value={imgUrlDraft} onChange={(e) => setImgUrlDraft(e.target.value)} placeholder="URL gambar..." className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputCls}`} />
            <div className="flex justify-end gap-2 text-xs">
              <button onClick={() => setImgModalRow(null)} className="px-3 py-1 rounded-full border border-current/20 cursor-pointer">Batal</button>
              <button
                onClick={() => {
                  setRows((prev) => prev.map((r) => (r.id === imgModalRow.id ? { ...r, gambar: imgUrlDraft.trim() } : r)));
                  setImgModalRow(null);
                  showToast('Gambar diperbarui');
                }}
                className={`px-4 py-1 rounded-full font-bold cursor-pointer ${accentBg}`}
              >
                💾 Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 no-print">
          <div className={`w-full max-w-xs rounded-2xl border p-4 space-y-3 text-center text-xs ${cardBg}`}>
            <div className="font-bold text-sm">Hapus Pesanan?</div>
            <div className={fgSoft}>Baris pesanan akan dihapus dari daftar sablon.</div>
            <div className="flex justify-center gap-2">
              <button onClick={() => setConfirmDeleteId(null)} className="px-3 py-1.5 rounded-full border border-current/20 cursor-pointer">Batal</button>
              <button
                onClick={() => {
                  setRows((prev) => prev.filter((r) => r.id !== confirmDeleteId));
                  setSelectedIds((prev) => prev.filter((x) => x !== confirmDeleteId));
                  setConfirmDeleteId(null);
                  showToast('Pesanan dihapus');
                }}
                className="px-3 py-1.5 rounded-full bg-rose-600 text-white font-bold cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =================== 2. STOK GUDANG — 1:1 REWRITE OF stok_gudang_1a8d1668.html =================== */
const DEFAULT_PALET: [string, string, string][] = [
  ['ABU-ABU', '#777777', 'ABU'],
  ['BIRU MUDA', '#7ec8e3', 'BIRMUD'],
  ['BIRU POCARI', '#4ab3ff', 'POCARI'],
  ['BIRU TOSCA', '#1abc9c', 'BIRTOS'],
  ['BIRU TUA (BCA)', '#005bac', 'BCA'],
  ['COKELAT', '#7B3F00', 'COKLAT'],
  ['CREAM', '#f5deb3', 'KREM'],
  ['HIJAU MUDA', '#90ee90', 'HIJMUD'],
  ['HIJAU TOSCA', '#16a085', 'HIJTOS'],
  ['HIJAU TUA', '#006400', 'HIJTU'],
  ['HITAM', '#000000', 'HITAM'],
  ['KUNING', '#ffe800', 'KUNING'],
  ['MAGENTA', '#ff00ff', 'MAGE'],
  ['MARUN', '#800000', 'MARUN'],
  ['MERAH', '#ff0f0f', 'MERAH'],
  ['MIX', 'linear-gradient(90deg,#f00,#ff0,#0f0,#00f,#f0f)', 'BEBAS'],
  ['PINK', '#ffb6c1', 'PINK'],
  ['PUTIH', '#ffffff', 'PUTIH'],
  ['UNGU', '#7d3cff', 'UNGU'],
];

const DEFAULT_MODEL_CODE: Record<string, string> = {
  HLS: 'HLS',
  HBPA: 'HBPA',
  KRESEK: 'KS',
  OVAL: 'OV',
  'HBPA DUS': 'HD',
  'HLS (IF FLEXO WILCO)': 'LW',
  'HLS (IF LAMINASI WILCO)': 'LWL',
};

const DEFAULT_MODEL_SIZES: Record<string, string[]> = {
  HLS: ['20x26x8 cm', '25x35x8 cm', '30x40x8 cm', '38x45x10 cm'],
  HBPA: ['20x30x10 cm', '25x35x10 cm', '30x40x10 cm', '35x45x12 cm'],
  KRESEK: ['17x33x10 cm', '28x45x12 cm', '36x50x15 cm'],
  OVAL: ['20x26 cm', '25x35 cm', '30x40 cm'],
  'HBPA DUS': ['18x18 cm', '20x20 cm', '22x22 cm', '25x25 cm'],
  'HLS (IF FLEXO WILCO)': ['30x40x8 cm', '38x45x10 cm'],
  'HLS (IF LAMINASI WILCO)': ['30x40x8 cm', '38x45x10 cm'],
};

interface LegacyStockRow {
  id: string;
  supplier: string;
  gudang: string;
  tgl_masuk: string;
  tgl_faktur: string;
  tgl_jatuh: string;
  no_nota: string;
  no_sj: string;
  ppn_status: 'Include' | 'No';
  ppn: number;
  sku: string;
  kategori: string;
  model: string;
  ukuran: string;
  warna: string;
  gramasi: number;
  harga: number;
  jumlah: number;
  total: number;
  fp_no: string;
  status: 'LUNAS' | 'TERHUTANG' | 'TERLAMBAT';
}

interface CustomColor {
  name: string;
  code: string;
  color: string;
}

export function StokGudangView() {
  const { products, suppliers, settings, adjustStock, showToast } = useHadeStore();

  // Accordions (all 4 open by default like original)
  const [accOpen, setAccOpen] = useState({ master: true, header: true, batch: true, data: true });
  const toggleAcc = (k: keyof typeof accOpen) => setAccOpen((p) => ({ ...p, [k]: !p[k] }));

  // Master data & custom colors
  const [userColors, setUserColors] = useState<CustomColor[]>(() => lsGet<CustomColor[]>('user_colors', []));
  const [userModels] = useState<{ name: string; code: string }[]>(() => lsGet('user_models', []));
  const allModelNames = useMemo(() => Array.from(new Set([...Object.keys(DEFAULT_MODEL_CODE), ...userModels.map((m) => m.name)])).sort(), [userModels]);
  const totalUniqueSizes = useMemo(() => new Set(Object.values(DEFAULT_MODEL_SIZES).flat()).size, []);

  // Stock table data persisted in canonical `stock` key
  const [stockRows, setStockRows] = useState<LegacyStockRow[]>(() => {
    const saved = lsGet<LegacyStockRow[]>('stock', []);
    if (saved.length > 0 && saved[0]?.supplier) return saved;
    return products.slice(0, 8).map((p, i) => {
      const qty = p.stockGudang || 120;
      const hrg = Math.round(p.price * 0.62);
      const total = qty * hrg;
      const ppn = Math.round(total * 0.12);
      return {
        id: `stk-${p.id}`,
        supplier: suppliers[i % suppliers.length]?.name || 'Pabrik JS',
        gudang: 'Gudang Utama Bogor',
        tgl_masuk: '2026-12-20',
        tgl_faktur: '2026-12-20',
        tgl_jatuh: '2027-01-19',
        no_nota: `NT-2026-0${i + 1}`,
        no_sj: `SJ-2026-0${i + 1}`,
        ppn_status: i % 2 === 0 ? 'Include' : 'No',
        ppn: i % 2 === 0 ? ppn : 0,
        sku: p.sku,
        kategori: 'Tas Spunbond',
        model: p.model,
        ukuran: p.size,
        warna: p.color.toUpperCase(),
        gramasi: p.gsm,
        harga: hrg,
        jumlah: qty,
        total,
        fp_no: i % 2 === 0 ? `010.006-26.00001${i}` : '-',
        status: i % 3 === 0 ? 'TERHUTANG' : 'LUNAS',
      };
    });
  });

  useEffect(() => { lsSet('stock', stockRows); }, [stockRows]);
  useEffect(() => { lsSet('user_colors', userColors); }, [userColors]);

  // Header Pemasukan state
  const todayIso = new Date().toISOString().slice(0, 10);
  const [hSupplier, setHSupplier] = useState(suppliers[0]?.name || 'Pabrik JS');
  const [hGudang, setHGudang] = useState('Gudang Utama Bogor');
  const [hTglMasuk, setHTglMasuk] = useState(todayIso);
  const [hTglFaktur, setHTglFaktur] = useState(todayIso);
  const [hNoNota, setHNoNota] = useState('');
  const [hNoSj, setHNoSj] = useState('');
  const [hBayar, setHBayar] = useState<'Cash' | 'Transfer' | 'Tempo'>('Cash');
  const [hPpnStatus, setHPpnStatus] = useState<'Include' | 'No'>('Include');
  const [hStatus, setHStatus] = useState<'LUNAS' | 'TERHUTANG' | 'TERLAMBAT'>('LUNAS');
  const [hTempoTerm, setHTempoTerm] = useState<'1m' | '2m' | '3m' | 'date'>('1m');
  const [hTglJatuh, setHTglJatuh] = useState(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [hFpNo, setHFpNo] = useState('');
  const [hFiles, setHFiles] = useState<{ nota?: string; sj?: string; fp?: string; pay?: string }>({});

  // Batch input state
  const [iKategori, setIKategori] = useState('Tas Spunbond');
  const [iModel, setIModel] = useState('HLS');
  const [iUkuran, setIUkuran] = useState('25x35x8 cm');
  const [selectedColors, setSelectedColors] = useState<string[]>(['HITAM']);
  const [cName, setCName] = useState('');
  const [cCode, setCCode] = useState('');
  const [cPick, setCPick] = useState('#222222');
  const [iGramasi, setIGramasi] = useState(65);
  const [iSatuan, setISatuan] = useState<'pcs' | 'lusin' | 'kodi' | 'custom'>('lusin');
  const [iMulCustom, setIMulCustom] = useState(12);
  const [iJumlah, setIJumlah] = useState(10);
  const [iUnitHarga, setIUnitHarga] = useState(12000);
  const [batchRows, setBatchRows] = useState<{ sku: string; kategori: string; model: string; ukuran: string; warna: string; gramasi: number; harga: number; jumlah: number; total: number }[]>([]);

  // Data table filter/sort/print state
  const [fSupplier, setFSupplier] = useState('');
  const [fGudang, setFGudang] = useState('');
  const [fPpn, setFPpn] = useState('');
  const [fPeriod, setFPeriod] = useState<'all' | 'today' | 'thisweek' | 'thismonth' | 'thisquarter' | 'range'>('all');
  const [fFrom, setFFrom] = useState('');
  const [fTo, setFTo] = useState('');
  const [fQ, setFQ] = useState('');
  const [admName, setAdmName] = useState('Admin Gudang');
  const [sortCol, setSortCol] = useState<keyof LegacyStockRow | ''>('');
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [confirmReset, setConfirmReset] = useState(false);

  const mul = iSatuan === 'kodi' ? 20 : iSatuan === 'lusin' ? 12 : iSatuan === 'custom' ? Math.max(1, iMulCustom) : 1;
  const hargaPcs = mul > 0 ? Math.round(iUnitHarga / mul) : 0;
  const qtyPerWarnaPcs = Math.max(0, iJumlah) * mul;
  const previewTotal = qtyPerWarnaPcs * hargaPcs * selectedColors.length;

  const paletteItems = useMemo(
    () => [
      ...DEFAULT_PALET.map((d) => ({ name: d[0], color: d[1], code: d[2], custom: false })),
      ...userColors.map((c) => ({ ...c, custom: true })),
    ],
    [userColors]
  );

  const makeSku = (model: string, ukuran: string, warnaName: string) => {
    const mc = DEFAULT_MODEL_CODE[model.toUpperCase()] || model.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    const sz = (ukuran.match(/\d+/) || [''])[0];
    const hitColor = paletteItems.find((p) => p.name === warnaName);
    const wc = hitColor?.code || warnaName.slice(0, 4).toUpperCase();
    return `${mc}${sz}-${wc}`;
  };

  const handleBayarChange = (val: 'Cash' | 'Transfer' | 'Tempo') => {
    setHBayar(val);
    if (val === 'Tempo') {
      setHStatus('TERHUTANG');
      const days = hTempoTerm === '1m' ? 30 : hTempoTerm === '2m' ? 60 : 90;
      setHTglJatuh(new Date(Date.now() + days * 86400000).toISOString().slice(0, 10));
    } else {
      setHStatus('LUNAS');
    }
  };

  const handleAddBatchRows = () => {
    if (selectedColors.length === 0) {
      showToast('Pilih minimal 1 warna dari palet', 'error');
      return;
    }
    const created = selectedColors.map((w) => ({
      sku: makeSku(iModel, iUkuran, w),
      kategori: iKategori,
      model: iModel,
      ukuran: iUkuran,
      warna: w,
      gramasi: iGramasi,
      harga: hargaPcs,
      jumlah: qtyPerWarnaPcs,
      total: qtyPerWarnaPcs * hargaPcs,
    }));
    setBatchRows((prev) => [...prev, ...created]);
    showToast(`${created.length} baris warna masuk ke batch`);
  };

  const handleSaveBatchToStock = () => {
    if (batchRows.length === 0) {
      showToast('Batch masih kosong', 'error');
      return;
    }
    const entries: LegacyStockRow[] = batchRows.map((b, i) => ({
      id: `stk-${Date.now()}-${i}`,
      supplier: hSupplier || 'Umum',
      gudang: hGudang || 'Gudang Utama',
      tgl_masuk: hTglMasuk,
      tgl_faktur: hTglFaktur,
      tgl_jatuh: hTglJatuh,
      no_nota: hNoNota || `NT-${Date.now().toString().slice(-5)}`,
      no_sj: hNoSj || '-',
      ppn_status: hPpnStatus,
      ppn: hPpnStatus === 'Include' ? Math.round(b.total * 0.12) : 0,
      sku: b.sku,
      kategori: b.kategori,
      model: b.model,
      ukuran: b.ukuran,
      warna: b.warna,
      gramasi: b.gramasi,
      harga: b.harga,
      jumlah: b.jumlah,
      total: b.total,
      fp_no: hFpNo || '-',
      status: hStatus,
    }));
    setStockRows((prev) => [...entries, ...prev]);
    // Also bump matching product stockGudang if SKU prefix matches
    entries.forEach((e) => {
      const match = products.find((p) => p.sku.toUpperCase() === e.sku.toUpperCase() || (p.model === e.model && p.size === e.ukuran));
      if (match) adjustStock(match.id, e.jumlah, 0, 'MASUK_GUDANG', `${e.no_sj} | ${e.supplier}`);
    });
    setBatchRows([]);
    showToast(`${entries.length} item berhasil disimpan ke Data Stock Gudang`);
  };

  const filteredStock = useMemo(() => {
    const q = fQ.trim().toLowerCase();
    const list = stockRows.filter((r) => {
      if (fSupplier && r.supplier !== fSupplier) return false;
      if (fGudang && r.gudang !== fGudang) return false;
      if (fPpn && r.ppn_status !== fPpn) return false;
      if (q && !`${r.sku} ${r.model} ${r.ukuran} ${r.warna} ${r.no_nota} ${r.no_sj} ${r.status} ${r.supplier}`.toLowerCase().includes(q)) return false;
      if (fPeriod === 'today' && r.tgl_masuk !== todayIso) return false;
      if (fPeriod === 'thisweek') {
        const diff = (Date.now() - Date.parse(r.tgl_masuk)) / 86400000;
        if (diff > 7) return false;
      }
      if (fPeriod === 'thismonth' && r.tgl_masuk.slice(0, 7) !== todayIso.slice(0, 7)) return false;
      if (fPeriod === 'range') {
        if (fFrom && r.tgl_masuk < fFrom) return false;
        if (fTo && r.tgl_masuk > fTo) return false;
      }
      return true;
    });
    if (!sortCol) return list;
    return [...list].sort((a, b) => {
      const va = a[sortCol];
      const vb = b[sortCol];
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * sortDir;
      return String(va).localeCompare(String(vb), 'id') * sortDir;
    });
  }, [stockRows, fSupplier, fGudang, fPpn, fQ, fPeriod, fFrom, fTo, todayIso, sortCol, sortDir]);

  const sumBatchQty = batchRows.reduce((s, r) => s + r.jumlah, 0);
  const sumBatchVal = batchRows.reduce((s, r) => s + r.total, 0);
  const sumStockQty = filteredStock.reduce((s, r) => s + r.jumlah, 0);
  const sumStockVal = filteredStock.reduce((s, r) => s + r.total, 0);
  const sumStockPpn = filteredStock.reduce((s, r) => s + r.ppn, 0);

  const uniqueSuppliers = Array.from(new Set([...suppliers.map((s) => s.name), ...stockRows.map((r) => r.supplier)]));
  const uniqueGudangs = Array.from(new Set(['Gudang Utama Bogor', 'Gudang Sablon', ...stockRows.map((r) => r.gudang)]));

  const toggleSort = (col: keyof LegacyStockRow) => {
    if (sortCol === col) setSortDir((d) => (d === 1 ? -1 : 1));
    else { setSortCol(col); setSortDir(1); }
  };

  return (
    <div className="space-y-3.5 text-xs">
      {/* Header Title matching stok_gudang_1a8d1668.html */}
      <div className="flex flex-wrap items-end justify-between gap-2 no-print">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 leading-tight">Stok Gudang</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Master produk • Penerimaan barang • Sinkron dengan Supplier &amp; Kasir</p>
        </div>
      </div>

      {/* ACCORDION 1: Master Model & Ukuran */}
      <section className="rounded-xl border border-[#dfe2ea] dark:border-slate-800 bg-white dark:bg-[#020817] overflow-hidden no-print">
        <button onClick={() => toggleAcc('master')} className={`w-full px-3.5 py-3 flex items-center gap-2 text-left cursor-pointer ${accOpen.master ? 'bg-[#e8f0ff] dark:bg-slate-900' : 'bg-[#eef3ff] dark:bg-slate-950'}`}>
          <h3 className="font-bold text-sm text-[#0b2540] dark:text-slate-100">Master Model &amp; Ukuran</h3>
          <span className="text-[11px] text-[#6b8199] dark:text-slate-400 hidden sm:inline">Export/Import Excel • Kolom: Nama model | SKU Model | Nama Ukuran | SKU Ukuran | Hapus</span>
          <span className="ml-auto text-[#4e6b88] text-xs">{accOpen.master ? '▼' : '▶'}</span>
        </button>
        {accOpen.master && (
          <div className="p-3.5 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() =>
                  exportCsvFile(
                    'master_model_ukuran.csv',
                    ['Nama model', 'SKU Model', 'Nama Ukuran', 'SKU Ukuran', 'Hapus'],
                    allModelNames.flatMap((m) => (DEFAULT_MODEL_SIZES[m] || ['25x35x8 cm']).map((sz) => [m, DEFAULT_MODEL_CODE[m] || m.slice(0, 4), sz, (sz.match(/\d+/) || [''])[0], 'Tidak']))
                  )
                }
                className="px-3 py-1.5 rounded-lg border border-[#dfe2ea] dark:border-slate-700 bg-[#eef5ff] dark:bg-slate-900 font-semibold cursor-pointer"
              >
                ⬇️ Export Master (.csv)
              </button>
              <span className="px-2.5 py-1 rounded-full border border-[#dfe2ea] dark:border-slate-700 bg-white dark:bg-slate-900">
                Model: <b>{allModelNames.length}</b>
              </span>
              <span className="px-2.5 py-1 rounded-full border border-[#dfe2ea] dark:border-slate-700 bg-white dark:bg-slate-900">
                Ukuran unik: <b>{totalUniqueSizes}</b>
              </span>
            </div>
            <p className="text-[11px] text-[#6b8199]">
              Baris contoh: <i>HLS (Ultah Hade) | UT | 25x35x8 cm | 25 | Tidak</i>.
            </p>
          </div>
        )}
      </section>

      {/* ACCORDION 2: Header Pemasukan */}
      <section className="rounded-xl border border-[#dfe2ea] dark:border-slate-800 bg-white dark:bg-[#020817] overflow-hidden no-print">
        <button onClick={() => toggleAcc('header')} className={`w-full px-3.5 py-3 flex items-center gap-2 text-left cursor-pointer ${accOpen.header ? 'bg-[#e8f0ff] dark:bg-slate-900' : 'bg-[#eef3ff] dark:bg-slate-950'}`}>
          <h3 className="font-bold text-sm text-[#0b2540] dark:text-slate-100">Header Pemasukan</h3>
          <span className="text-[11px] text-[#6b8199] dark:text-slate-400 hidden sm:inline">Tempo→auto Terhutang • Cash/Transfer→bukti bayar • PPN Include/No</span>
          <span className="ml-auto text-[#4e6b88] text-xs">{accOpen.header ? '▼' : '▶'}</span>
        </button>
        {accOpen.header && (
          <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Nama Suplier</label>
              <input list="sg-sup" value={hSupplier} onChange={(e) => setHSupplier(e.target.value)} className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
              <datalist id="sg-sup">{uniqueSuppliers.map((s) => <option key={s} value={s} />)}</datalist>
            </div>
            <div>
              <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Gudang</label>
              <input list="sg-gdg" value={hGudang} onChange={(e) => setHGudang(e.target.value)} className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
              <datalist id="sg-gdg">{uniqueGudangs.map((g) => <option key={g} value={g} />)}</datalist>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Tanggal Masuk</label>
                <input type="date" value={hTglMasuk} onChange={(e) => setHTglMasuk(e.target.value)} className="w-full px-2 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
              </div>
              <div>
                <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Tgl Faktur</label>
                <input type="date" value={hTglFaktur} onChange={(e) => setHTglFaktur(e.target.value)} className="w-full px-2 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
              </div>
            </div>
            <div>
              <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">No. Nota/Invoice</label>
              <input value={hNoNota} onChange={(e) => setHNoNota(e.target.value)} placeholder="Nomor nota" className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
            </div>
            <div>
              <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">No. SJ</label>
              <input value={hNoSj} onChange={(e) => setHNoSj(e.target.value)} placeholder="Nomor surat jalan" className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
            </div>
            <div>
              <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Metode Bayar</label>
              <select value={hBayar} onChange={(e) => handleBayarChange(e.target.value as 'Cash' | 'Transfer' | 'Tempo')} className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                <option>Cash</option><option>Transfer</option><option>Tempo</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Status PPN</label>
              <select value={hPpnStatus} onChange={(e) => setHPpnStatus(e.target.value as 'Include' | 'No')} className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                <option value="Include">Include</option><option value="No">No</option>
              </select>
              <div className="text-[10px] text-[#6b8199] mt-0.5">Kolom “PPN (Rp)” dihitung dari Total jika Include.</div>
            </div>
            <div>
              <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Status</label>
              <select value={hStatus} onChange={(e) => setHStatus(e.target.value as 'LUNAS' | 'TERHUTANG' | 'TERLAMBAT')} className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                <option>LUNAS</option><option>TERHUTANG</option><option>TERLAMBAT</option>
              </select>
            </div>
            {hBayar === 'Tempo' && (
              <div>
                <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Tenor Tempo</label>
                <select
                  value={hTempoTerm}
                  onChange={(e) => {
                    const v = e.target.value as '1m' | '2m' | '3m' | 'date';
                    setHTempoTerm(v);
                    if (v !== 'date') {
                      const d = v === '1m' ? 30 : v === '2m' ? 60 : 90;
                      setHTglJatuh(new Date(Date.now() + d * 86400000).toISOString().slice(0, 10));
                    }
                  }}
                  className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900"
                >
                  <option value="1m">1 Bulan</option><option value="2m">2 Bulan</option><option value="3m">3 Bulan</option><option value="date">Pilih tanggal…</option>
                </select>
              </div>
            )}
            <div>
              <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Tgl Jatuh Tempo</label>
              <input type="date" value={hTglJatuh} onChange={(e) => setHTglJatuh(e.target.value)} className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
            </div>
            <div>
              <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Lampiran Nota (PDF/JPG)</label>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setHFiles((f) => ({ ...f, nota: e.target.files?.[0]?.name }))} className="w-full text-[11px] px-2 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg" />
              {hFiles.nota && <div className="text-[10px] text-emerald-600 mt-0.5">✓ {hFiles.nota}</div>}
            </div>
            <div>
              <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Lampiran Surat Jalan (PDF/JPG)</label>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setHFiles((f) => ({ ...f, sj: e.target.files?.[0]?.name }))} className="w-full text-[11px] px-2 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg" />
              {hFiles.sj && <div className="text-[10px] text-emerald-600 mt-0.5">✓ {hFiles.sj}</div>}
            </div>
            <div>
              <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Faktur Pajak (opsional)</label>
              <input value={hFpNo} onChange={(e) => setHFpNo(e.target.value)} placeholder="Nomor faktur pajak" className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
            </div>
            {hBayar !== 'Tempo' && (
              <div>
                <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Bukti Pembayaran ({hBayar})</label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setHFiles((f) => ({ ...f, pay: e.target.files?.[0]?.name }))} className="w-full text-[11px] px-2 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg" />
                {hFiles.pay && <div className="text-[10px] text-emerald-600 mt-0.5">✓ {hFiles.pay}</div>}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ACCORDION 3: Input Item (Batch) */}
      <section className="rounded-xl border border-[#dfe2ea] dark:border-slate-800 bg-white dark:bg-[#020817] overflow-hidden no-print">
        <button onClick={() => toggleAcc('batch')} className={`w-full px-3.5 py-3 flex items-center gap-2 text-left cursor-pointer ${accOpen.batch ? 'bg-[#e8f0ff] dark:bg-slate-900' : 'bg-[#eef3ff] dark:bg-slate-950'}`}>
          <h3 className="font-bold text-sm text-[#0b2540] dark:text-slate-100">Input Item (Batch)</h3>
          <span className="text-[11px] text-[#6b8199] dark:text-slate-400 hidden sm:inline">Preview harga • Palet warna interaktif • Export/Import</span>
          <span className="ml-auto text-[#4e6b88] text-xs">{accOpen.batch ? '▼' : '▶'}</span>
        </button>
        {accOpen.batch && (
          <div className="p-3.5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Kategori</label>
                <input value={iKategori} onChange={(e) => setIKategori(e.target.value)} className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
              </div>
              <div>
                <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Model</label>
                <input list="sg-model" value={iModel} onChange={(e) => setIModel(e.target.value)} className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
                <datalist id="sg-model">{allModelNames.map((m) => <option key={m} value={m} />)}</datalist>
              </div>
              <div>
                <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Ukuran (PxTxL) cm</label>
                <input list="sg-size" value={iUkuran} onChange={(e) => setIUkuran(e.target.value)} className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
                <datalist id="sg-size">{(DEFAULT_MODEL_SIZES[iModel.toUpperCase()] || []).map((s) => <option key={s} value={s} />)}</datalist>
              </div>
            </div>

            {/* Interactive Swatch Color Palette */}
            <div>
              <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1.5">Warna (klik untuk pilih/batal)</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                {paletteItems.map((p) => {
                  const sel = selectedColors.includes(p.name);
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => setSelectedColors((prev) => (prev.includes(p.name) ? prev.filter((x) => x !== p.name) : [...prev, p.name]))}
                      className={`relative flex items-center gap-2 border rounded-[10px] px-2 py-1.5 text-left cursor-pointer transition ${
                        sel
                          ? 'border-[#0d6efd] ring-2 ring-[#0d6efd]/20 bg-blue-50/40 dark:bg-blue-950/30'
                          : 'border-[#cfd8ea] dark:border-slate-700 bg-white dark:bg-slate-900'
                      }`}
                    >
                      <span className="w-[22px] h-[22px] rounded-md border border-black/15 shrink-0" style={{ background: p.color }} />
                      <span className="text-[11px] font-semibold leading-tight truncate pr-4">{p.name}</span>
                      {sel && (
                        <span className="absolute right-1.5 top-1.5 w-4 h-4 rounded-full bg-[#0d6efd] text-white text-[10px] flex items-center justify-center font-bold">✓</span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="h-px bg-[#dfe2ea] dark:bg-slate-800 my-3" />
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                <div><label className="block text-[10px] text-[#3d5872] dark:text-slate-400 mb-0.5">Tambah Warna (Nama)</label><input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="mis. MAGENTA" className="w-full px-2 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
                <div><label className="block text-[10px] text-[#3d5872] dark:text-slate-400 mb-0.5">Kode Warna (SKU)</label><input value={cCode} onChange={(e) => setCCode(e.target.value)} placeholder="mis. MAGE" className="w-full px-2 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
                <div><label className="block text-[10px] text-[#3d5872] dark:text-slate-400 mb-0.5">Pilih Warna</label><input type="color" value={cPick} onChange={(e) => setCPick(e.target.value)} className="w-full h-8 p-0.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg" /></div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!cName.trim()) return;
                      const nm = cName.trim().toUpperCase();
                      setUserColors((prev) => [...prev.filter((x) => x.name !== nm), { name: nm, code: (cCode.trim() || nm.slice(0, 4)).toUpperCase(), color: cPick }]);
                      setCName('');
                      setCCode('');
                      showToast(`Warna ${nm} disimpan`);
                    }}
                    className="flex-1 py-1.5 px-2 rounded-lg border border-[#dfe2ea] dark:border-slate-700 bg-[#eef5ff] dark:bg-slate-800 font-semibold cursor-pointer"
                  >
                    + Simpan Warna
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const before = userColors.length;
                      setUserColors((prev) => prev.filter((x) => !selectedColors.includes(x.name)));
                      if (userColors.length < before) showToast('Warna custom terpilih dihapus');
                    }}
                    className="py-1.5 px-2 rounded-lg border border-rose-200 bg-[#ffe5e5] text-rose-700 font-semibold cursor-pointer"
                    title="Hapus warna custom terpilih"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div><label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Gramasi (GSM)</label><input type="number" min={1} value={iGramasi} onChange={(e) => setIGramasi(Number(e.target.value) || 65)} className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
              <div>
                <label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Satuan</label>
                <div className="flex gap-1.5">
                  <select value={iSatuan} onChange={(e) => setISatuan(e.target.value as 'pcs' | 'lusin' | 'kodi' | 'custom')} className="flex-1 px-2 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                    <option value="pcs">1 pcs</option><option value="lusin">1 lusin (12 pcs)</option><option value="kodi">1 kodi (20 pcs)</option><option value="custom">Custom…</option>
                  </select>
                  {iSatuan === 'custom' && <input type="number" min={1} value={iMulCustom} onChange={(e) => setIMulCustom(Number(e.target.value) || 1)} className="w-16 px-2 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />}
                </div>
              </div>
              <div><label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Jumlah (sesuai Satuan)</label><input type="number" min={1} value={iJumlah} onChange={(e) => setIJumlah(Number(e.target.value) || 0)} className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
              <div><label className="block text-[11px] text-[#3d5872] dark:text-slate-400 mb-1">Unit Harga (Rp)</label><input type="number" value={iUnitHarga} onChange={(e) => setIUnitHarga(Number(e.target.value) || 0)} className="w-full px-2.5 py-2 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" /></div>
            </div>

            {/* Live Preview Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full border border-[#dfe2ea] dark:border-slate-700">SKU contoh: <b className="font-mono">{selectedColors[0] ? makeSku(iModel, iUkuran, selectedColors[0]) : '—'}</b></span>
              <span className="px-2.5 py-1 rounded-full border border-[#dfe2ea] dark:border-slate-700">Hrg/1 satuan: <b>{fmtRpDot(iUnitHarga)}</b></span>
              <span className="px-2.5 py-1 rounded-full border border-[#dfe2ea] dark:border-slate-700">Hrg/pcs: <b>{fmtRpDot(hargaPcs)}</b></span>
              <span className="px-2.5 py-1 rounded-full border border-[#dfe2ea] dark:border-slate-700">Qty/warna (pcs): <b>{qtyPerWarnaPcs}</b></span>
              <span className="px-2.5 py-1 rounded-full border border-[#dfe2ea] dark:border-slate-700">Total ({selectedColors.length} warna): <b>{fmtRpDot(previewTotal)}</b></span>
              <button onClick={handleAddBatchRows} className="px-3 py-1.5 rounded-lg bg-[#0d6efd] text-white font-bold cursor-pointer">Tambah ke Batch</button>
              <button onClick={() => setBatchRows([])} className="px-3 py-1.5 rounded-lg bg-[#fff8e6] text-amber-900 border border-amber-200 font-semibold cursor-pointer">Bersihkan Batch</button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[12px] min-w-[760px]">
                <thead>
                  <tr className="bg-[#f2f6ff] dark:bg-slate-900">
                    {['SKU', 'Kategori', 'Model', 'Ukuran', 'Warna', 'GSM', 'Hrg/pcs', 'Qty (pcs)', 'Total', 'Aksi'].map((h) => (
                      <th key={h} className={`p-2 border border-[#dfe2ea] dark:border-slate-700 ${['Hrg/pcs', 'Qty (pcs)', 'Total'].includes(h) ? 'text-right' : h === 'Aksi' ? 'text-center' : 'text-left'}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {batchRows.map((b, i) => (
                    <tr key={i}>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 font-mono font-bold">{b.sku}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700">{b.kategori}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700">{b.model}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700">{b.ukuran}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700">{b.warna}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-center">{b.gramasi}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right tabular-nums">{fmtRpDot(b.harga)}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right tabular-nums">{b.jumlah.toLocaleString('id-ID')}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right font-bold tabular-nums">{fmtRpDot(b.total)}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-center">
                        <button onClick={() => setBatchRows((p) => p.filter((_, idx) => idx !== i))} className="text-rose-600 font-bold cursor-pointer">Hapus</button>
                      </td>
                    </tr>
                  ))}
                  {batchRows.length === 0 && (
                    <tr><td colSpan={10} className="p-4 text-center text-[#6b8199] border border-[#dfe2ea] dark:border-slate-700">Belum ada item di batch.</td></tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-[#f2f6ff] dark:bg-slate-900 font-bold">
                    <th colSpan={7} className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right">TOTAL</th>
                    <th className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right tabular-nums">{sumBatchQty.toLocaleString('id-ID')}</th>
                    <th className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right tabular-nums">{fmtRpDot(sumBatchVal)}</th>
                    <th className="p-2 border border-[#dfe2ea] dark:border-slate-700" />
                  </tr>
                </tfoot>
              </table>
            </div>
            <button onClick={handleSaveBatchToStock} className="px-4 py-2 rounded-lg bg-[#0d6efd] text-white font-bold cursor-pointer">Simpan ke Gudang</button>
          </div>
        )}
      </section>

      {/* ACCORDION 4: Data Stock Gudang — EXACT 19 COLUMNS */}
      <section className="rounded-xl border border-[#dfe2ea] dark:border-slate-800 bg-white dark:bg-[#020817] overflow-hidden">
        <button onClick={() => toggleAcc('data')} className={`w-full px-3.5 py-3 flex items-center gap-2 text-left cursor-pointer no-print ${accOpen.data ? 'bg-[#e8f0ff] dark:bg-slate-900' : 'bg-[#eef3ff] dark:bg-slate-950'}`}>
          <h3 className="font-bold text-sm text-[#0b2540] dark:text-slate-100">Data Stock Gudang</h3>
          <span className="text-[11px] text-[#6b8199] dark:text-slate-400 hidden sm:inline">Print A4 Potrait (hanya tabel + ringkasan) • Klik header untuk urutkan</span>
          <span className="ml-auto text-[#4e6b88] text-xs">{accOpen.data ? '▼' : '▶'}</span>
        </button>
        {accOpen.data && (
          <div className="p-3.5 space-y-3">
            {/* Print-only header */}
            <div className="hidden print:flex justify-between items-start mb-2 text-[11px]">
              <div>
                <div><b>Data diambil dari sortiran:</b> {fSupplier || 'Semua Suplier'} / {fGudang || 'Semua Gudang'}</div>
                <div><b>Tanggal:</b> {todayIso}</div>
                <div><b>Admin:</b> {admName}</div>
              </div>
              <div className="text-right">
                <div className="font-extrabold">{settings.companyName}</div>
                <div>{settings.address}</div>
                <div>WA: {settings.whatsapp}</div>
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-2 no-print">
              <select value={fSupplier} onChange={(e) => setFSupplier(e.target.value)} className="px-2 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                <option value="">— Semua Suplier —</option>
                {uniqueSuppliers.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={fGudang} onChange={(e) => setFGudang(e.target.value)} className="px-2 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                <option value="">— Semua Gudang —</option>
                {uniqueGudangs.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
              <select value={fPpn} onChange={(e) => setFPpn(e.target.value)} className="px-2 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                <option value="">— Semua PPN —</option><option value="Include">Include</option><option value="No">No</option>
              </select>
              <select value={fPeriod} onChange={(e) => setFPeriod(e.target.value as typeof fPeriod)} className="px-2 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900">
                <option value="all">Selamanya</option><option value="today">Hari ini</option><option value="thisweek">Minggu ini</option><option value="thismonth">Bulan ini</option><option value="thisquarter">Kuartal ini</option><option value="range">Tanggal ke Tanggal…</option>
              </select>
              {fPeriod === 'range' && (
                <>
                  <input type="date" value={fFrom} onChange={(e) => setFFrom(e.target.value)} className="px-2 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
                  <input type="date" value={fTo} onChange={(e) => setFTo(e.target.value)} className="px-2 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900" />
                </>
              )}
              <input value={fQ} onChange={(e) => setFQ(e.target.value)} placeholder="Cari SKU/Model/Ukuran/Warna/Nota/SJ/Status" className="px-2.5 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 min-w-[220px]" />
              <input value={admName} onChange={(e) => setAdmName(e.target.value)} placeholder="Nama Admin (untuk print)" className="px-2.5 py-1.5 border border-[#dfe2ea] dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 w-40" />
              <button onClick={() => window.print()} className="px-3 py-1.5 rounded-lg border border-[#dfe2ea] dark:border-slate-700 bg-[#eef5ff] dark:bg-slate-800 cursor-pointer">🖨️ Print</button>
              <button
                onClick={() =>
                  exportCsvFile(
                    'stock_gudang.csv',
                    ['Suplier', 'Gudang', 'Tgl Masuk', 'Tgl Faktur', 'Jatuh Tempo', 'No Nota', 'No SJ', 'PPN (Rp)', 'SKU', 'Kategori', 'Model', 'Ukuran', 'Warna', 'GSM', 'Harga/pcs', 'Jumlah (pcs)', 'Total', 'Faktur Pajak', 'Status'],
                    filteredStock.map((r) => [r.supplier, r.gudang, r.tgl_masuk, r.tgl_faktur, r.tgl_jatuh, r.no_nota, r.no_sj, r.ppn, r.sku, r.kategori, r.model, r.ukuran, r.warna, r.gramasi, r.harga, r.jumlah, r.total, r.fp_no, r.status])
                  )
                }
                className="px-3 py-1.5 rounded-lg border border-[#dfe2ea] dark:border-slate-700 bg-[#eef5ff] dark:bg-slate-800 cursor-pointer"
              >
                ⬇️ Export (.csv)
              </button>
              <button
                onClick={() => {
                  const ids = new Set(filteredStock.map((x) => x.id));
                  setStockRows((prev) => prev.map((r) => (ids.has(r.id) ? { ...r, status: 'LUNAS' } : r)));
                  showToast(`${ids.size} baris ditandai LUNAS`);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#e8fff0] text-emerald-800 border border-emerald-200 font-semibold cursor-pointer"
              >
                ✔️ Pelunasan Massal
              </button>
              <button onClick={() => setConfirmReset(true)} className="px-3 py-1.5 rounded-lg bg-[#ffe5e5] text-rose-700 border border-rose-200 font-semibold cursor-pointer">
                🗑️ Reset Tabel
              </button>
            </div>

            {/* Exact 19-column table */}
            <div className="overflow-x-auto max-h-[60vh]">
              <table className="w-full border-collapse text-[11.5px] min-w-[1460px]">
                <thead>
                  <tr className="bg-[#f2f6ff] dark:bg-slate-900">
                    {(
                      [
                        ['supplier', 'Suplier'],
                        ['gudang', 'Gudang'],
                        ['tgl_masuk', 'Tgl Masuk'],
                        ['tgl_faktur', 'Tgl Faktur'],
                        ['tgl_jatuh', 'Jatuh Tempo'],
                        ['no_nota', 'No Nota'],
                        ['no_sj', 'No SJ'],
                        ['ppn', 'PPN (Rp)'],
                        ['sku', 'SKU'],
                        ['kategori', 'Kategori'],
                        ['model', 'Model'],
                        ['ukuran', 'Ukuran'],
                        ['warna', 'Warna'],
                        ['gramasi', 'GSM'],
                        ['harga', 'Harga/pcs'],
                        ['jumlah', 'Jumlah (pcs)'],
                        ['total', 'Total'],
                        ['fp_no', 'Faktur Pajak'],
                        ['status', 'Status'],
                      ] as [keyof LegacyStockRow, string][]
                    ).map(([key, label]) => (
                      <th
                        key={key}
                        onClick={() => toggleSort(key)}
                        className={`p-2 border border-[#dfe2ea] dark:border-slate-700 cursor-pointer whitespace-nowrap select-none ${['ppn', 'harga', 'jumlah', 'total'].includes(key) ? 'text-right' : 'text-left'}`}
                      >
                        {label} {sortCol === key ? (sortDir === 1 ? '▲' : '▼') : ''}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredStock.map((r) => (
                    <tr key={r.id} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40">
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 font-semibold whitespace-nowrap">{r.supplier}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 whitespace-nowrap">{r.gudang}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 font-mono whitespace-nowrap">{r.tgl_masuk}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 font-mono whitespace-nowrap">{r.tgl_faktur}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 font-mono whitespace-nowrap">{r.tgl_jatuh}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 font-mono whitespace-nowrap">{r.no_nota}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 font-mono whitespace-nowrap">{r.no_sj}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right tabular-nums">{fmtRpDot(r.ppn)}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 font-mono font-bold text-[#0a58ca] dark:text-blue-400 whitespace-nowrap">{r.sku}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 whitespace-nowrap">{r.kategori}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 whitespace-nowrap">{r.model}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 whitespace-nowrap">{r.ukuran}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 whitespace-nowrap">{r.warna}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-center">{r.gramasi}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right tabular-nums">{fmtRpDot(r.harga)}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right font-bold tabular-nums">{r.jumlah.toLocaleString('id-ID')}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right font-bold tabular-nums">{fmtRpDot(r.total)}</td>
                      <td className="p-2 border border-[#dfe2ea] dark:border-slate-700 font-mono whitespace-nowrap">{r.fp_no}</td>
                      <td
                        onDoubleClick={() => {
                          const next = r.status === 'LUNAS' ? 'TERHUTANG' : 'LUNAS';
                          setStockRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: next } : x)));
                          showToast(`Status ${r.sku} → ${next}`);
                        }}
                        title="Double-click untuk ubah status"
                        className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-center cursor-pointer"
                      >
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.status === 'LUNAS' ? 'bg-emerald-100 text-emerald-800' : r.status === 'TERLAMBAT' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-[#f2f6ff] dark:bg-slate-900 font-extrabold">
                    <th colSpan={15} className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right">TOTAL</th>
                    <th className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right tabular-nums">{sumStockQty.toLocaleString('id-ID')}</th>
                    <th className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right tabular-nums">{fmtRpDot(sumStockVal)}</th>
                    <th colSpan={2} className="p-2 border border-[#dfe2ea] dark:border-slate-700 text-right tabular-nums">PPN: {fmtRpDot(sumStockPpn)}</th>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Admin Signature Block */}
            <div className="flex justify-end pt-4">
              <div className="w-52 text-center">
                <div className="h-10" />
                <div className="border-t border-slate-700 dark:border-slate-400 pt-1 font-bold">{admName || 'Admin'}</div>
              </div>
            </div>
          </div>
        )}
      </section>

      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 no-print">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#dfe2ea] dark:border-slate-700 p-4 w-full max-w-xs space-y-3 text-center">
            <div className="font-bold text-sm">Reset Tabel Data Stock?</div>
            <p className="text-[11px] text-slate-500">Semua baris di tabel stock gudang lokal akan dikosongkan.</p>
            <div className="flex justify-center gap-2">
              <button onClick={() => setConfirmReset(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">Batalkan</button>
              <button onClick={() => { setStockRows([]); setConfirmReset(false); showToast('Tabel stock dikosongkan'); }} className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer">Reset</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =================== 3. PENERIMAAN GUDANG TANPA HARGA (stock_masuk_gudang_456cb57e.html) =================== */
export function TerimaGudangView() {
  const { products, adjustStock, movements } = useHadeStore();
  const [selectedId, setSelectedId] = useState(products[0]?.id || '');
  const [qty, setQty] = useState(100);
  const [noSj, setNoSj] = useState('SJ-SUP-001');
  const [pic, setPic] = useState('Staf Gudang');

  return (
    <div className="space-y-4">
      <div className="hade-panel-card rounded-2xl p-4 space-y-3 text-xs">
        <div className="font-extrabold text-sm flex items-center gap-2">
          <PackageCheck className="w-4 h-4 text-emerald-600" /> Penerimaan Barang Fisik (Tanpa Nominal Harga)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
          <div className="sm:col-span-4"><label className="font-bold">Produk / SKU</label><select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 bg-white dark:bg-slate-900">{products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name} ({p.size})</option>)}</select></div>
          <div className="sm:col-span-2"><label className="font-bold">Qty Fisik</label><input type="number" value={qty} onChange={(e) => setQty(Number(e.target.value) || 0)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 font-bold bg-white dark:bg-slate-900" /></div>
          <div className="sm:col-span-2"><label className="font-bold">No. SJ</label><input value={noSj} onChange={(e) => setNoSj(e.target.value)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 font-mono bg-white dark:bg-slate-900" /></div>
          <div className="sm:col-span-2"><label className="font-bold">Penerima</label><input value={pic} onChange={(e) => setPic(e.target.value)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 bg-white dark:bg-slate-900" /></div>
          <div className="sm:col-span-2"><button onClick={() => adjustStock(selectedId, qty, 0, 'MASUK_GUDANG', `SJ: ${noSj}`, pic)} className="w-full py-2 rounded-xl bg-emerald-600 text-white font-extrabold cursor-pointer">Terima</button></div>
        </div>
      </div>

      <div className="hade-panel-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 font-extrabold text-sm border-b border-slate-200 dark:border-slate-800">Riwayat Terima Barang Fisik</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-900">
                <th className="p-2.5 text-left">Waktu</th>
                <th className="p-2.5 text-left">SKU</th>
                <th className="p-2.5 text-left">Barang</th>
                <th className="p-2.5 text-right">Qty Masuk</th>
                <th className="p-2.5 text-left">Keterangan</th>
                <th className="p-2.5 text-left">PIC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {movements.filter((m) => m.type === 'MASUK_GUDANG').map((m) => (
                <tr key={m.id}>
                  <td className="p-2.5 font-mono text-[11px]">{m.date}</td>
                  <td className="p-2.5 font-mono font-bold">{m.sku}</td>
                  <td className="p-2.5 font-bold">{m.productName}</td>
                  <td className="p-2.5 text-right font-extrabold text-emerald-600">+{m.qtyDelta}</td>
                  <td className="p-2.5">{m.note}</td>
                  <td className="p-2.5">{m.actor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =================== 4. FINANCE KONTROL STOK & PEMBELIAN — 19 EXACT COLUMNS (stock_masuk_finance_063c371b.html) =================== */
export function FinancePembelianView() {
  const { products, suppliers, settings } = useHadeStore();
  const rows = useMemo(
    () =>
      products.slice(0, 8).map((p, i) => {
        const qty = (i + 1) * 120;
        const modal = Math.round(p.price * 0.62);
        const sub = qty * modal;
        const ppnPct = settings.ppnRate;
        const ppnRp = Math.round(sub * (ppnPct / 100));
        return {
          suplier: suppliers[i % suppliers.length]?.name || 'Pabrik JS',
          gudang: 'Gudang Utama Bogor',
          tglMasuk: '2026-12-20',
          noSj: `SJ-2026-0${i + 1}`,
          noNota: `NT-FIN-0${i + 1}`,
          sku: p.sku,
          model: p.model,
          ukuran: p.size,
          warna: p.color,
          gsm: p.gsm,
          qty,
          hargaModal: modal,
          subTotal: sub,
          ppnPct,
          ppnRp,
          totalPpn: sub + ppnRp,
          tglFaktur: '2026-12-20',
          jatuhTempo: '2027-01-19',
          fpNo: `010.006-26.0000010${i}`,
        };
      }),
    [products, suppliers, settings.ppnRate]
  );

  return (
    <div className="hade-panel-card rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="font-extrabold text-sm flex items-center gap-2">
          <Calculator className="w-4 h-4 text-blue-600" /> Finance — Kontrol Stok &amp; Pembelian (19 Kolom)
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.print()} className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 cursor-pointer"><Printer className="w-3.5 h-3.5" /> Print</button>
          <button
            onClick={() =>
              exportCsvFile(
                'finance_pembelian.csv',
                ['Suplier', 'Gudang', 'Tgl Masuk', 'No SJ', 'No Nota', 'SKU', 'Model', 'Ukuran', 'Warna', 'GSM', 'Qty', 'Harga Modal', 'SubTotal', 'PPN %', 'PPN Rp', 'Total+PPN', 'Tgl Faktur', 'Jatuh Tempo', 'FP No'],
                rows.map((r) => [r.suplier, r.gudang, r.tglMasuk, r.noSj, r.noNota, r.sku, r.model, r.ukuran, r.warna, r.gsm, r.qty, r.hargaModal, r.subTotal, r.ppnPct, r.ppnRp, r.totalPpn, r.tglFaktur, r.jatuhTempo, r.fpNo])
              )
            }
            className="text-xs font-bold text-blue-600 flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[11px] border-collapse min-w-[1400px]">
          <thead>
            <tr className="bg-slate-900 text-white">
              {['Suplier', 'Gudang', 'Tgl Masuk', 'No SJ', 'No Nota', 'SKU', 'Model', 'Ukuran', 'Warna', 'GSM', 'Qty', 'Harga Modal', 'SubTotal', 'PPN %', 'PPN Rp', 'Total+PPN', 'Tgl Faktur', 'Jatuh Tempo', 'FP No'].map((h) => (
                <th key={h} className="p-2 text-left whitespace-nowrap border-r border-slate-700 last:border-0">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {rows.map((r) => (
              <tr key={r.noNota} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 whitespace-nowrap">
                <td className="p-2 font-bold">{r.suplier}</td>
                <td className="p-2">{r.gudang}</td>
                <td className="p-2 font-mono">{r.tglMasuk}</td>
                <td className="p-2 font-mono">{r.noSj}</td>
                <td className="p-2 font-mono">{r.noNota}</td>
                <td className="p-2 font-mono font-bold">{r.sku}</td>
                <td className="p-2">{r.model}</td>
                <td className="p-2">{r.ukuran}</td>
                <td className="p-2">{r.warna}</td>
                <td className="p-2 text-center">{r.gsm}</td>
                <td className="p-2 text-right font-bold tabular-nums">{r.qty}</td>
                <td className="p-2 text-right tabular-nums">{formatRupiah(r.hargaModal)}</td>
                <td className="p-2 text-right tabular-nums">{formatRupiah(r.subTotal)}</td>
                <td className="p-2 text-center">{r.ppnPct}%</td>
                <td className="p-2 text-right tabular-nums">{formatRupiah(r.ppnRp)}</td>
                <td className="p-2 text-right font-extrabold tabular-nums text-blue-700 dark:text-blue-300">{formatRupiah(r.totalPpn)}</td>
                <td className="p-2 font-mono">{r.tglFaktur}</td>
                <td className="p-2 font-mono">{r.jatuhTempo}</td>
                <td className="p-2 font-mono">{r.fpNo}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =================== 5. STOCK ETALASE 2-TABLE TRANSFER (stock_etalase_ae7517a8.html) =================== */
export function StockEtalaseView() {
  const { products, adjustStock } = useHadeStore();
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({});

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <div className="hade-panel-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 bg-blue-50 dark:bg-blue-950/40 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm flex items-center gap-2">
          <ArrowLeftRight className="w-4 h-4 text-blue-600" /> Tabel 1: Stok Gudang → Pindah ke Etalase
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-900">
                <th className="p-2 text-left">SKU</th>
                <th className="p-2 text-left">Model / Ukuran / Warna</th>
                <th className="p-2 text-right">Stok</th>
                <th className="p-2 text-center">Qty Pindah</th>
                <th className="p-2 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {products.map((p) => {
                const q = qtyMap[`g-${p.id}`] ?? 20;
                return (
                  <tr key={p.id}>
                    <td className="p-2 font-mono font-bold text-[10px]">{p.sku}</td>
                    <td className="p-2"><strong>{p.model}</strong> {p.size} · {p.color} · {p.gsm}G</td>
                    <td className="p-2 text-right font-bold tabular-nums">{p.stockGudang}</td>
                    <td className="p-2 text-center"><input type="number" min={1} value={q} onChange={(e) => setQtyMap((m) => ({ ...m, [`g-${p.id}`]: Number(e.target.value) || 0 }))} className="w-16 border border-slate-300 dark:border-slate-700 rounded px-1.5 py-1 text-center tabular-nums bg-white dark:bg-slate-900" /></td>
                    <td className="p-2 text-center"><button onClick={() => adjustStock(p.id, -q, q, 'PINDAH_ETALASE', 'Mutasi Gudang → Etalase')} className="px-2 py-1 rounded bg-blue-600 text-white font-bold text-[10px] inline-flex items-center gap-0.5 cursor-pointer">Kirim <ArrowRight className="w-3 h-3" /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="hade-panel-card rounded-2xl overflow-hidden">
        <div className="px-4 py-3 bg-emerald-50 dark:bg-emerald-950/40 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm flex items-center gap-2">
          <Boxes className="w-4 h-4 text-emerald-600" /> Tabel 2: Stok Etalase Toko → Kembalikan
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-900">
                <th className="p-2 text-left">SKU</th>
                <th className="p-2 text-left">Model / Ukuran / Warna</th>
                <th className="p-2 text-right">Etalase</th>
                <th className="p-2 text-center">Qty Aksi</th>
                <th className="p-2 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {products.map((p) => {
                const q = qtyMap[`e-${p.id}`] ?? 10;
                return (
                  <tr key={p.id}>
                    <td className="p-2 font-mono font-bold text-[10px]">{p.sku}</td>
                    <td className="p-2"><strong>{p.model}</strong> {p.size} · {p.color} · {p.gsm}G</td>
                    <td className="p-2 text-right font-bold text-emerald-600 tabular-nums">{p.stockEtalase}</td>
                    <td className="p-2 text-center"><input type="number" min={1} value={q} onChange={(e) => setQtyMap((m) => ({ ...m, [`e-${p.id}`]: Number(e.target.value) || 0 }))} className="w-16 border border-slate-300 dark:border-slate-700 rounded px-1.5 py-1 text-center tabular-nums bg-white dark:bg-slate-900" /></td>
                    <td className="p-2 text-center"><button onClick={() => adjustStock(p.id, q, -q, 'PINDAH_ETALASE', 'Retur Etalase → Gudang')} className="px-2 py-1 rounded bg-slate-700 text-white font-bold text-[10px] cursor-pointer">← Balik</button></td>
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

/* =================== 6. STOCK OPNAME (stock_opname_2395eed3.html) =================== */
export function StockOpnameView() {
  const { products, adjustStock } = useHadeStore();
  const [aktualMap, setAktualMap] = useState<Record<string, number>>({});
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});

  return (
    <div className="hade-panel-card rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-extrabold text-sm flex items-center gap-2">
        <ClipboardCheck className="w-4 h-4 text-violet-600" /> Stock Opname — Gudang (Sistem vs Aktual vs Selisih)
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs min-w-[780px]">
          <thead>
            <tr className="bg-slate-100 dark:bg-slate-900">
              <th className="p-2.5 text-left">SKU</th>
              <th className="p-2.5 text-left">Nama</th>
              <th className="p-2.5 text-left">Attrib (Model/Ukuran/Warna/GSM)</th>
              <th className="p-2.5 text-right">Sistem</th>
              <th className="p-2.5 text-center">Aktual</th>
              <th className="p-2.5 text-right">Selisih</th>
              <th className="p-2.5 text-left">Catatan</th>
              <th className="p-2.5 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {products.map((p) => {
              const akt = aktualMap[p.id] ?? p.stockGudang;
              const diff = akt - p.stockGudang;
              return (
                <tr key={p.id}>
                  <td className="p-2.5 font-mono font-bold">{p.sku}</td>
                  <td className="p-2.5 font-bold">{p.name}</td>
                  <td className="p-2.5 text-slate-500">{p.model} · {p.size} · {p.color} · {p.gsm}G</td>
                  <td className="p-2.5 text-right font-bold tabular-nums">{p.stockGudang}</td>
                  <td className="p-2.5 text-center">
                    <input
                      type="number"
                      value={akt}
                      onChange={(e) => setAktualMap((m) => ({ ...m, [p.id]: Number(e.target.value) || 0 }))}
                      className="w-20 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 text-center font-bold tabular-nums bg-white dark:bg-slate-900"
                    />
                  </td>
                  <td className={`p-2.5 text-right font-extrabold tabular-nums ${diff === 0 ? 'text-slate-400' : diff > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {diff > 0 ? `+${diff}` : diff}
                  </td>
                  <td className="p-2.5">
                    <input
                      value={noteMap[p.id] || ''}
                      onChange={(e) => setNoteMap((m) => ({ ...m, [p.id]: e.target.value }))}
                      placeholder="Catatan opname..."
                      className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 bg-white dark:bg-slate-900"
                    />
                  </td>
                  <td className="p-2.5 text-center">
                    <button
                      disabled={diff === 0}
                      onClick={() => adjustStock(p.id, diff, 0, 'OPNAME', noteMap[p.id] || `Opname: ${p.stockGudang} → ${akt}`)}
                      className="px-2.5 py-1 rounded-lg bg-violet-600 text-white font-bold disabled:opacity-30 cursor-pointer"
                    >
                      Sesuaikan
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

/* =================== 7. DAFTAR PRODUK 15 KOLOM (produk_aeef40cc.html) =================== */
export function DaftarProdukView() {
  const { products } = useHadeStore();
  return (
    <div className="hade-panel-card rounded-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="font-extrabold text-sm">Daftar Produk — ERP Modern (15 Kolom Persis)</div>
        <button
          onClick={() =>
            exportCsvFile(
              'daftar_produk.csv',
              ['Merek', 'Kategori', 'Nama', 'Gramasi', 'Jenis', 'Model', 'Model Alias', 'Ukuran', 'Ukuran Alias', 'Varian', 'Varian Alias', 'Satuan', 'Pack (pcs)', 'SKU'],
              products.map((p) => ['HADE', 'Tas Spunbond', p.name, p.gsm, p.modelLabel, p.model, p.model, p.size, p.size, p.color, p.color, 'Lusin', 12, p.sku])
            )
          }
          className="text-xs font-bold text-blue-600 flex items-center gap-1 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[11px] min-w-[1150px]">
          <thead>
            <tr className="bg-slate-100 dark:bg-slate-900">
              {['Merek', 'Kategori', 'Nama', 'Gramasi (Gsm)', 'Jenis', 'Model', 'Model Alias', 'Ukuran (cm)', 'Ukuran Alias', 'Varian', 'Varian Alias', 'Satuan (Pack)', 'Pack (pcs)', 'SKU', 'Status'].map((h) => (
                <th key={h} className="p-2 text-left whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-2 font-bold">HADE</td>
                <td className="p-2">Tas Spunbond</td>
                <td className="p-2 font-bold">{p.name}</td>
                <td className="p-2 text-center">{p.gsm}</td>
                <td className="p-2">{p.modelLabel}</td>
                <td className="p-2 font-mono">{p.model}</td>
                <td className="p-2 font-mono text-slate-500">{p.model}</td>
                <td className="p-2">{p.size}</td>
                <td className="p-2 text-slate-500">{p.sizeGroup}</td>
                <td className="p-2">{p.color}</td>
                <td className="p-2 text-slate-500">{p.color.slice(0, 3).toUpperCase()}</td>
                <td className="p-2">{p.model === 'OVAL' ? 'Kodi' : 'Lusin'}</td>
                <td className="p-2 text-center">{p.model === 'OVAL' ? 20 : 12}</td>
                <td className="p-2 font-mono font-bold text-blue-600">{p.sku}</td>
                <td className="p-2"><span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">Aktif</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =================== 8. PREVIEW & MAPPING IMPORT (preview_import_a23869fb.html) =================== */
export function PreviewImportView() {
  const { showToast } = useHadeStore();
  const [headers, setHeaders] = useState<string[]>(['SKU', 'Nama Produk', 'Model', 'Ukuran', 'GSM', 'Harga']);
  const [rows, setRows] = useState<string[][]>([
    ['HD-OVL-2026', 'Tas Oval 20x26', 'OVAL', '20x26', '65', '400'],
    ['HD-HLS-2535', 'Tas HLS 25x35', 'HLS', '25x35', '65', '950'],
  ]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter(Boolean).map((l) => l.split(',').map((c) => c.replace(/^"|"$/g, '').trim()));
      if (lines.length > 0) {
        setHeaders(lines[0]);
        setRows(lines.slice(1, 30));
        showToast(`CSV "${f.name}" dimuat (${lines.length - 1} baris)`);
      }
    };
    reader.readAsText(f);
  };

  return (
    <div className="space-y-4">
      <div className="hade-panel-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="font-extrabold text-sm flex items-center gap-2"><Upload className="w-4 h-4 text-blue-600" /> Preview &amp; Mapping Import CSV</div>
        <label className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold cursor-pointer">
          Pilih File CSV
          <input type="file" accept=".csv" className="hidden" onChange={handleUpload} />
        </label>
      </div>
      <div className="hade-panel-card rounded-2xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-slate-100 dark:bg-slate-900">
              {headers.map((h, i) => (
                <th key={i} className="p-2.5 text-left">
                  <div className="font-bold">{h}</div>
                  <select className="mt-1 text-[10px] border border-slate-300 dark:border-slate-700 rounded px-1 py-0.5 bg-white dark:bg-slate-800">
                    <option value={h}>Map → {h}</option>
                    <option value="skip">(Lewati kolom)</option>
                  </select>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((r, ri) => (
              <tr key={ri}>
                {headers.map((_, ci) => <td key={ci} className="p-2.5">{r[ci] || ''}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
