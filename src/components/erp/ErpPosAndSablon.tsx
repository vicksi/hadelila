import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  FileText,
  Palette,
  Plus,
  Printer,
  Receipt,
  Search,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useHadeStore } from '../../store/useHadeStore';
import {
  calculateSablon,
  calculateTax,
  formatRupiah,
  generateDocNumber,
  getSablonStatusMeta,
  SABLON_STATUS_FLOW,
  terbilangID,
} from '../../lib/engines';
import { CartItem, PaymentMethod, SablonStatusCode, SalesOrder } from '../../types/hade';
import { HaDeLogo } from '../HaDeLogo';
import { QrCodeSvg } from '../QrCodeSvg';

/* =================== KASIR (POS) =================== */
export function ErpKasirView() {
  const { products, members, orders, settings, vouchers, addOrder, showToast } = useHadeStore();
  const [search, setSearch] = useState('');
  const [posCart, setPosCart] = useState<CartItem[]>([]);
  const [memberId, setMemberId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [voucherCode, setVoucherCode] = useState('');
  const [useTax, setUseTax] = useState(false);
  const [cashPaid, setCashPaid] = useState<number>(0);
  const [previewDoc, setPreviewDoc] = useState<{ type: 'invoice' | 'struk' | 'sj'; order: SalesOrder } | null>(null);

  const selectedMember = members.find((m) => m.id === memberId) || null;
  const activeVoucher = vouchers.find(
    (v) => v.code.toUpperCase() === voucherCode.trim().toUpperCase()
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.color.toLowerCase().includes(q)
    );
  }, [products, search]);

  const addPosItem = (productId: string) => {
    const p = products.find((x) => x.id === productId);
    if (!p) return;
    setPosCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === p.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          id: `pos-${p.id}-${Date.now()}`,
          productId: p.id,
          sku: p.sku,
          name: `${p.name} (${p.color})`,
          model: p.model,
          size: p.size,
          gsm: p.gsm,
          color: p.color,
          colorHex: p.colorHex,
          qty: 1,
          unitPrice: p.promoPrice ?? p.price,
          orderType: p.isCustom ? 'Custom Sablon' : 'Polos',
        },
      ];
    });
  };

  const subtotal = posCart.reduce((a, b) => a + b.unitPrice * b.qty, 0);
  const memberDiscPct = selectedMember?.discountPct || 0;
  const memberDiscAmt = Math.round((subtotal * memberDiscPct) / 100);
  const voucherAmt =
    activeVoucher && subtotal >= activeVoucher.minSpend
      ? activeVoucher.discountAmount || Math.round(((subtotal - memberDiscAmt) * (activeVoucher.discountPct || 0)) / 100)
      : 0;
  const afterDisc = Math.max(0, subtotal - memberDiscAmt - voucherAmt);
  const taxInfo = calculateTax(afterDisc, useTax ? settings.ppnRate : 0, settings.ppnInclusive);
  const grandTotal = taxInfo.total;
  const change = paymentMethod === 'Cash' ? Math.max(0, cashPaid - grandTotal) : 0;

  const handleCompleteSale = () => {
    if (posCart.length === 0) {
      showToast('Tambahkan minimal 1 item ke transaksi POS', 'error');
      return;
    }
    const seq = orders.length + 1;
    const ord: SalesOrder = {
      id: `ord-pos-${Date.now()}`,
      orderNo: generateDocNumber('HD', 568 + orders.length, true),
      invoiceNo: generateDocNumber(settings.invPrefix, seq),
      suratJalanNo: generateDocNumber(settings.sjPrefix, seq),
      date: new Date().toISOString(),
      customerName: selectedMember?.name || 'Pelanggan Umum (Cash)',
      customerPhone: selectedMember?.phone || '-',
      memberId: selectedMember?.id,
      deliveryType: 'Ambil di Toko',
      paymentMethod,
      paymentStatus: paymentMethod === 'Tempo' ? 'Tempo' : 'Lunas',
      items: posCart,
      subtotal,
      memberDiscountPct: memberDiscPct,
      memberDiscountAmount: memberDiscAmt,
      voucherCode: voucherAmt > 0 ? activeVoucher?.code : undefined,
      voucherDiscountAmount: voucherAmt,
      taxRate: useTax ? settings.ppnRate : 0,
      taxAmount: taxInfo.tax,
      grandTotal,
      estimatedReady: 'Langsung Diserahkan',
      source: 'POS',
    };
    addOrder(ord);
    setPosCart([]);
    setCashPaid(0);
    setPreviewDoc({ type: 'invoice', order: ord });
    showToast(`Transaksi ${ord.invoiceNo} selesai!`);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Product picker */}
        <div className="xl:col-span-7 hade-card rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-neutral-950">Kasir (POS) — Pilih Barang</h2>
            <div className="flex items-center gap-2 border border-emerald-200 rounded-xl px-3 py-1.5 bg-emerald-50/40 w-full sm:w-64">
              <Search className="w-4 h-4 text-hade-700" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari SKU, nama, warna..."
                className="flex-1 bg-transparent text-xs focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
            {filteredProducts.map((p) => (
              <button
                key={p.id}
                onClick={() => addPosItem(p.id)}
                className="rounded-2xl border border-emerald-100 hover:border-hade-500 bg-white p-3 text-left flex items-center justify-between gap-2 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-mono text-neutral-500 truncate">{p.sku}</div>
                  <div className="font-extrabold text-xs text-neutral-900 truncate">{p.name}</div>
                  <div className="text-[11px] text-neutral-600">{p.color} · {p.size} · Etalase: <strong>{p.stockEtalase}</strong></div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-extrabold text-red-600 tabular-nums">{formatRupiah(p.promoPrice ?? p.price)}</div>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-hade-700 mt-1">
                    <Plus className="w-3 h-3" /> Tambah
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Cart & Checkout */}
        <div className="xl:col-span-5 hade-card rounded-3xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-neutral-950 flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-hade-700" /> Keranjang Kasir
            </h2>
            <span className="text-xs font-bold text-neutral-500">{posCart.reduce((a, b) => a + b.qty, 0)} pcs</span>
          </div>

          <div className="max-h-52 overflow-y-auto divide-y divide-emerald-50 border border-emerald-100 rounded-2xl">
            {posCart.length === 0 ? (
              <div className="p-6 text-center text-xs text-neutral-400">Klik produk di sebelah kiri untuk mulai transaksi.</div>
            ) : (
              posCart.map((item) => (
                <div key={item.id} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-neutral-900 truncate">{item.name}</div>
                    <div className="text-neutral-500 tabular-nums">{formatRupiah(item.unitPrice)} /pcs</div>
                  </div>
                  <input
                    type="number"
                    min={1}
                    value={item.qty}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value) || 1);
                      setPosCart((prev) => prev.map((x) => (x.id === item.id ? { ...x, qty: val } : x)));
                    }}
                    className="w-14 border border-neutral-200 rounded-lg px-2 py-1 text-center font-bold tabular-nums"
                  />
                  <button
                    onClick={() => setPosCart((prev) => prev.filter((x) => x.id !== item.id))}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="font-bold text-neutral-700">Customer / Member</label>
              <select
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="w-full mt-1 border border-neutral-200 rounded-xl px-2.5 py-2 bg-white font-semibold"
              >
                <option value="">Umum (0%)</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.level} {m.discountPct}%)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold text-neutral-700">Metode Bayar</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full mt-1 border border-neutral-200 rounded-xl px-2.5 py-2 bg-white font-semibold"
              >
                <option value="Cash">Cash / Tunai</option>
                <option value="QRIS">QRIS</option>
                <option value="Transfer">Transfer Bank</option>
                <option value="Tempo">Tempo (Piutang)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <input
              value={voucherCode}
              onChange={(e) => setVoucherCode(e.target.value)}
              placeholder="Kode Voucher (mis: HADE20)"
              className="flex-1 border border-neutral-200 rounded-xl px-3 py-2 font-mono uppercase"
            />
            <label className="inline-flex items-center gap-1.5 font-bold text-neutral-700 cursor-pointer shrink-0">
              <input type="checkbox" checked={useTax} onChange={(e) => setUseTax(e.target.checked)} className="rounded text-hade-700" />
              PPN {settings.ppnRate}%
            </label>
          </div>

          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-1.5 text-xs">
            <div className="flex justify-between"><span>Subtotal</span><span className="font-bold tabular-nums">{formatRupiah(subtotal)}</span></div>
            {memberDiscAmt > 0 && (
              <div className="flex justify-between text-hade-700 font-bold"><span>Diskon Member ({memberDiscPct}%)</span><span className="tabular-nums">{formatRupiah(-memberDiscAmt)}</span></div>
            )}
            {voucherAmt > 0 && (
              <div className="flex justify-between text-hade-700 font-bold"><span>Voucher {activeVoucher?.code}</span><span className="tabular-nums">{formatRupiah(-voucherAmt)}</span></div>
            )}
            {useTax && (
              <div className="flex justify-between"><span>PPN ({settings.ppnRate}% {settings.ppnInclusive ? 'Incl.' : 'Excl.'})</span><span className="font-bold tabular-nums">{formatRupiah(taxInfo.tax)}</span></div>
            )}
            <div className="flex justify-between text-base font-extrabold text-hade-900 pt-1.5 border-t border-emerald-200">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatRupiah(grandTotal)}</span>
            </div>
            <div className="text-[10px] text-neutral-600 italic">{terbilangID(grandTotal)}</div>
          </div>

          {paymentMethod === 'Cash' && (
            <div className="flex items-center justify-between gap-3 text-xs">
              <label className="font-bold text-neutral-700">Uang Diterima</label>
              <input
                type="number"
                value={cashPaid || ''}
                onChange={(e) => setCashPaid(Number(e.target.value) || 0)}
                placeholder={String(grandTotal)}
                className="w-36 border border-neutral-200 rounded-xl px-3 py-1.5 text-right font-extrabold tabular-nums"
              />
              <span className="font-bold text-hade-800 tabular-nums">Kembali: {formatRupiah(change)}</span>
            </div>
          )}

          <button
            onClick={handleCompleteSale}
            className="hade-btn-primary w-full py-3 rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4.5 h-4.5" /> Proses & Cetak Dokumen
          </button>
        </div>
      </div>

      {/* Riwayat Transaksi */}
      <div className="hade-card rounded-3xl p-5 space-y-3 overflow-x-auto">
        <h3 className="font-extrabold text-sm text-neutral-950">Riwayat Transaksi & Cetak Ulang</h3>
        <table className="w-full text-xs border-collapse min-w-[680px]">
          <thead>
            <tr className="bg-emerald-50 text-hade-900">
              <th className="p-2.5 text-left rounded-l-xl">No. Invoice / Order</th>
              <th className="p-2.5 text-left">Sumber</th>
              <th className="p-2.5 text-left">Pelanggan</th>
              <th className="p-2.5 text-right">Total</th>
              <th className="p-2.5 text-center">Status</th>
              <th className="p-2.5 text-right rounded-r-xl">Cetak Dokumen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-emerald-50">
            {orders.map((ord) => (
              <tr key={ord.id}>
                <td className="p-2.5 font-mono font-bold text-neutral-900">{ord.invoiceNo}</td>
                <td className="p-2.5">{ord.source}</td>
                <td className="p-2.5 font-semibold">{ord.customerName}</td>
                <td className="p-2.5 text-right font-extrabold tabular-nums text-hade-900">{formatRupiah(ord.grandTotal)}</td>
                <td className="p-2.5 text-center">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ord.paymentStatus === 'Lunas' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {ord.paymentStatus}
                  </span>
                </td>
                <td className="p-2.5 text-right space-x-1.5">
                  <button
                    onClick={() => setPreviewDoc({ type: 'invoice', order: ord })}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-hade-800 font-bold cursor-pointer"
                  >
                    <FileText className="w-3 h-3 inline mr-1" /> Invoice
                  </button>
                  <button
                    onClick={() => setPreviewDoc({ type: 'struk', order: ord })}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-hade-800 font-bold cursor-pointer"
                  >
                    <Receipt className="w-3 h-3 inline mr-1" /> Struk
                  </button>
                  <button
                    onClick={() => setPreviewDoc({ type: 'sj', order: ord })}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-hade-800 font-bold cursor-pointer"
                  >
                    <Truck className="w-3 h-3 inline mr-1" /> SJ
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Document Print Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="hade-header-gradient text-white px-5 py-3 flex items-center justify-between no-print">
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <Printer className="w-4 h-4" />
                {previewDoc.type === 'invoice' ? 'Invoice Penjualan (A4)' : previewDoc.type === 'struk' ? 'Struk Kasir (58mm)' : 'Surat Jalan Pengiriman'}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1 rounded-full bg-white text-hade-900 text-xs font-extrabold cursor-pointer"
                >
                  Cetak Sekarang
                </button>
                <button onClick={() => setPreviewDoc(null)} className="p-1 hover:bg-white/15 rounded-full cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className={`p-6 overflow-y-auto ${previewDoc.type === 'struk' ? 'max-w-[300px] mx-auto font-mono text-xs print-thermal' : 'print-a4 text-xs sm:text-sm'}`}>
              <div className="flex items-start justify-between border-b-2 border-hade-700 pb-3 mb-4 gap-3">
                <div>
                  <HaDeLogo size="sm" />
                  <div className="text-[11px] text-neutral-600 mt-1">{settings.companyName}</div>
                  <div className="text-[10px] text-neutral-500">{settings.address}</div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-hade-900 uppercase">
                    {previewDoc.type === 'invoice' ? 'INVOICE' : previewDoc.type === 'struk' ? 'STRUK' : 'SURAT JALAN'}
                  </div>
                  <div className="font-mono font-bold text-xs">
                    {previewDoc.type === 'sj' ? previewDoc.order.suratJalanNo : previewDoc.order.invoiceNo}
                  </div>
                  <div className="text-[10px] text-neutral-500">{new Date(previewDoc.order.date).toLocaleString('id-ID')}</div>
                </div>
              </div>
              <div className="mb-3 text-xs">
                <div>Kepada: <strong>{previewDoc.order.customerName}</strong></div>
                <div>Telp/WA: {previewDoc.order.customerPhone}</div>
              </div>
              <table className="w-full border-collapse text-xs mb-4">
                <thead>
                  <tr className="border-y border-neutral-300 text-left">
                    <th className="py-1.5">Item</th>
                    <th className="py-1.5 text-center">Qty</th>
                    {previewDoc.type !== 'sj' && <th className="py-1.5 text-right">Harga</th>}
                    {previewDoc.type !== 'sj' && <th className="py-1.5 text-right">Subtotal</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {previewDoc.order.items.map((it) => (
                    <tr key={it.id}>
                      <td className="py-1.5">{it.name} ({it.size})</td>
                      <td className="py-1.5 text-center tabular-nums">{it.qty}</td>
                      {previewDoc.type !== 'sj' && <td className="py-1.5 text-right tabular-nums">{formatRupiah(it.unitPrice)}</td>}
                      {previewDoc.type !== 'sj' && <td className="py-1.5 text-right tabular-nums font-bold">{formatRupiah(it.unitPrice * it.qty)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
              {previewDoc.type !== 'sj' && (
                <div className="border-t border-neutral-300 pt-2 space-y-1 text-right text-xs">
                  <div>Subtotal: <strong>{formatRupiah(previewDoc.order.subtotal)}</strong></div>
                  {previewDoc.order.memberDiscountAmount > 0 && (
                    <div>Diskon Member: <strong>{formatRupiah(-previewDoc.order.memberDiscountAmount)}</strong></div>
                  )}
                  <div className="text-base font-extrabold text-hade-900">
                    TOTAL: {formatRupiah(previewDoc.order.grandTotal)}
                  </div>
                  <div className="text-[10px] italic text-neutral-500">{terbilangID(previewDoc.order.grandTotal)}</div>
                </div>
              )}
              <div className="mt-5 flex items-center justify-between pt-3 border-t border-dashed border-neutral-300">
                <QrCodeSvg value={previewDoc.order.orderNo} size={68} showCenterLogo={false} />
                <div className="text-center text-[10px] text-neutral-600">
                  <div>Hormat Kami,</div>
                  <div className="mt-8 font-bold border-t border-neutral-400 px-4 pt-1">{settings.brandName}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =================== SABLON & PRODUKSI =================== */
export function ErpSablonView() {
  const { products, sablonOrders, settings, addSablonOrder, updateSablonStatus } = useHadeStore();
  const [selectedProdId, setSelectedProdId] = useState(products[2]?.id || products[0]?.id || '');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [qty, setQty] = useState(100);
  const [sides, setSides] = useState(1);
  const [inkColors, setInkColors] = useState(1);
  const [note, setNote] = useState('');

  const prod = products.find((p) => p.id === selectedProdId) || products[0];
  const calc = calculateSablon(qty, sides, inkColors, prod.sku, settings.sablonTiers);
  const grandTotal = prod.price * qty + calc.subtotal;

  const handleCreateSpk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return;
    addSablonOrder({
      id: `sab-${Date.now()}`,
      orderNo: generateDocNumber(`${settings.sablonPrefix}/SBL`, sablonOrders.length + 1),
      date: new Date().toISOString().slice(0, 10),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || '-',
      baseSku: prod.sku,
      sablonSku: calc.sablonSku,
      model: prod.modelLabel,
      ukuran: prod.size,
      warna: prod.color,
      gramasi: `${prod.gsm} GSM`,
      qty,
      sides,
      inkColors,
      inkPalette: Array.from({ length: inkColors }).map((_, i) => (i === 0 ? '#ffffff' : '#13a10e')),
      baseServicePrice: calc.basePrice,
      serviceSubtotal: calc.subtotal,
      bagUnitPrice: prod.price,
      grandTotal,
      status: 'ML',
      deadline: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      note: note.trim() || undefined,
    });
    setCustomerName('');
    setCustomerPhone('');
    setNote('');
  };

  return (
    <div className="space-y-5">
      {/* Kalkulator & Form SPK Sablon */}
      <form onSubmit={handleCreateSpk} className="hade-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-neutral-950 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-hade-700" /> Kalkulator & SPK Pesanan Sablon
          </h2>
          <span className="font-mono text-xs font-extrabold bg-emerald-100 text-hade-900 px-3 py-1 rounded-xl">
            SKU Jasa: {calc.sablonSku}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
          <div className="md:col-span-4">
            <label className="font-bold text-neutral-700">Produk Dasar (dari Stok)</label>
            <select
              value={selectedProdId}
              onChange={(e) => setSelectedProdId(e.target.value)}
              className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2 bg-white font-semibold"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.color} ({p.size}, {p.gsm} GSM)
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="font-bold text-neutral-700">Nama Pemesan *</label>
            <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="PT / Brand / Event" className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2" />
          </div>
          <div className="md:col-span-2">
            <label className="font-bold text-neutral-700">No. WA</label>
            <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="0812..." className="w-full mt-1 border border-neutral-200 rounded-xl px-3 py-2" />
          </div>
          <div className="md:col-span-1">
            <label className="font-bold text-neutral-700">Qty</label>
            <input type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="w-full mt-1 border border-neutral-200 rounded-xl px-2 py-2 font-bold tabular-nums" />
          </div>
          <div className="md:col-span-1">
            <label className="font-bold text-neutral-700">Sisi</label>
            <select value={sides} onChange={(e) => setSides(Number(e.target.value))} className="w-full mt-1 border border-neutral-200 rounded-xl px-2 py-2 bg-white font-bold">
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="md:col-span-1">
            <label className="font-bold text-neutral-700">Warna</label>
            <select value={inkColors} onChange={(e) => setInkColors(Number(e.target.value))} className="w-full mt-1 border border-neutral-200 rounded-xl px-2 py-2 bg-white font-bold">
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        </div>

        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="space-y-0.5">
            <div>Tier Otomatis: <strong>{calc.tierLabel}</strong> · Harga Dasar: <strong>{formatRupiah(calc.basePrice)}</strong></div>
            <div>Rumus: <strong>{qty} × {formatRupiah(calc.basePrice)} × {sides} sisi × {inkColors} warna</strong> = Jasa <strong>{formatRupiah(calc.subtotal)}</strong></div>
            <div>Total Tas + Sablon: <strong className="text-base text-hade-900 tabular-nums">{formatRupiah(grandTotal)}</strong></div>
          </div>
          <button type="submit" className="hade-btn-primary px-5 py-2.5 rounded-full font-extrabold inline-flex items-center gap-1.5 cursor-pointer">
            <Palette className="w-4 h-4" /> Buat SPK Sablon
          </button>
        </div>
      </form>

      {/* Kartu Produksi Sablon */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-neutral-950">Antrian & Kartu Produksi Sablon ({sablonOrders.length})</h3>
          <button onClick={() => window.print()} className="px-3.5 py-1.5 rounded-xl bg-white border border-hade-600 text-hade-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer no-print">
            <Printer className="w-3.5 h-3.5" /> Cetak Kartu
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sablonOrders.map((so) => {
            const st = getSablonStatusMeta(so.status);
            return (
              <div key={so.id} className="hade-card rounded-2xl p-4 space-y-2.5 border-l-4 border-l-hade-700">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs font-extrabold text-hade-800">{so.orderNo}</div>
                    <div className="text-sm font-extrabold text-neutral-950">{so.customerName}</div>
                  </div>
                  <select
                    value={so.status}
                    onChange={(e) => updateSablonStatus(so.id, e.target.value as SablonStatusCode)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold border-0 cursor-pointer ${st.color}`}
                  >
                    {SABLON_STATUS_FLOW.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} — {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-neutral-700 bg-emerald-50/40 rounded-xl p-2.5">
                  <div>Model: <strong>{so.model}</strong></div>
                  <div>Ukuran: <strong>{so.ukuran}</strong></div>
                  <div>Warna: <strong>{so.warna} ({so.gramasi})</strong></div>
                  <div>Qty: <strong>{so.qty} pcs</strong></div>
                  <div className="col-span-2 font-mono text-[11px] text-hade-800">SKU Jasa: {so.sablonSku} ({so.sides}S × {so.inkColors}W)</div>
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-neutral-500">Deadline: <strong className="text-neutral-800">{so.deadline}</strong></span>
                  <span className="font-extrabold text-hade-900 tabular-nums">{formatRupiah(so.grandTotal)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
