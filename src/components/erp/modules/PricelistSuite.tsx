import React, { useState } from 'react';
import { Check, Printer, RotateCcw, RotateCw, Trash2, Upload } from 'lucide-react';
import { CODE_PRICE_ROWS, SPECIAL_PRICE_ROWS } from '../../../data/seed';
import { useHadeStore } from '../../../store/useHadeStore';
import { formatRupiah, roundPrice } from '../../../lib/engines';
import { lsGet, lsGetRaw, lsSet, lsSetRaw, PRICELIST_20_COLORS } from '../../../lib/erpStorage';
import { QrCodeSvg } from '../../QrCodeSvg';
import { HaDeBadge } from '../../HaDeLogo';

type PricelistChannel = 'offline' | 'online' | 'member' | 'sablon' | 'istimewa_kode';

export function PricelistSuiteView({ channel }: { channel: PricelistChannel }) {
  const { products, settings, updateSettings, showToast } = useHadeStore();

  const [storeName, setStoreName] = useState(settings.companyName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [addr, setAddr] = useState(settings.address);
  const [telp, setTelp] = useState(settings.whatsapp);
  const [logoB64, setLogoB64] = useState<string>(() => lsGetRaw('pl_logo_b64', ''));
  const [qrText, setQrText] = useState<string>(() => lsGetRaw('pl_qr_text', 'https://hadeindonesia.com'));
  const [qrTitle, setQrTitle] = useState<string>(() => lsGetRaw('pl_qr_title', 'Scan di sini'));
  const [search, setSearch] = useState('');

  const signKey =
    channel === 'online'
      ? 'pl_online_sign_img'
      : channel === 'member'
      ? 'pl_member_sign_img'
      : channel === 'sablon'
      ? 'pls_ttd_img'
      : 'pl_normal_sign_img';

  const [signImg, setSignImg] = useState<string>(() => lsGetRaw(signKey, ''));
  const [signRot, setSignRot] = useState<number>(() => Number(lsGetRaw('pls_ttd_rot', '0')) || 0);
  const [overrides, setOverrides] = useState<Record<string, Record<string, number>>>(() =>
    lsGet<Record<string, Record<string, number>>>('pl_normal_price_overrides', {})
  );
  const [editingCell, setEditingCell] = useState<{ key: string; tier: string; val: string } | null>(null);

  // Sablon tier editable prices
  const [sablonTiers, setSablonTiers] = useState(() => lsGet('pls_harga', settings.sablonTiers));
  const [sablonLocked, setSablonLocked] = useState(true);
  const [printLayout, setPrintLayout] = useState<'1' | '2' | '4'>('1');

  const handleFileToDataUrl = (file: File | undefined, cb: (dataUrl: string) => void) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  if (channel === 'istimewa_kode') {
    return (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 bg-white text-slate-900 rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="bg-emerald-100 px-5 py-3 text-center font-extrabold text-sm border-b border-emerald-200">
            Harga Istimewa || 23 Oktober 2026
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-emerald-50 border-b border-emerald-200">
                  <th className="p-2 text-center w-10">No</th>
                  <th className="p-2 text-left">Jenis Barang</th>
                  <th className="p-2 text-center">Ukuran</th>
                  <th className="p-2 text-right">Harga</th>
                  <th className="p-2 text-center">Satuan</th>
                  <th className="p-2 text-center">Qty Per Koli</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SPECIAL_PRICE_ROWS.map((r) => (
                  <tr key={r.no}>
                    <td className="p-2 text-center font-bold">{r.no}</td>
                    <td className="p-2 font-bold">{r.jenisBarang}</td>
                    <td className="p-2 text-center font-mono">{r.ukuran}</td>
                    <td className="p-2 text-right font-extrabold tabular-nums">{r.harga.toLocaleString('id-ID')}</td>
                    <td className="p-2 text-center">{r.satuan}</td>
                    <td className="p-2 text-center">{r.qtyPerKoli}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-4 bg-white text-slate-900 rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="bg-slate-100 px-4 py-3 font-extrabold text-sm border-b border-slate-200 text-center">
            Tabel KODE / HARGA
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="p-2 text-left">KODE</th>
                <th className="p-2 text-right">/pcs</th>
                <th className="p-2 text-right">Pack</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {CODE_PRICE_ROWS.map((r) => {
                const bg =
                  r.group === 'Oval'
                    ? 'bg-amber-50'
                    : r.group === 'LS'
                    ? 'bg-emerald-50'
                    : r.group === 'BXD'
                    ? 'bg-sky-50'
                    : r.group === 'BOX K'
                    ? 'bg-orange-50'
                    : 'bg-purple-50';
                return (
                  <tr key={r.kode}>
                    <td className={`p-2 font-bold ${bg}`}>{r.kode}</td>
                    <td className="p-2 text-right font-mono tabular-nums">{r.hargaPcs.toLocaleString('id-ID')}</td>
                    <td className="p-2 text-right font-extrabold tabular-nums">
                      {formatRupiah(r.hargaPack)} /{r.satuan}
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

  /* ================= SABLON PRICELIST (pricelist_sablon_fda09018.html) ================= */
  if (channel === 'sablon') {
    const tierEntries: { key: keyof typeof sablonTiers; label: string }[] = [
      { key: 't50', label: '50 pcs' },
      { key: 't100', label: '>100 pcs' },
      { key: 't1000', label: '>1.000 pcs' },
      { key: 't10000', label: '>10.000 pcs' },
      { key: 't100000', label: '>100.000 pcs' },
    ];

    return (
      <div className="space-y-3">
        <div className="hade-panel-card rounded-2xl p-3 flex flex-wrap items-center gap-2 text-xs no-print">
          <button onClick={() => setSablonLocked((v) => !v)} className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">
            {sablonLocked ? 'Ubah Harga' : 'Kunci Edit'}
          </button>
          <button
            onClick={() => {
              lsSet('pls_harga', sablonTiers);
              lsSet('pls_harga_updated_at', new Date().toISOString());
              updateSettings({ sablonTiers });
              showToast('Tier Harga Jasa Sablon disimpan & disinkronkan ke Kasir!');
            }}
            className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold cursor-pointer"
          >
            Simpan & Aktifkan ke Kasir
          </button>
          <select value={printLayout} onChange={(e) => setPrintLayout(e.target.value as '1' | '2' | '4')} className="ml-auto border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 bg-white dark:bg-slate-900">
            <option value="1">Layout: 1 per halaman</option>
            <option value="2">Layout: 2 per halaman</option>
            <option value="4">Layout: 4 per halaman</option>
          </select>
          <button onClick={() => window.print()} className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white font-bold flex items-center gap-1.5 cursor-pointer">
            <Printer className="w-4 h-4" /> Print
          </button>
        </div>

        <div className="print-a4 bg-white text-slate-900 rounded-2xl border border-slate-200 p-6 max-w-4xl mx-auto space-y-4 text-xs">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-3">
              <label className="cursor-pointer" title="Klik untuk ganti logo">
                {logoB64 ? <img src={logoB64} alt="Logo" className="w-16 h-16 rounded-xl object-contain border border-slate-200" /> : <HaDeBadge size={56} />}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileToDataUrl(e.target.files?.[0], (u) => { setLogoB64(u); lsSetRaw('pl_logo_b64', u); })} />
              </label>
              <div>
                <div contentEditable={!sablonLocked} suppressContentEditableWarning onBlur={(e) => setStoreName(e.currentTarget.textContent || storeName)} className="text-xl font-black">{storeName}</div>
                <div contentEditable={!sablonLocked} suppressContentEditableWarning onBlur={(e) => setAddr(e.currentTarget.textContent || addr)} className="text-slate-600 max-w-md">{addr}</div>
                <div className="text-emerald-700 font-bold">WA: {telp}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xl font-black text-slate-900">Pricelist Jasa sablon</div>
              <div className="font-bold text-slate-600">Tas kain spunbond</div>
              <div className="text-[11px] text-slate-400">Update: {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
            </div>
          </div>

          {/* Main Big Table */}
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <thead>
              <tr>
                <th colSpan={5} className="p-2.5 bg-slate-100 border border-slate-300 text-center font-black">
                  Harga jasa sablon 1 sisi 1 warna<br />Minimal order (pcs)
                </th>
              </tr>
              <tr className="bg-slate-50">
                {tierEntries.map((t) => (
                  <th key={t.key} className="p-2 border border-slate-300 text-center font-extrabold">{t.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {tierEntries.map((t) => (
                  <td key={t.key} className="p-2 border border-slate-300 text-center">
                    {sablonLocked ? (
                      <span className="text-sm font-black tabular-nums">{formatRupiah(sablonTiers[t.key])}</span>
                    ) : (
                      <input
                        type="number"
                        value={sablonTiers[t.key]}
                        onChange={(e) => setSablonTiers((prev) => ({ ...prev, [t.key]: Number(e.target.value) || 0 }))}
                        className="w-24 text-center border border-blue-300 rounded px-1 py-1 font-bold tabular-nums"
                      />
                    )}
                  </td>
                ))}
              </tr>

              <tr><th colSpan={5} className="p-2 bg-slate-100 border border-slate-300 text-center font-black">Pilihan warna tinta</th></tr>
              <tr>
                <td colSpan={5} className="p-3 border border-slate-300">
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-1">
                    {PRICELIST_20_COLORS.map((c) => (
                      <div key={c.label} style={{ background: c.bg, color: c.fg }} className="h-7 rounded flex items-center justify-center text-[8.5px] font-black border border-slate-700 text-center leading-tight px-0.5">
                        {c.label}
                      </div>
                    ))}
                  </div>
                </td>
              </tr>

              <tr><th colSpan={5} className="p-2 bg-slate-100 border border-slate-300 text-center font-black">Keterangan</th></tr>
              <tr>
                <td colSpan={2} className="p-3 border border-slate-300 align-top whitespace-pre-wrap text-[11px] leading-relaxed">
{`- Minimal order adalah 50 pcs
- Harga hanya untuk jasa sablon, Tidak termasuk tas spunbondnya.
- Harga di atas adalah untuk Jasa sablon 1 sisi 1 warna tinta.
- Jika lebih sisi/warna: (Jumlah sisi × Jumlah warna) × harga tier
- Harga dapat berubah sewaktu waktu tanpa pemberitahuan.`}
                </td>
                <td className="p-3 border border-slate-300 text-center align-middle">
                  <div className="inline-flex flex-col items-center gap-1">
                    <QrCodeSvg value={qrText} size={96} />
                    <input value={qrText} onChange={(e) => { setQrText(e.target.value); lsSetRaw('pls_qr', e.target.value); }} className="no-print text-[10px] border border-slate-300 rounded px-1.5 py-0.5 w-28" />
                  </div>
                </td>
                <td colSpan={2} className="p-3 border border-slate-300 text-center align-top">
                  <div className="font-bold mb-1">Marketing,</div>
                  {signImg ? (
                    <img src={signImg} alt="TTD" style={{ transform: `rotate(${signRot}deg)` }} className="h-16 mx-auto object-contain my-2" />
                  ) : (
                    <div className="h-16 flex items-center justify-center text-slate-300 text-[10px]">(Area TTD)</div>
                  )}
                  <div className="border-t border-slate-400 pt-1 font-extrabold uppercase">{storeName}</div>
                  <div className="flex items-center justify-center gap-1 mt-2 no-print">
                    <label className="px-2 py-1 rounded border border-slate-300 cursor-pointer text-[10px]">
                      <Upload className="w-3 h-3 inline mr-0.5" /> TTD
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileToDataUrl(e.target.files?.[0], (u) => { setSignImg(u); lsSetRaw(signKey, u); })} />
                    </label>
                    <button onClick={() => { const r = signRot - 90; setSignRot(r); lsSetRaw('pls_ttd_rot', String(r)); }} className="p-1 border border-slate-300 rounded cursor-pointer" title="Putar Kiri"><RotateCcw className="w-3 h-3" /></button>
                    <button onClick={() => { const r = signRot + 90; setSignRot(r); lsSetRaw('pls_ttd_rot', String(r)); }} className="p-1 border border-slate-300 rounded cursor-pointer" title="Putar Kanan"><RotateCw className="w-3 h-3" /></button>
                    <button onClick={() => { setSignImg(''); lsSetRaw(signKey, ''); }} className="p-1 border border-rose-300 text-rose-600 rounded cursor-pointer" title="Hapus"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </td>
              </tr>

              <tr><th colSpan={5} className="p-2 bg-slate-100 border border-slate-300 text-center font-black">Kunjungi toko kami di:</th></tr>
              <tr>
                <td colSpan={5} className="p-3 border border-slate-300">
                  <div className="flex flex-wrap justify-center gap-2 text-white font-bold text-[11px]">
                    <span className="px-3.5 py-1.5 rounded-full" style={{ background: '#EE4D2D' }}>Shopee</span>
                    <span className="px-3.5 py-1.5 rounded-full" style={{ background: '#1A60FF' }}>Lazada</span>
                    <span className="px-3.5 py-1.5 rounded-full" style={{ background: '#000000' }}>TikTok</span>
                    <span className="px-3.5 py-1.5 rounded-full" style={{ background: '#03AC0E' }}>Tokopedia</span>
                    <span className="px-3.5 py-1.5 rounded-full" style={{ background: '#0AA1DD' }}>Blibli</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  /* ================= OFFLINE / ONLINE / MEMBER A4 SHEET ================= */
  const [selectedMemberLevel, setSelectedMemberLevel] = useState<'Bronze' | 'Silver' | 'Gold' | 'Diamond'>('Gold');
  const [onlineEventView, setOnlineEventView] = useState<'all' | 'normal' | 'promo' | 'fsh' | 'gajian' | 'fsg' | 'dd' | 'fsdd'>('all');
  const [fPeriode, setFPeriode] = useState('3b');

  const channelLabel =
    channel === 'online'
      ? 'ONLINE MARKETPLACE — Event-based Markup'
      : channel === 'member'
      ? `MEMBER (${selectedMemberLevel} · -${settings.memberRules[selectedMemberLevel].discountPct}%)`
      : 'OFS (OFFLINE NORMAL)';

  const filteredProducts = products.filter((p) =>
    `${p.model} ${p.name} ${p.size} ${p.sku}`.toLowerCase().includes(search.toLowerCase())
  );

  const overrideCount = Object.values(overrides).reduce((acc, o) => acc + Object.keys(o).length, 0);

  const getCellPrice = (key: string, tier: string, computed: number) => {
    const ov = overrides[key]?.[tier];
    return ov !== undefined ? { val: ov, isOver: true } : { val: computed, isOver: false };
  };

  const commitOverride = () => {
    if (!editingCell) return;
    const next = { ...overrides };
    if (!next[editingCell.key]) next[editingCell.key] = {};
    if (editingCell.val.trim() === '') delete next[editingCell.key][editingCell.tier];
    else next[editingCell.key][editingCell.tier] = Number(editingCell.val) || 0;
    setOverrides(next);
    lsSet('pl_normal_price_overrides', next);
    setEditingCell(null);
  };

  const onlineEventCols: { id: Exclude<typeof onlineEventView, 'all'>; label: string; markupPct: number }[] = [
    { id: 'normal', label: 'Normal', markupPct: settings.onlineMarkupPct },
    { id: 'promo', label: 'Promo Harian', markupPct: settings.onlineMarkupPct + 5 },
    { id: 'fsh', label: 'FS Harian', markupPct: settings.onlineMarkupPct + 2 },
    { id: 'gajian', label: 'Gajian', markupPct: settings.onlineMarkupPct + 8 },
    { id: 'fsg', label: 'FS Gajian', markupPct: settings.onlineMarkupPct + 4 },
    { id: 'dd', label: 'Double Date', markupPct: settings.onlineMarkupPct + 12 },
    { id: 'fsdd', label: 'FS Double Date', markupPct: settings.onlineMarkupPct + 6 },
  ];
  const visibleOnlineCols = onlineEventView === 'all' ? onlineEventCols : onlineEventCols.filter((c) => c.id === onlineEventView);

  return (
    <div className="space-y-3">
      {/* Toolbar matching Pricelist_offline / Pricelist_online / pricelist_member */}
      <div className="hade-panel-card rounded-2xl p-3 flex flex-wrap items-center gap-2 text-xs no-print">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari Kategori / Model / Ukuran / SKU..."
          className="border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 min-w-[210px] bg-white dark:bg-slate-900"
        />

        {channel === 'member' && (
          <label className="flex items-center gap-1.5 font-semibold">
            Level Member
            <select
              value={selectedMemberLevel}
              onChange={(e) => setSelectedMemberLevel(e.target.value as typeof selectedMemberLevel)}
              className="border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 bg-white dark:bg-slate-900 font-bold"
            >
              {(['Bronze', 'Silver', 'Gold', 'Diamond'] as const).map((lv) => (
                <option key={lv} value={lv}>
                  {lv} (-{settings.memberRules[lv].discountPct}%)
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="flex items-center gap-1.5 font-semibold">
          Periode
          <select
            value={fPeriode}
            onChange={(e) => setFPeriode(e.target.value)}
            className="border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 bg-white dark:bg-slate-900"
          >
            <option value="bulan_ini">Bulan ini</option>
            <option value="1b">1 bulan</option>
            <option value="3b">3 bulan</option>
            <option value="6b">6 bulan</option>
            <option value="12b">12 bulan</option>
            <option value="all">Semua</option>
          </select>
        </label>

        {channel === 'online' && (
          <label className="flex items-center gap-1.5 font-semibold">
            Tampilkan
            <select
              value={onlineEventView}
              onChange={(e) => setOnlineEventView(e.target.value as typeof onlineEventView)}
              className="border border-slate-300 dark:border-slate-700 rounded-xl px-2 py-1.5 bg-white dark:bg-slate-900"
            >
              <option value="all">Semua kolom event</option>
              {onlineEventCols.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
        )}

        <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold">
          {channel === 'member' ? `Diskon: ${settings.memberRules[selectedMemberLevel].discountPct}%` : 'HPP: AVERAGE'}
        </span>
        <span className="px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 font-bold">
          Override: {overrideCount} sel
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              lsSet('pricelist_active_id', `Pricelist ${channelLabel}`);
              lsSet('pricelist_offline_updated_at', new Date().toISOString());
              showToast(`Pricelist ${channelLabel} diaktifkan ke Kasir`);
            }}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold flex items-center gap-1 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" /> Aktifkan ke Kasir
          </button>
          <button
            onClick={() => window.print()}
            className="px-4 py-1.5 rounded-xl bg-blue-600 text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print A4
          </button>
        </div>
      </div>

      {/* Printable A4 Sheet */}
      <div className="print-a4 bg-white text-[#0b2540] rounded-2xl border border-[#dfe7f1] overflow-hidden shadow-sm">
        {/* Header */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-4 sm:p-5 border-b-[3px] border-[#dfe7f1]">
          <div className="md:col-span-7 flex items-center gap-3">
            <label className="cursor-pointer shrink-0" title="Klik untuk ganti logo">
              {logoB64 ? (
                <img src={logoB64} alt="Logo" className="w-[74px] h-[74px] border border-dashed border-[#dfe7f1] rounded-lg object-contain" />
              ) : (
                <HaDeBadge size={68} />
              )}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileToDataUrl(e.target.files?.[0], (u) => { setLogoB64(u); lsSetRaw('pl_logo_b64', u); })} />
            </label>
            <div className="min-w-0">
              <div contentEditable suppressContentEditableWarning onBlur={(e) => setStoreName(e.currentTarget.textContent || storeName)} className="text-2xl font-black tracking-wide outline-dashed outline-2 outline-transparent focus:outline-blue-300 rounded px-1">
                {storeName}
              </div>
              <div contentEditable suppressContentEditableWarning onBlur={(e) => setTagline(e.currentTarget.textContent || tagline)} className="italic font-semibold text-[#2b7a0b] text-xs px-1">
                {tagline}
              </div>
              <div contentEditable suppressContentEditableWarning onBlur={(e) => setAddr(e.currentTarget.textContent || addr)} className="text-[11px] text-[#2b2b2b] px-1">
                {addr}
              </div>
              <div contentEditable suppressContentEditableWarning onBlur={(e) => setTelp(e.currentTarget.textContent || telp)} className="text-[11px] text-[#2b2b2b] px-1">
                Telp: {telp}
              </div>
            </div>
          </div>
          <div className="md:col-span-5 text-left md:text-right">
            <div className="text-2xl font-black text-[#18345a]">
              {channel === 'online' ? 'Price List — Online Marketplace' : channel === 'member' ? 'Price List — Member' : 'Price List'}
            </div>
            <div className="text-sm font-bold text-[#2b7a0b]">{channelLabel}</div>
            <div className="text-[11px] text-[#6b8199] mt-1">
              Update: {new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
            </div>
          </div>
        </div>

        {/* Table: Online 7 event cols vs Offline/Member 5 qty tier cols */}
        <div className="p-3 overflow-x-auto">
          {channel === 'online' ? (
            <table className="w-full border-collapse border border-[#dfe7f1] text-[11.5px] min-w-[960px]">
              <thead>
                <tr className="bg-[#eaf0fb]">
                  <th className="p-2 border border-[#dfe7f1]">Kategori</th>
                  <th className="p-2 border border-[#dfe7f1] text-left">Model</th>
                  <th className="p-2 border border-[#dfe7f1]">Ukuran</th>
                  <th className="p-2 border border-[#dfe7f1]">Gramasi</th>
                  <th className="p-2 border border-[#dfe7f1]">SKU</th>
                  {visibleOnlineCols.map((c) => (
                    <th key={c.id} className="p-2 border border-[#dfe7f1] text-right whitespace-nowrap">
                      {c.label}
                      <div className="text-[9px] font-normal text-[#6b8199]">+{c.markupPct}%</div>
                    </th>
                  ))}
                  <th className="p-2 border border-[#dfe7f1] text-left">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-blue-50/40">
                    <td className="p-1.5 border border-[#dfe7f1] text-center">{p.modelLabel}</td>
                    <td className="p-1.5 border border-[#dfe7f1] font-bold">{p.name}</td>
                    <td className="p-1.5 border border-[#dfe7f1] text-center font-mono text-[11px]">{p.size}</td>
                    <td className="p-1.5 border border-[#dfe7f1] text-center">{p.gsm}G</td>
                    <td className="p-1.5 border border-[#dfe7f1] text-center font-mono text-[10px]">{p.sku}</td>
                    {visibleOnlineCols.map((c) => {
                      const computed = roundPrice(p.price * (1 + c.markupPct / 100), settings.roundingStep);
                      const cell = getCellPrice(p.sku, `on_${c.id}`, computed);
                      const isEd = editingCell?.key === p.sku && editingCell.tier === `on_${c.id}`;
                      return (
                        <td
                          key={c.id}
                          onClick={() => !isEd && setEditingCell({ key: p.sku, tier: `on_${c.id}`, val: String(cell.val) })}
                          title="Klik untuk override harga event"
                          className={`p-1.5 border border-[#dfe7f1] text-right tabular-nums cursor-pointer ${cell.isOver ? 'bg-[#fff8e1] font-extrabold' : ''}`}
                        >
                          {isEd ? (
                            <input
                              autoFocus
                              value={editingCell.val}
                              onChange={(e) => setEditingCell({ ...editingCell, val: e.target.value })}
                              onBlur={commitOverride}
                              onKeyDown={(e) => e.key === 'Enter' && commitOverride()}
                              className="w-20 text-right border border-blue-400 rounded px-1 py-0.5 text-[11px]"
                            />
                          ) : (
                            formatRupiah(cell.val)
                          )}
                        </td>
                      );
                    })}
                    <td className="p-1.5 border border-[#dfe7f1] text-[10px] text-slate-500">Klik angka untuk override</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full border-collapse border border-[#dfe7f1] text-[12px] min-w-[820px]">
              <thead>
                <tr className="bg-[#eaf0fb]">
                  <th className="p-2 border border-[#dfe7f1]">Kategori</th>
                  <th className="p-2 border border-[#dfe7f1] text-left">Model</th>
                  <th className="p-2 border border-[#dfe7f1]">Ukuran</th>
                  <th className="p-2 border border-[#dfe7f1]">Gramasi</th>
                  <th className="p-2 border border-[#dfe7f1]">SKU</th>
                  <th className="p-2 border border-[#dfe7f1] text-right">Ecer</th>
                  <th className="p-2 border border-[#dfe7f1] text-right">Lusin / Kodi</th>
                  <th className="p-2 border border-[#dfe7f1] text-right">&gt;120 pcs</th>
                  <th className="p-2 border border-[#dfe7f1] text-right">&gt;600 pcs</th>
                  <th className="p-2 border border-[#dfe7f1] text-right">&gt;1200 pcs</th>
                  <th className="p-2 border border-[#dfe7f1] text-left">Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((p) => {
                  const mult = channel === 'member' ? 1 - settings.memberRules[selectedMemberLevel].discountPct / 100 : 1;
                  const base = roundPrice(p.price * mult, settings.roundingStep);
                  const tiers = [
                    { id: 'ecer', val: base },
                    { id: 'pack', val: roundPrice(base * 0.92, settings.roundingStep) },
                    { id: 't120', val: roundPrice(base * 0.85, settings.roundingStep) },
                    { id: 't600', val: roundPrice(base * 0.78, settings.roundingStep) },
                    { id: 't1200', val: roundPrice(base * 0.72, settings.roundingStep) },
                  ];
                  return (
                    <tr key={p.id} className="hover:bg-blue-50/40">
                      <td className="p-1.5 border border-[#dfe7f1] text-center">{p.modelLabel}</td>
                      <td className="p-1.5 border border-[#dfe7f1] font-bold">{p.name}</td>
                      <td className="p-1.5 border border-[#dfe7f1] text-center font-mono text-[11px]">{p.size}</td>
                      <td className="p-1.5 border border-[#dfe7f1] text-center">{p.gsm}G</td>
                      <td className="p-1.5 border border-[#dfe7f1] text-center font-mono text-[10px]">{p.sku}</td>
                      {tiers.map((t) => {
                        const cellKey = channel === 'member' ? `mb_${selectedMemberLevel}_${t.id}` : t.id;
                        const cell = getCellPrice(p.sku, cellKey, t.val);
                        const isEd = editingCell?.key === p.sku && editingCell.tier === cellKey;
                        return (
                          <td
                            key={t.id}
                            onClick={() => !isEd && setEditingCell({ key: p.sku, tier: cellKey, val: String(cell.val) })}
                            title="Klik untuk override harga"
                            className={`p-1.5 border border-[#dfe7f1] text-right tabular-nums cursor-pointer ${
                              cell.isOver ? 'bg-[#fff8e1] font-extrabold' : ''
                            }`}
                          >
                            {isEd ? (
                              <input
                                autoFocus
                                value={editingCell.val}
                                onChange={(e) => setEditingCell({ ...editingCell, val: e.target.value })}
                                onBlur={commitOverride}
                                onKeyDown={(e) => e.key === 'Enter' && commitOverride()}
                                className="w-20 text-right border border-blue-400 rounded px-1 py-0.5 text-[11px]"
                              />
                            ) : (
                              formatRupiah(cell.val)
                            )}
                          </td>
                        );
                      })}
                      <td className="p-1.5 border border-[#dfe7f1] text-[10px] text-slate-500">Klik angka untuk override</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer: QR + Exact 10×2 20-Color Palette + Notes + Signature */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 border-t-[3px] border-[#dfe7f1]">
          <div className="md:col-span-3 flex flex-col items-center text-center gap-2">
            <div contentEditable suppressContentEditableWarning onBlur={(e) => { const v = e.currentTarget.textContent || 'Scan di sini'; setQrTitle(v); lsSetRaw('pl_qr_title', v); }} className="font-bold text-xs">
              {qrTitle}
            </div>
            <div className="p-1.5 border border-dashed border-[#dfe7f1] rounded-xl bg-white">
              <QrCodeSvg value={qrText} size={112} />
            </div>
            <input
              value={qrText}
              onChange={(e) => { setQrText(e.target.value); lsSetRaw('pl_qr_text', e.target.value); }}
              placeholder="Link QR..."
              className="no-print w-full text-[11px] border border-[#dfe7f1] rounded-lg px-2 py-1"
            />
          </div>

          <div className="md:col-span-9 space-y-3">
            {/* Exact 10×2 20-color palette grid */}
            <div className="border border-slate-800 rounded-lg overflow-hidden">
              <div className="bg-[#f5f6f9] border-b border-slate-800 text-center font-extrabold text-xs py-1">
                Pilihan warna
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-10">
                {PRICELIST_20_COLORS.map((c, idx) => (
                  <div
                    key={c.label}
                    style={{ background: c.bg, color: c.fg }}
                    className={`h-8 flex items-center justify-center text-[8.5px] font-black text-center leading-tight px-0.5 border-slate-800 ${
                      idx < 10 ? 'border-b' : ''
                    } border-r`}
                  >
                    {c.label}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start text-xs">
              <div className="sm:col-span-7">
                <div className="font-bold mb-1">Catatan:</div>
                <div contentEditable suppressContentEditableWarning className="border border-dashed border-[#dfe7f1] rounded-lg p-2.5 bg-[#fcfdff] whitespace-pre-wrap text-[11px] leading-relaxed">
{`• Harga dapat berubah sewaktu waktu tanpa pemberitahuan terlebih dahulu
• Kami menjual tanpa minimal order
• Menerima jasa kustom logo, ukuran atau gramasi
• Pre order 2–7 hari tergantung kondisi
• Hubungi marketing kami untuk info lebih lanjut`}
                </div>
              </div>
              <div className="sm:col-span-5 text-center">
                <div className="font-bold mb-1">Marketing,</div>
                {signImg ? (
                  <img src={signImg} alt="TTD" className="h-14 mx-auto object-contain my-1" />
                ) : (
                  <div className="h-14 flex items-center justify-center text-slate-300 text-[10px]">(TTD)</div>
                )}
                <div className="border-t border-[#dfe7f1] pt-1 font-bold">( _____________________ )</div>
                <div className="flex items-center justify-center gap-1.5 mt-2 no-print">
                  <label className="px-2 py-1 rounded border border-slate-300 text-[10px] cursor-pointer">
                    Upload TTD
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileToDataUrl(e.target.files?.[0], (u) => { setSignImg(u); lsSetRaw(signKey, u); })} />
                  </label>
                  <button onClick={() => { setSignImg(''); lsSetRaw(signKey, ''); }} className="px-2 py-1 rounded border border-rose-300 text-rose-600 text-[10px] cursor-pointer">
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
