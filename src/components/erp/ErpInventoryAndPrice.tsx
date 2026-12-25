import React, { useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ClipboardEdit,
  Info,
  PackagePlus,
  ShoppingCart,
  Target,
  Trophy,
} from 'lucide-react';
import {
  CODE_PRICE_ROWS,
  FACTORY_COMPARISON_ROWS,
  ONLY_JS_PRODUCTS,
  ONLY_WC_PRODUCTS,
  SPECIAL_PRICE_ROWS,
} from '../../data/seed';
import { useHadeStore } from '../../store/useHadeStore';
import { formatRupiah, roundPrice } from '../../lib/engines';

/* =================== STOK GUDANG / ETALASE / OPNAME =================== */
export function ErpInventoryView({ mode }: { mode: 'stok_gudang' | 'stok_etalase' | 'opname' }) {
  const { products, movements, adjustStock } = useHadeStore();
  const [selectedId, setSelectedId] = useState(products[0]?.id || '');
  const [qty, setQty] = useState(100);
  const [note, setNote] = useState('');

  const handleAction = () => {
    if (!selectedId || qty === 0) return;
    if (mode === 'stok_gudang') {
      adjustStock(selectedId, qty, 0, 'MASUK_GUDANG', note || 'Barang masuk gudang');
    } else if (mode === 'stok_etalase') {
      adjustStock(selectedId, -qty, qty, 'PINDAH_ETALASE', note || 'Mutasi Gudang → Etalase');
    } else {
      const target = products.find((p) => p.id === selectedId);
      if (target) {
        const diff = qty - target.stockGudang;
        adjustStock(selectedId, diff, 0, 'OPNAME', note || `Koreksi Opname fisik ke ${qty}`);
      }
    }
    setNote('');
  };

  return (
    <div className="space-y-5">
      <div className="hade-card rounded-3xl p-5 space-y-4">
        <h2 className="text-lg font-extrabold text-neutral-950 flex items-center gap-2">
          {mode === 'stok_gudang' ? (
            <><PackagePlus className="w-5 h-5 text-hade-700" /> Penerimaan Barang Masuk (Stok Gudang)</>
          ) : mode === 'stok_etalase' ? (
            <><ArrowLeftRight className="w-5 h-5 text-hade-700" /> Pindah Stok Gudang ↔ Etalase Toko</>
          ) : (
            <><ClipboardEdit className="w-5 h-5 text-hade-700" /> Stock Opname & Koreksi Fisik</>
          )}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs items-end">
          <div className="md:col-span-5">
            <label className="font-bold text-neutral-700">Pilih Produk / SKU</label>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2 bg-white font-semibold"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name} ({p.color}) [G:{p.stockGudang} | E:{p.stockEtalase}]
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="font-bold text-neutral-700">
              {mode === 'opname' ? 'Qty Fisik Aktual' : 'Jumlah (pcs)'}
            </label>
            <input
              type="number"
              value={qty}
              onChange={(e) => setQty(Number(e.target.value) || 0)}
              className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2 font-bold tabular-nums"
            />
          </div>
          <div className="md:col-span-3">
            <label className="font-bold text-neutral-700">Catatan</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={mode === 'stok_gudang' ? 'No. PO / Surat Jalan' : 'Keterangan mutasi'}
              className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2"
            />
          </div>
          <div className="md:col-span-2">
            <button onClick={handleAction} className="hade-btn-primary w-full py-2.5 rounded-xl font-extrabold cursor-pointer">
              Simpan
            </button>
          </div>
        </div>
      </div>

      <div className="hade-card rounded-3xl p-5 overflow-x-auto">
        <h3 className="font-extrabold text-sm text-neutral-950 mb-3">Daftar Stok Gudang & Etalase</h3>
        <table className="w-full text-xs border-collapse min-w-[680px]">
          <thead>
            <tr className="bg-emerald-50 text-hade-900">
              <th className="p-2.5 text-left rounded-l-xl">SKU</th>
              <th className="p-2.5 text-left">Produk</th>
              <th className="p-2.5 text-left">Warna / GSM</th>
              <th className="p-2.5 text-right">Stok Gudang</th>
              <th className="p-2.5 text-right">Stok Etalase</th>
              <th className="p-2.5 text-right rounded-r-xl">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-50">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="p-2.5 font-mono font-bold text-neutral-700">{p.sku}</td>
                <td className="p-2.5 font-bold text-neutral-900">{p.name} ({p.size})</td>
                <td className="p-2.5">{p.color} · {p.gsm} GSM</td>
                <td className="p-2.5 text-right font-bold tabular-nums">{p.stockGudang.toLocaleString('id-ID')}</td>
                <td className="p-2.5 text-right font-bold tabular-nums text-hade-800">{p.stockEtalase.toLocaleString('id-ID')}</td>
                <td className="p-2.5 text-right font-extrabold tabular-nums">{(p.stockGudang + p.stockEtalase).toLocaleString('id-ID')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="hade-card rounded-3xl p-5 overflow-x-auto">
        <h3 className="font-extrabold text-sm text-neutral-950 mb-3">Riwayat Mutasi Terbaru</h3>
        <div className="space-y-2 text-xs">
          {movements.slice(0, 8).map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-emerald-50 last:border-none">
              <div>
                <span className="font-mono text-[10px] bg-emerald-100 text-hade-900 font-bold px-2 py-0.5 rounded mr-2">{m.type}</span>
                <strong>{m.productName}</strong> · <span className="text-neutral-500">{m.note}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className={`font-extrabold tabular-nums ${m.qtyDelta >= 0 ? 'text-hade-700' : 'text-red-600'}`}>
                  {m.qtyDelta >= 0 ? `+${m.qtyDelta}` : m.qtyDelta} pcs
                </span>
                <span className="text-neutral-400 text-[11px]">{m.date}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =================== PRICELIST LENGKAP =================== */
export function ErpPricelistView() {
  const { products, settings } = useHadeStore();
  const [tab, setTab] = useState<'istimewa' | 'kode' | 'channel' | 'sablon'>('istimewa');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['istimewa', 'Harga Istimewa (23 Okt 2026)'],
            ['kode', 'Tabel KODE / HARGA'],
            ['channel', 'Offline · Online · Member'],
            ['sablon', 'Tier Jasa Sablon'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-full text-xs font-extrabold cursor-pointer transition ${
              tab === id ? 'bg-hade-700 text-white shadow' : 'bg-white border border-emerald-200 text-neutral-700 hover:border-hade-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'istimewa' && (
        <div className="hade-card rounded-3xl overflow-hidden">
          <div className="bg-emerald-100 px-5 py-3 text-center font-extrabold text-sm text-neutral-900 border-b border-emerald-200">
            Harga Istimewa || 23 Oktober 2026
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-emerald-50 text-neutral-800 border-b border-emerald-200">
                  <th className="p-2.5 text-center w-12">No</th>
                  <th className="p-2.5 text-left">Jenis Barang</th>
                  <th className="p-2.5 text-center">Ukuran</th>
                  <th className="p-2.5 text-right">Harga</th>
                  <th className="p-2.5 text-center">Satuan</th>
                  <th className="p-2.5 text-center">Qty Per Koli</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {SPECIAL_PRICE_ROWS.map((r) => (
                  <tr key={r.no} className="hover:bg-emerald-50/40">
                    <td className="p-2 text-center font-bold">{r.no}</td>
                    <td className="p-2 font-bold text-neutral-900">{r.jenisBarang}</td>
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
      )}

      {tab === 'kode' && (
        <div className="hade-card rounded-3xl p-5 overflow-x-auto">
          <table className="w-full text-xs border-collapse max-w-2xl mx-auto">
            <thead>
              <tr className="bg-neutral-100 text-neutral-900 border-b border-neutral-300">
                <th className="p-2.5 text-left">KODE</th>
                <th className="p-2.5 text-right">Harga / pcs</th>
                <th className="p-2.5 text-right">Harga Pack</th>
                <th className="p-2.5 text-center">Satuan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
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
                    <td className="p-2 text-right font-extrabold tabular-nums">{formatRupiah(r.hargaPack)}</td>
                    <td className="p-2 text-center font-mono">/{r.satuan}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'channel' && (
        <div className="hade-card rounded-3xl p-5 overflow-x-auto">
          <div className="text-xs text-neutral-600 mb-3">
            Online markup otomatis: <strong>+{settings.onlineMarkupPct}%</strong> · Pembulatan: <strong>Rp {settings.roundingStep}</strong> · PPN aktif (Pengaturan): <strong>{settings.ppnRate}%</strong>
          </div>
          <table className="w-full text-xs border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-emerald-50 text-hade-900">
                <th className="p-2.5 text-left rounded-l-xl">Produk</th>
                <th className="p-2.5 text-right">Offline</th>
                <th className="p-2.5 text-right">Online (+{settings.onlineMarkupPct}%)</th>
                <th className="p-2.5 text-right">Silver (-{settings.memberRules.Silver.discountPct}%)</th>
                <th className="p-2.5 text-right">Gold (-{settings.memberRules.Gold.discountPct}%)</th>
                <th className="p-2.5 text-right rounded-r-xl">Diamond (-{settings.memberRules.Diamond.discountPct}%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-50">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="p-2.5 font-bold">{p.name} ({p.color}, {p.size})</td>
                  <td className="p-2.5 text-right font-bold tabular-nums">{formatRupiah(p.price)}</td>
                  <td className="p-2.5 text-right font-bold tabular-nums text-sky-700">
                    {formatRupiah(roundPrice(p.price * (1 + settings.onlineMarkupPct / 100), settings.roundingStep))}
                  </td>
                  <td className="p-2.5 text-right tabular-nums text-hade-800">
                    {formatRupiah(roundPrice(p.price * (1 - settings.memberRules.Silver.discountPct / 100), settings.roundingStep))}
                  </td>
                  <td className="p-2.5 text-right tabular-nums text-hade-800">
                    {formatRupiah(roundPrice(p.price * (1 - settings.memberRules.Gold.discountPct / 100), settings.roundingStep))}
                  </td>
                  <td className="p-2.5 text-right tabular-nums font-bold text-hade-900">
                    {formatRupiah(roundPrice(p.price * (1 - settings.memberRules.Diamond.discountPct / 100), settings.roundingStep))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'sablon' && (
        <div className="hade-card rounded-3xl p-5 space-y-3">
          <div className="text-sm font-extrabold text-neutral-950">Tier Harga Dasar Jasa Sablon (per sisi, per warna)</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: '1–49 pcs', note: '×2.5 tier akhir', val: Math.round(settings.sablonTiers.t100000 * 2.5) },
              { label: '50–99 pcs', note: 'Tier 50', val: settings.sablonTiers.t50 },
              { label: '100–999 pcs', note: 'Tier 100', val: settings.sablonTiers.t100 },
              { label: '1.000–9.999', note: 'Tier 1.000', val: settings.sablonTiers.t1000 },
              { label: '10.000–99.999', note: 'Tier 10.000', val: settings.sablonTiers.t10000 },
              { label: '≥100.000 pcs', note: 'Tier 100.000', val: settings.sablonTiers.t100000 },
            ].map((t) => (
              <div key={t.label} className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-center">
                <div className="text-xs font-extrabold text-neutral-800">{t.label}</div>
                <div className="text-lg font-extrabold text-hade-900 tabular-nums mt-1">{formatRupiah(t.val)}</div>
                <div className="text-[10px] text-neutral-500">{t.note}</div>
              </div>
            ))}
          </div>
          <div className="text-xs text-neutral-600 bg-amber-50 border border-amber-200 rounded-xl p-3">
            <strong>Rumus Resmi:</strong> SKU Jasa = <code>S{'{S}'}W{'{W}'}-{'{BASE_SKU}'}</code> · Subtotal Jasa = <code>Qty × harga_dasar × S × W</code>
          </div>
        </div>
      )}
    </div>
  );
}

/* =================== PERBANDINGAN PRICELIST PABRIK JS vs WC (100% MATCH) =================== */
export function ErpComparisonJsWcView() {
  return (
    <div className="space-y-5">
      {/* Header matching uploaded infographic */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-extrabold tracking-widest text-slate-500 uppercase">HADE INDONESIA</div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex flex-wrap items-center gap-2 mt-1">
            <span>Perbandingan Pricelist Pabrik</span>
            <span className="px-3 py-0.5 rounded-lg bg-red-700 text-white text-lg">JS</span>
            <span className="text-base font-bold text-slate-500">vs</span>
            <span className="px-3 py-0.5 rounded-lg bg-blue-700 text-white text-lg">WC</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">Analisis Harga Termurah & Selisih Harga</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Main comparison table */}
        <div className="xl:col-span-8 bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="bg-red-700 text-white px-5 py-3 font-extrabold text-sm">
            Pricelist Termurah (Gabungan JS & WC)
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[660px]">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="p-2.5 text-center w-10">No</th>
                  <th className="p-2.5 text-left">Produk</th>
                  <th className="p-2.5 text-center">GSM</th>
                  <th className="p-2.5 text-center">Ukuran (cm)</th>
                  <th className="p-2.5 text-right">Harga JS</th>
                  <th className="p-2.5 text-right">Harga WC</th>
                  <th className="p-2.5 text-center">Harga Termurah</th>
                  <th className="p-2.5 text-left">Selisih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {FACTORY_COMPARISON_ROWS.map((r) => (
                  <tr key={r.no}>
                    <td className="p-2 text-center font-bold">{r.no}</td>
                    <td className="p-2 font-bold text-slate-900">{r.produk}</td>
                    <td className="p-2 text-center">{r.gsm}</td>
                    <td className="p-2 text-center font-mono">{r.ukuran}</td>
                    <td className="p-2 text-right font-bold tabular-nums bg-red-50/70">{formatRupiah(r.hargaJS, false)}</td>
                    <td className="p-2 text-right font-bold tabular-nums bg-blue-50/70">{formatRupiah(r.hargaWC, false)}</td>
                    <td className={`p-2 text-center font-extrabold tabular-nums ${r.cheaper === 'JS' ? 'bg-emerald-100 text-emerald-900' : 'bg-sky-100 text-sky-900'}`}>
                      {formatRupiah(r.cheaper === 'JS' ? r.hargaJS : r.hargaWC, false)} ({r.cheaper})
                    </td>
                    <td className="p-2 text-[11px] text-emerald-800 font-bold">
                      Lebih murah {formatRupiah(r.diff, false)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right insights column */}
        <div className="xl:col-span-4 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="bg-slate-900 text-white px-4 py-2.5 font-extrabold text-sm flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-300" /> Kesimpulan Utama
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="rounded-2xl bg-red-50 border border-red-200 p-3 flex items-start gap-3">
                <span className="px-2.5 py-1 rounded-lg bg-red-700 text-white font-extrabold shrink-0">JS</span>
                <ul className="space-y-1 text-slate-800 font-semibold">
                  <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Oval 65 GSM (semua ukuran)</li>
                  <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> HLS 65 GSM (semua ukuran)</li>
                </ul>
              </div>
              <div className="rounded-2xl bg-blue-50 border border-blue-200 p-3 flex items-start gap-3">
                <span className="px-2.5 py-1 rounded-lg bg-blue-700 text-white font-extrabold shrink-0">WC</span>
                <ul className="space-y-1 text-slate-800 font-semibold">
                  <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> HLS 75 GSM (semua ukuran)</li>
                  <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> HBPA 75 GSM (ukuran yang cocok)</li>
                  <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Handle Box Jahit 65 GSM</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-amber-300 overflow-hidden shadow-sm">
            <div className="bg-amber-400 text-slate-950 px-4 py-2.5 font-extrabold text-sm flex items-center gap-2">
              <Target className="w-4 h-4" /> Rekomendasi Pembelian
            </div>
            <div className="p-4 flex items-start gap-3 text-xs">
              <ShoppingCart className="w-7 h-7 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <div className="font-extrabold text-slate-900">Jangan mengunci pembelian ke satu pabrik.</div>
                <div className="text-slate-700">✓ Gunakan <strong>JS</strong> untuk Oval 65 dan HLS 65.</div>
                <div className="text-slate-700">✓ Gunakan <strong>WC</strong> untuk HLS 75, HBPA 75, dan Handle Box Jahit.</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 3 cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="bg-red-700 text-white px-4 py-2.5 font-extrabold text-sm">Produk Hanya di JS</div>
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-900 text-white"><th className="p-2 text-left">Produk</th><th className="p-2 text-center">Ukuran</th><th className="p-2 text-right">Harga</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ONLY_JS_PRODUCTS.map((item, i) => (
                <tr key={i}>
                  <td className="p-2 font-bold">{item.produk}</td>
                  <td className="p-2 text-center font-mono">{item.ukuran}</td>
                  <td className="p-2 text-right font-extrabold text-red-700 tabular-nums">{item.harga}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="bg-blue-700 text-white px-4 py-2.5 font-extrabold text-sm">Produk Hanya di WC</div>
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-900 text-white"><th className="p-2 text-left">Produk</th><th className="p-2 text-center">Ukuran</th><th className="p-2 text-right">Harga</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ONLY_WC_PRODUCTS.map((item, i) => (
                <tr key={i}>
                  <td className="p-2 font-bold">{item.produk}</td>
                  <td className="p-2 text-center font-mono">{item.ukuran}</td>
                  <td className="p-2 text-right font-extrabold text-blue-700 tabular-nums">{item.harga}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="bg-slate-200 text-slate-900 px-4 py-2.5 font-extrabold text-sm flex items-center gap-2">
            <Info className="w-4 h-4" /> Catatan
          </div>
          <ul className="p-4 space-y-1.5 text-xs text-slate-700 list-disc pl-6">
            <li><strong>JS</strong> = Pricelist berwarna (1 September 2026).</li>
            <li><strong>WC</strong> = Pricelist tidak berwarna (12 Desember 2026).</li>
            <li>Selisih = perbedaan harga JS dan WC untuk ukuran yang sama.</li>
            <li>Harga dalam Rupiah dengan satuan sesuai pricelist (kodi / lusin / pcs).</li>
            <li>Belum termasuk ongkir, pajak, atau biaya lainnya.</li>
            <li>Beberapa ukuran memiliki sedikit perbedaan dimensi (misal 23,5 vs 23,0 cm), harap konfirmasi ke pabrik.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
