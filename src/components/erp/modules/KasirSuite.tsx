import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Expand,
  FilePlus2,
  Minimize2,
  Paintbrush,
  Pen,
  Plus,
  Printer,
  RotateCcw,
  RotateCw,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Ticket,
  Trash2,
  Truck,
  User,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import { useHadeStore } from '../../../store/useHadeStore';
import {
  calculateSablon,
  calculateTax,
  convertUomToPcs,
  formatRupiah,
  generateDocNumber,
  terbilangID,
} from '../../../lib/engines';
import { KasirPrintPayload, lsGet, lsSet, PRICELIST_20_COLORS } from '../../../lib/erpStorage';
import { QrCodeSvg } from '../../QrCodeSvg';
import { Member, MemberLevel, PaymentMethod } from '../../../types/hade';

interface DraftItem {
  id: string;
  label: string;
  savedAt: string;
  customerName: string;
  items: KasirLineItem[];
}

interface KasirLineItem {
  id: string;
  productId: string;
  sku: string;
  name: string;
  model: string;
  size: string;
  color: string;
  gsm: number;
  qty: number;
  uom: 'pcs' | 'lusin' | 'kodi';
  unitPrice: number;
  discountPct: number;
  orderType: 'Polos' | 'Custom Sablon';
  sablonSku?: string;
  sablonSides?: number;
  sablonColors?: number;
  sablonUnitFee?: number;
  note?: string;
}

interface SablonBatchItem {
  id: string;
  baseSku: string;
  svcSku: string;
  nama: string;
  model: string;
  ukuran: string;
  gsm: string;
  warnaTas: string;
  sides: number;
  inkColors: string[];
  qty: number;
  unitPrice: number;
  ket: string;
}

const DEFAULT_PAYLOAD_FALLBACK = (settings: ReturnType<typeof useHadeStore>['settings']): KasirPrintPayload => ({
  orderNo: 'HD-261225-000568',
  invoiceNo: 'INV-KHI/20261225/001',
  suratJalanNo: 'SJ-KHI/20261225/001',
  date: new Date().toISOString().slice(0, 10),
  time: new Date().toTimeString().slice(0, 5),
  cashier: 'Admin Kasir HaDe',
  customerType: 'UMUM',
  customerName: 'Pelanggan Umum',
  customerPhone: '0812-0000-0000',
  customerAddress: settings.address,
  memberDiscountPct: 0,
  voucherDiscountAmount: 0,
  deliveryType: 'Ambil di Toko',
  shippingCost: 0,
  paymentMethod: 'Cash',
  paidAmount: 0,
  changeAmount: 0,
  items: [],
  subtotal: 0,
  memberDiscountAmount: 0,
  ppnRate: settings.ppnRate,
  ppnAmount: 0,
  grandTotal: 0,
});

function useLastPayload(): KasirPrintPayload {
  const { settings, orders } = useHadeStore();
  return useMemo(() => {
    const saved = lsGet<KasirPrintPayload | null>('kasir_print_payload', null);
    if (saved && Array.isArray(saved.items) && saved.items.length > 0) return saved;
    const lastOrder = orders[0];
    if (lastOrder) {
      return {
        orderNo: lastOrder.orderNo,
        invoiceNo: lastOrder.invoiceNo,
        suratJalanNo: lastOrder.suratJalanNo,
        date: lastOrder.date.slice(0, 10),
        time: lastOrder.date.slice(11, 16) || '09:30',
        cashier: 'Admin Kasir HaDe',
        customerType: lastOrder.memberId ? 'MEMBER' : 'UMUM',
        customerName: lastOrder.customerName,
        customerPhone: lastOrder.customerPhone,
        customerAddress: lastOrder.shippingAddress || settings.address,
        memberDiscountPct: lastOrder.memberDiscountPct,
        voucherCode: lastOrder.voucherCode,
        voucherDiscountAmount: lastOrder.voucherDiscountAmount,
        deliveryType: lastOrder.deliveryType,
        shippingCost: 0,
        paymentMethod: lastOrder.paymentMethod,
        paidAmount: lastOrder.grandTotal,
        changeAmount: 0,
        items: lastOrder.items.map((i) => ({
          sku: i.sku,
          name: i.name,
          model: i.model,
          size: i.size,
          color: i.color,
          gsm: i.gsm,
          qty: i.qty,
          uom: 'pcs',
          unitPrice: i.unitPrice,
          discountPct: i.itemDiscountPct || 0,
          orderType: i.orderType,
          sablonSku: i.sablonSku,
          sablonSides: i.sablonSides,
          sablonColors: i.sablonColors,
          sablonUnitFee: i.sablonUnitFee,
          note: i.note,
        })),
        subtotal: lastOrder.subtotal,
        memberDiscountAmount: lastOrder.memberDiscountAmount,
        ppnRate: lastOrder.taxRate,
        ppnAmount: lastOrder.taxAmount,
        grandTotal: lastOrder.grandTotal,
        note: lastOrder.note,
      };
    }
    return DEFAULT_PAYLOAD_FALLBACK(settings);
  }, [orders, settings]);
}

/* ========================= 1. KASIR (POS) — 1:1 REWRITE OF kasir_a60ebf5c.html ========================= */
export function KasirPosView({ onOpenDoc }: { onOpenDoc: (docId: string) => void }) {
  const { products, members, addMember, addOrder, vouchers, settings, orders, showToast } = useHadeStore();

  // Cart & Quick Input Row state (mirrors Item Belanja Input Cepat)
  const [lines, setLines] = useState<KasirLineItem[]>([]);
  const [skuSearch, setSkuSearch] = useState('');
  const [inNama, setInNama] = useState('');
  const [inSku, setInSku] = useState('');
  const [inHarga, setInHarga] = useState<number>(0);
  const [inQty, setInQty] = useState<number>(1);
  const [inSatuan, setInSatuan] = useState<'pcs' | 'lusin' | 'kodi'>('pcs');
  const [inDiskon, setInDiskon] = useState<number>(0);
  const [inProductId, setInProductId] = useState<string>('');
  const [hargaSource, setHargaSource] = useState<'Manual' | 'Pricelist'>('Manual');
  const [editingLineId, setEditingLineId] = useState<string | null>(null);

  // Customer / Member / Dropship
  const [tipePelanggan, setTipePelanggan] = useState<'offline' | 'member'>('offline');
  const [mbSearchId, setMbSearchId] = useState('');
  const [activeMember, setActiveMember] = useState<Member | null>(null);
  const [custOffline, setCustOffline] = useState({ nama: 'Pelanggan Umum', wa: '', alamat: '', pkp: false, namaPkp: '', npwp: '', alamatPkp: '' });
  const [dropship, setDropship] = useState<{ active: boolean; nama: string; wa: string; alamat: string }>({ active: false, nama: '', wa: '', alamat: '' });

  // Payment / Shipping / Discount / Voucher
  const [payMethod, setPayMethod] = useState<'cash' | 'tempo' | 'transfer'>('cash');
  const [tempoDP, setTempoDP] = useState(0);
  const [tempoHari, setTempoHari] = useState(7);
  const [pengiriman, setPengiriman] = useState<'Ambil di tempat' | 'Kurir internal' | 'Kurir ekspedisi'>('Ambil di tempat');
  const [poHari, setPoHari] = useState(0);
  const [ongkir, setOngkir] = useState(0);
  const [kurirNama, setKurirNama] = useState('');
  const [bayarInput, setBayarInput] = useState<number>(0);
  const [diskonType, setDiskonType] = useState<'nominal' | 'percent'>('nominal');
  const [diskonVal, setDiskonVal] = useState<number>(0);
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; amount: number } | null>(null);
  const [catatan, setCatatan] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [priceSource, setPriceSource] = useState<string>(() => lsGet('pricelist_active_id', 'Default'));

  // Print Options
  const [printOptions, setPrintOptions] = useState(() =>
    lsGet('print_options', { struk: true, invoice: false, sj: false, po: false, remember: true })
  );

  // Modals matching kasir_a60ebf5c.html
  const [modalPrint, setModalPrint] = useState(false);
  const [modalSablon, setModalSablon] = useState(false);
  const [modalMember, setModalMember] = useState(false);
  const [modalCustOffline, setModalCustOffline] = useState(false);
  const [modalDropship, setModalDropship] = useState(false);
  const [modalKirim, setModalKirim] = useState(false);
  const [modalDraft, setModalDraft] = useState(false);
  const [modalSelesai, setModalSelesai] = useState(false);

  // Drafts
  const [drafts, setDrafts] = useState<DraftItem[]>(() => lsGet<DraftItem[]>('kasir_drafts', []));
  const [draftLabel, setDraftLabel] = useState('');

  // Member form modal
  const [mNama, setMNama] = useState('');
  const [mWa, setMWa] = useState('');
  const [mAlamat, setMAlamat] = useState('');
  const [mLevel, setMLevel] = useState<MemberLevel>('Bronze');
  const [mPkp, setMPkp] = useState(false);
  const [mNpwp, setMNpwp] = useState('');
  const [mNamaPkp, setMNamaPkp] = useState('');

  // Sablon Modal (exact fields from kasir_a60ebf5c.html lines 906-973)
  const [sblTanggal, setSblTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [sblSumber, setSblSumber] = useState('Offline');
  const [sblNama, setSblNama] = useState('');
  const [sblSkuSearch, setSblSkuSearch] = useState('');
  const [sblBaseSku, setSblBaseSku] = useState(products[0]?.sku || 'OV20-HITAM');
  const [sblModel, setSblModel] = useState(products[0]?.model || 'OVAL');
  const [sblUkuran, setSblUkuran] = useState(products[0]?.size || '20x26 cm');
  const [sblGsm, setSblGsm] = useState(String(products[0]?.gsm || 65));
  const [sblWarnaTas, setSblWarnaTas] = useState(products[0]?.color || 'HITAM');
  const [sblSisi, setSblSisi] = useState(1);
  const [sblQty, setSblQty] = useState(100);
  const [sblInkColors, setSblInkColors] = useState<string[]>(['PUTIH']);
  const [sblKet, setSblKet] = useState('');
  const [sblBatches, setSblBatches] = useState<SablonBatchItem[]>([]);

  const sblCalc = useMemo(() => {
    const tiers = lsGet('pls_harga', settings.sablonTiers);
    return calculateSablon(sblQty, sblSisi, Math.max(1, sblInkColors.length), sblBaseSku, tiers);
  }, [sblQty, sblSisi, sblInkColors.length, sblBaseSku, settings.sablonTiers]);

  // Suggestions
  const skuMatches = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    if (!q) return [];
    return products.filter((p) => `${p.sku} ${p.name} ${p.color} ${p.size}`.toLowerCase().includes(q)).slice(0, 8);
  }, [products, skuSearch]);

  const sblSkuMatches = useMemo(() => {
    const q = sblSkuSearch.trim().toLowerCase();
    if (!q) return [];
    return products.filter((p) => `${p.sku} ${p.name} ${p.color}`.toLowerCase().includes(q)).slice(0, 6);
  }, [products, sblSkuSearch]);

  // Calculations
  const subtotal = lines.reduce((sum, l) => {
    const pcs = convertUomToPcs(l.qty, l.uom);
    return sum + Math.round((l.unitPrice * (1 - l.discountPct / 100) + (l.sablonUnitFee || 0)) * pcs);
  }, 0);
  const memberDiscPct = activeMember ? settings.memberRules[activeMember.level]?.discountPct ?? activeMember.discountPct : 0;
  const memberDiscAmount = Math.round(subtotal * (memberDiscPct / 100));
  const extraDiscAmount = diskonType === 'percent' ? Math.round((subtotal - memberDiscAmount) * (diskonVal / 100)) : diskonVal;
  const voucherDiscAmount = appliedVoucher?.amount || 0;
  const netBeforeTax = Math.max(0, subtotal - memberDiscAmount - extraDiscAmount - voucherDiscAmount);
  const taxCalc = calculateTax(netBeforeTax, settings.ppnRate, settings.ppnInclusive);
  const shippingFinal = pengiriman === 'Ambil di tempat' ? 0 : ongkir;
  const grandTotal = taxCalc.total + shippingFinal;
  const kembalian = Math.max(0, bayarInput - grandTotal);

  const quickSubtotal = Math.round(
    inHarga * convertUomToPcs(inQty, inSatuan) * (1 - inDiskon / 100)
  );

  const handlePickProduct = (p: (typeof products)[number]) => {
    setInProductId(p.id);
    setInNama(`${p.name} Uk. ${p.size} ${p.gsm} gsm Warna ${p.color}`);
    setInSku(p.sku);
    setInHarga(p.price);
    setHargaSource('Pricelist');
    setSkuSearch('');
  };

  const handleAddOrUpdateQuick = () => {
    if (!inNama.trim() && !inSku.trim()) {
      showToast('Isi nama produk atau pilih SKU terlebih dahulu', 'error');
      return;
    }
    const baseLine: KasirLineItem = {
      id: editingLineId || `ln-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      productId: inProductId || products[0]?.id || 'manual',
      sku: inSku || 'MANUAL',
      name: inNama || inSku,
      model: 'SPUNBOND',
      size: '-',
      color: '-',
      gsm: 65,
      qty: Math.max(1, inQty),
      uom: inSatuan,
      unitPrice: Math.max(0, inHarga),
      discountPct: Math.max(0, inDiskon),
      orderType: 'Polos',
    };
    if (editingLineId) {
      setLines((prev) => prev.map((l) => (l.id === editingLineId ? baseLine : l)));
      setEditingLineId(null);
      showToast('Item keranjang diperbarui');
    } else {
      setLines((prev) => [...prev, baseLine]);
      showToast(`${baseLine.name} masuk keranjang`);
    }
    setInNama('');
    setInSku('');
    setInHarga(0);
    setInQty(1);
    setInDiskon(0);
    setHargaSource('Manual');
  };

  const handleSearchMember = () => {
    const q = mbSearchId.trim().toLowerCase();
    const found = members.find(
      (m) => m.code.toLowerCase() === q || m.name.toLowerCase().includes(q) || m.phone.includes(q)
    );
    if (!found) {
      showToast('Member tidak ditemukan', 'error');
      return;
    }
    setActiveMember(found);
    setTipePelanggan('member');
    showToast(`Member aktif: ${found.name} (${found.level} -${found.discountPct}%)`);
  };

  const handleAddSablonBatch = () => {
    const nama = `Jasa Sablon ${sblModel} ${sblUkuran} ${sblWarnaTas} (${sblSisi}S/${Math.max(1, sblInkColors.length)}W: ${sblInkColors.join(', ')})`;
    setSblBatches((prev) => [
      ...prev,
      {
        id: `sb-${Date.now()}`,
        baseSku: sblBaseSku,
        svcSku: sblCalc.sablonSku,
        nama,
        model: sblModel,
        ukuran: sblUkuran,
        gsm: sblGsm,
        warnaTas: sblWarnaTas,
        sides: sblSisi,
        inkColors: [...sblInkColors],
        qty: sblQty,
        unitPrice: sblCalc.feePerPcs,
        ket: sblKet,
      },
    ]);
  };

  const handleSaveSablonToCart = () => {
    if (sblBatches.length === 0) {
      handleAddSablonBatch();
    }
    const toPush = sblBatches.length > 0 ? sblBatches : [
      {
        id: `sb-${Date.now()}`,
        baseSku: sblBaseSku,
        svcSku: sblCalc.sablonSku,
        nama: `Jasa Sablon ${sblModel} ${sblUkuran} ${sblWarnaTas} (${sblSisi}S/${Math.max(1, sblInkColors.length)}W)`,
        model: sblModel,
        ukuran: sblUkuran,
        gsm: sblGsm,
        warnaTas: sblWarnaTas,
        sides: sblSisi,
        inkColors: sblInkColors,
        qty: sblQty,
        unitPrice: sblCalc.feePerPcs,
        ket: sblKet,
      },
    ];
    const added: KasirLineItem[] = toPush.map((b) => ({
      id: `ln-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      productId: products.find((p) => p.sku === b.baseSku)?.id || products[0]?.id || 'sablon',
      sku: b.svcSku,
      name: b.nama,
      model: b.model,
      size: b.ukuran,
      color: b.warnaTas,
      gsm: Number(b.gsm) || 65,
      qty: b.qty,
      uom: 'pcs',
      unitPrice: b.unitPrice,
      discountPct: 0,
      orderType: 'Custom Sablon',
      sablonSku: b.svcSku,
      sablonSides: b.sides,
      sablonColors: b.inkColors.length,
      sablonUnitFee: 0,
      note: b.ket,
    }));
    setLines((prev) => [...prev, ...added]);
    setSblBatches([]);
    setModalSablon(false);
    showToast(`${added.length} item Jasa Sablon masuk ke keranjang`);
  };

  const handleFinish = () => {
    const seq = orders.length + 1;
    const orderNo = generateDocNumber('HD', seq + 567, true);
    const invoiceNo = generateDocNumber(settings.invPrefix, seq);
    const suratJalanNo = generateDocNumber(settings.sjPrefix, seq);
    const now = new Date();
    const mappedMethod: PaymentMethod = payMethod === 'tempo' ? 'Tempo' : payMethod === 'transfer' ? 'Transfer' : 'Cash';
    const paid = bayarInput >= grandTotal ? bayarInput : grandTotal;

    const payload: KasirPrintPayload = {
      orderNo,
      invoiceNo,
      suratJalanNo,
      date: now.toISOString().slice(0, 10),
      time: now.toTimeString().slice(0, 5),
      cashier: 'Admin Kasir HaDe',
      customerType: dropship.active ? 'DROPSHIP' : activeMember ? 'MEMBER' : 'UMUM',
      customerName: dropship.active ? dropship.nama : activeMember ? activeMember.name : custOffline.nama,
      customerPhone: dropship.active ? dropship.wa : activeMember ? activeMember.phone : custOffline.wa,
      customerAddress: dropship.active ? dropship.alamat : activeMember ? activeMember.address : custOffline.alamat || settings.address,
      memberLevel: activeMember?.level,
      memberDiscountPct: memberDiscPct,
      voucherCode: appliedVoucher?.code,
      voucherDiscountAmount: voucherDiscAmount,
      deliveryType: pengiriman === 'Ambil di tempat' ? 'Ambil di Toko' : 'Kirim ke Alamat',
      shippingCost: shippingFinal,
      courierName: kurirNama || pengiriman,
      paymentMethod: mappedMethod,
      paidAmount: paid,
      changeAmount: Math.max(0, paid - grandTotal),
      dpAmount: payMethod === 'tempo' ? tempoDP : undefined,
      items: lines.map((l) => ({
        sku: l.sku,
        name: l.name,
        model: l.model,
        size: l.size,
        color: l.color,
        gsm: l.gsm,
        qty: l.qty,
        uom: l.uom,
        unitPrice: l.unitPrice,
        discountPct: l.discountPct,
        orderType: l.orderType,
        sablonSku: l.sablonSku,
        sablonSides: l.sablonSides,
        sablonColors: l.sablonColors,
        sablonUnitFee: l.sablonUnitFee,
        note: l.note,
      })),
      subtotal,
      memberDiscountAmount: memberDiscAmount,
      ppnRate: settings.ppnRate,
      ppnAmount: taxCalc.tax,
      grandTotal,
      note: catatan,
    };
    lsSet('kasir_print_payload', payload);
    lsSet('print_options', printOptions);

    addOrder({
      id: `ord-${Date.now()}`,
      orderNo,
      invoiceNo,
      suratJalanNo,
      date: `${payload.date} ${payload.time}`,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      memberId: activeMember?.id,
      deliveryType: payload.deliveryType,
      shippingAddress: payload.customerAddress,
      paymentMethod: mappedMethod,
      paymentStatus: payMethod === 'tempo' ? 'Tempo' : 'Lunas',
      items: lines.map((l) => ({
        id: l.id,
        productId: l.productId,
        sku: l.sku,
        name: l.name,
        model: 'HBPA',
        size: l.size,
        gsm: l.gsm,
        color: l.color,
        colorHex: '#16a34a',
        qty: convertUomToPcs(l.qty, l.uom),
        unitPrice: l.unitPrice,
        itemDiscountPct: l.discountPct,
        orderType: l.orderType,
        sablonSku: l.sablonSku,
      })),
      subtotal,
      memberDiscountPct: memberDiscPct,
      memberDiscountAmount: memberDiscAmount,
      voucherCode: appliedVoucher?.code,
      voucherDiscountAmount: voucherDiscAmount,
      taxRate: settings.ppnRate,
      taxAmount: taxCalc.tax,
      grandTotal,
      estimatedReady: poHari > 0 ? `PO ${poHari} hari` : 'Siap hari ini',
      note: catatan,
      source: 'POS',
    });

    setModalSelesai(false);
    setLines([]);
    setAppliedVoucher(null);
    setBayarInput(0);
    showToast(`Transaksi ${orderNo} selesai!`);
    if (printOptions.struk) onOpenDoc('struk');
    else if (printOptions.invoice) onOpenDoc('invoice');
    else if (printOptions.sj) onOpenDoc('surat_jalan');
    else if (printOptions.po) onOpenDoc('pre_order');
  };

  return (
    <div className={`${isFullscreen ? 'fixed inset-0 z-40 p-4 overflow-y-auto bg-[#f5f7fb] dark:bg-[#020817]' : ''}`}>
      {/* EXACT 2-column .total-cart grid (3fr left / 1.5fr right) from kasir_a60ebf5c.html */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,3fr)_minmax(290px,1.45fr)] gap-4 items-start text-[12px]">
        {/* ================= LEFT: .totalwrap ================= */}
        <div
          className="rounded-[18px] p-3 shadow-lg space-y-2.5"
          style={{ background: 'linear-gradient(135deg, #111827, #1d4ed8)' }}
        >
          {/* .totals dark display */}
          <div className="rounded-[14px] bg-[#0f172a]/90 border border-indigo-300/35 px-3.5 py-2.5 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 pb-1.5 border-b border-dashed border-indigo-300/50 text-slate-200">
              <span className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-slate-400">Rp</span>
              <span className="text-[32px] font-black leading-none tabular-nums">
                {grandTotal.toLocaleString('id-ID')}
              </span>
            </div>

            {payMethod === 'transfer' && (
              <div className="flex items-center gap-3 p-2 rounded-xl border border-dashed border-indigo-300/60 bg-slate-950/80 text-slate-200">
                <div className="bg-white p-1 rounded-lg shrink-0">
                  <QrCodeSvg value={`TRANSFER-HADE-${grandTotal}`} size={72} />
                </div>
                <div className="text-[10.5px]">
                  <div className="font-extrabold">QR Transfer</div>
                  <div className="text-slate-300">Scan untuk pembayaran transfer. Gambar dari <code>pengaturan.qr_transfer</code>.</div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 text-[10px] text-indigo-100">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-indigo-300/35 bg-slate-950/90">
                PPN: <b>{formatRupiah(taxCalc.tax)}</b>
              </span>
              {shippingFinal > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-indigo-300/35 bg-slate-950/90">
                  Ongkir: <b>{formatRupiah(shippingFinal)}</b>
                </span>
              )}
              {bayarInput > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-400/50 bg-emerald-950/80 text-emerald-200">
                  Kembalian: <b>{formatRupiah(kembalian)}</b>
                </span>
              )}
              {memberDiscPct > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-amber-400/50 bg-amber-950/80 text-amber-200">
                  Diskon Member: <b>{memberDiscPct}%</b>
                </span>
              )}
              {voucherDiscAmount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-pink-400/50 bg-pink-950/80 text-pink-200">
                  Voucher: <b>-{formatRupiah(voucherDiscAmount)}</b>
                </span>
              )}
            </div>
          </div>

          {/* .cart Keranjang Belanja */}
          <div className="bg-white dark:bg-[#020817] border border-slate-200 dark:border-slate-800 rounded-[18px] overflow-hidden shadow">
            <div className="px-3 py-2 flex items-center gap-2 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-500 to-sky-500 text-white flex items-center justify-center">
                <ShoppingCart className="w-3.5 h-3.5" />
              </span>
              Keranjang Belanja ({lines.length} item)
            </div>
            <div className="overflow-x-auto max-h-[260px]">
              <table className="w-full text-[11px] border-collapse">
                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-950 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-2 w-10 text-center border-b border-slate-200 dark:border-slate-800">No</th>
                    <th className="p-2 text-left border-b border-slate-200 dark:border-slate-800">Nama produk</th>
                    <th className="p-2 text-left border-b border-slate-200 dark:border-slate-800 w-36">SKU</th>
                    <th className="p-2 text-right border-b border-slate-200 dark:border-slate-800 w-24">Jumlah</th>
                    <th className="p-2 text-right border-b border-slate-200 dark:border-slate-800 w-28">Harga (pcs)</th>
                    <th className="p-2 text-right border-b border-slate-200 dark:border-slate-800 w-28">Subtotal</th>
                    <th className="p-2 text-center border-b border-slate-200 dark:border-slate-800 w-20">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {lines.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-slate-400">
                        Belum ada barang. Ketik SKU di bawah atau tambah dari Input Cepat.
                      </td>
                    </tr>
                  ) : (
                    lines.map((l, idx) => {
                      const pcs = convertUomToPcs(l.qty, l.uom);
                      const sub = Math.round((l.unitPrice * (1 - l.discountPct / 100) + (l.sablonUnitFee || 0)) * pcs);
                      return (
                        <tr key={l.id} className="hover:bg-blue-50/40 dark:hover:bg-slate-900/60">
                          <td className="p-2 text-center">{idx + 1}</td>
                          <td className="p-2 font-semibold">{l.name}</td>
                          <td className="p-2 font-mono text-[10px] text-blue-600 dark:text-sky-400">{l.sku}</td>
                          <td className="p-2 text-right tabular-nums">
                            {l.qty} {l.uom}
                          </td>
                          <td className="p-2 text-right tabular-nums">{formatRupiah(l.unitPrice)}</td>
                          <td className="p-2 text-right font-extrabold tabular-nums">{formatRupiah(sub)}</td>
                          <td className="p-2 text-center">
                            <div className="inline-flex gap-1">
                              <button
                                onClick={() => {
                                  setEditingLineId(l.id);
                                  setInNama(l.name);
                                  setInSku(l.sku);
                                  setInHarga(l.unitPrice);
                                  setInQty(l.qty);
                                  setInSatuan(l.uom);
                                  setInDiskon(l.discountPct);
                                }}
                                className="p-1 rounded bg-slate-100 dark:bg-slate-800 cursor-pointer"
                                title="Edit"
                              >
                                <Pen className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => setLines((prev) => prev.filter((x) => x.id !== l.id))}
                                className="p-1 rounded bg-rose-100 text-rose-700 cursor-pointer"
                                title="Hapus"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* TOOLBAR: IMPOR PRICELIST + CARI SKU + JASA SABLON */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="px-3 py-1.5 rounded-full bg-white text-slate-900 text-[11px] font-bold cursor-pointer hover:bg-slate-100">
              Impor Excel Pricelist
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setPriceSource(f.name);
                  lsSet('pricelist_active_id', f.name);
                  showToast(`Pricelist "${f.name}" dimuat`);
                }}
              />
            </label>
            <button
              onClick={() => {
                setPriceSource('Default');
                lsSet('pricelist_active_id', 'Default');
                showToast('Harga dikembalikan ke Default');
              }}
              className="px-3 py-1.5 rounded-full border border-white/40 text-white text-[11px] font-bold hover:bg-white/10 cursor-pointer"
            >
              Gunakan Default
            </button>
            <span className="px-2.5 py-1 rounded-full bg-slate-900/60 text-indigo-100 text-[10px] font-bold">
              Harga: {priceSource}
            </span>

            <div className="relative flex-1 min-w-[220px] flex items-center gap-1.5 bg-white dark:bg-slate-950 rounded-full px-3 py-1.5 border border-slate-200 dark:border-slate-700">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                value={skuSearch}
                onChange={(e) => setSkuSearch(e.target.value)}
                placeholder="Ketik SKU fisik di sini…"
                className="flex-1 text-[11px] bg-transparent outline-none text-slate-900 dark:text-slate-100"
              />
              {skuMatches.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl z-40 max-h-56 overflow-y-auto">
                  {skuMatches.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => handlePickProduct(p)}
                      className="w-full text-left px-3 py-2 text-[11px] border-b border-slate-100 dark:border-slate-800 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer flex justify-between gap-2"
                    >
                      <span>
                        <strong className="font-mono text-blue-600">{p.sku}</strong> — {p.name} ({p.color})
                      </span>
                      <span className="font-bold tabular-nums">{formatRupiah(p.price)}</span>
                    </button>
                  ))}
                </div>
              )}
              <button
                onClick={() => setModalSablon(true)}
                className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer hover:bg-amber-300"
              >
                <Paintbrush className="w-3 h-3" /> Jasa Sablon
              </button>
            </div>
          </div>

          {/* PANEL: Item Belanja (Input Cepat) */}
          <div className="bg-white dark:bg-[#020817] border border-slate-200 dark:border-slate-800 rounded-[18px] overflow-hidden shadow">
            <div className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Item Belanja (Input Cepat)
            </div>
            <div className="p-2 overflow-x-auto">
              <table className="w-full text-[11px] min-w-[720px]">
                <thead>
                  <tr className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
                    <th className="p-1.5 text-left">Nama produk</th>
                    <th className="p-1.5 text-left w-32">SKU</th>
                    <th className="p-1.5 text-right w-28">Harga (pcs)</th>
                    <th className="p-1.5 text-center w-20">Qty</th>
                    <th className="p-1.5 w-28">Satuan</th>
                    <th className="p-1.5 text-right w-20">Disc %</th>
                    <th className="p-1.5 text-right w-28">Subtotal</th>
                    <th className="p-1.5 text-center w-36">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="p-1">
                      <input
                        value={inNama}
                        onChange={(e) => setInNama(e.target.value)}
                        placeholder="Tas spunbond Uk. 20x26 65 gsm Warna Hitam"
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                      />
                    </td>
                    <td className="p-1">
                      <input
                        value={inSku}
                        onChange={(e) => setInSku(e.target.value)}
                        placeholder="OV20-HITAM"
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono"
                      />
                    </td>
                    <td className="p-1">
                      <input
                        type="number"
                        value={inHarga}
                        onChange={(e) => {
                          setInHarga(Number(e.target.value) || 0);
                          setHargaSource('Manual');
                        }}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-right tabular-nums"
                      />
                      <div className="text-[9px] text-slate-400 text-right">Harga: <b>{hargaSource}</b></div>
                    </td>
                    <td className="p-1">
                      <input
                        type="number"
                        min={1}
                        value={inQty}
                        onChange={(e) => setInQty(Number(e.target.value) || 1)}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-center font-bold tabular-nums"
                      />
                    </td>
                    <td className="p-1">
                      <select
                        value={inSatuan}
                        onChange={(e) => setInSatuan(e.target.value as 'pcs' | 'lusin' | 'kodi')}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                      >
                        <option value="pcs">Pcs (x1)</option>
                        <option value="lusin">Lusinan (x12)</option>
                        <option value="kodi">Kodian (x20)</option>
                      </select>
                    </td>
                    <td className="p-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={inDiskon}
                        onChange={(e) => setInDiskon(Number(e.target.value) || 0)}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-right tabular-nums"
                      />
                    </td>
                    <td className="p-1 text-right font-extrabold tabular-nums">{formatRupiah(quickSubtotal)}</td>
                    <td className="p-1 text-center">
                      <div className="flex gap-1 justify-center">
                        <button
                          onClick={handleAddOrUpdateQuick}
                          className="px-2.5 py-1.5 rounded-full bg-blue-600 text-white text-[10px] font-bold hover:bg-blue-700 cursor-pointer"
                        >
                          {editingLineId ? 'Update Item' : 'Masukan Keranjang'}
                        </button>
                        {editingLineId && (
                          <button
                            onClick={() => setEditingLineId(null)}
                            className="px-2 py-1.5 rounded-full bg-slate-200 dark:bg-slate-800 text-[10px] font-bold cursor-pointer"
                          >
                            Batal
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
              <div className="mt-2 px-1 flex items-center justify-between text-[10px] text-slate-400">
                <span>Made with ♡ by Vicksi</span>
                <button
                  onClick={() => setIsFullscreen((v) => !v)}
                  className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Expand className="w-3 h-3" />}
                  {isFullscreen ? 'Keluar Fullscreen' : 'Fullscreen'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ================= RIGHT: aside.control ================= */}
        <aside className="bg-white dark:bg-[#020817] border border-slate-200 dark:border-slate-800 rounded-[18px] p-3 shadow-lg space-y-2.5">
          {/* Catatan */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Catatan
            </div>
            <div className="p-2">
              <textarea
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                rows={2}
                placeholder="Catatan penjualan (opsional)"
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px]"
              />
            </div>
          </div>

          {/* Member Bar */}
          <div className="flex gap-1.5 items-center">
            <input
              value={mbSearchId}
              onChange={(e) => setMbSearchId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearchMember()}
              placeholder="Cari ID Member (mis. MBR-2026-001)"
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px]"
            />
            <button onClick={handleSearchMember} className="px-2.5 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-blue-50">
              <UserCheck className="w-3 h-3" /> Cari
            </button>
            <button onClick={() => setModalMember(true)} className="px-2.5 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-blue-50">
              <UserPlus className="w-3 h-3" /> +
            </button>
          </div>

          {/* Member Preview Card */}
          {activeMember && (
            <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-2.5 text-[10.5px] space-y-1">
              <div className="flex justify-between font-bold text-emerald-900 dark:text-emerald-300">
                <span>Member: {activeMember.name}</span>
                <span>{activeMember.level} (-{memberDiscPct}%)</span>
              </div>
              <div className="text-slate-600 dark:text-slate-300">{activeMember.code} · {activeMember.phone}</div>
              <div className="flex justify-end gap-1 pt-1">
                <button
                  onClick={() => {
                    setActiveMember(null);
                    setTipePelanggan('offline');
                  }}
                  className="px-2 py-1 rounded-full bg-white dark:bg-slate-900 border border-rose-300 text-rose-600 text-[9.5px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <UserX className="w-3 h-3" /> Batal/Nonaktif
                </button>
              </div>
            </div>
          )}

          {/* Metode Pembayaran */}
          <div>
            <div className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-500 mb-1">Metode Pembayaran</div>
            <div className="flex flex-wrap gap-1.5">
              {(['cash', 'tempo', 'transfer'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setPayMethod(m)}
                  className={`px-3 py-1 rounded-full text-[10.5px] font-bold capitalize cursor-pointer border transition ${
                    payMethod === m
                      ? 'bg-blue-500/10 text-blue-600 dark:text-sky-400 border-blue-500'
                      : 'border-dashed border-slate-300 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            {payMethod === 'tempo' && (
              <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10.5px]">
                <input type="number" value={tempoDP} onChange={(e) => setTempoDP(Number(e.target.value) || 0)} placeholder="DP (Rp)" className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                <div className="flex items-center gap-1">
                  <input type="number" min={1} value={tempoHari} onChange={(e) => setTempoHari(Number(e.target.value) || 7)} className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
                  <span className="font-bold">Hari</span>
                </div>
              </div>
            )}
          </div>

          {/* Tipe Pelanggan */}
          <div>
            <div className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-500 mb-1">Tipe Pelanggan</div>
            <div className="flex gap-1.5">
              {(['offline', 'member'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTipePelanggan(t)}
                  className={`px-3 py-1 rounded-full text-[10.5px] font-bold cursor-pointer border ${
                    tipePelanggan === t
                      ? 'bg-blue-500/10 text-blue-600 dark:text-sky-400 border-blue-500'
                      : 'border-dashed border-slate-300 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  {t === 'offline' ? 'Offline (Umum)' : 'Member'}
                </button>
              ))}
            </div>
          </div>

          {/* Pengiriman */}
          <div>
            <div className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-500 mb-1">Pengiriman</div>
            <div className="flex gap-1.5">
              <select
                value={pengiriman}
                onChange={(e) => setPengiriman(e.target.value as typeof pengiriman)}
                className="flex-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px]"
              >
                <option>Ambil di tempat</option>
                <option>Kurir internal</option>
                <option>Kurir ekspedisi</option>
              </select>
              <button onClick={() => setModalKirim(true)} className="px-2.5 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 cursor-pointer" title="Atur detail pengiriman">
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-[10.5px]">
              <span>Pre order (hari):</span>
              <input type="number" min={0} value={poHari} onChange={(e) => setPoHari(Number(e.target.value) || 0)} className="w-20 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            </div>
          </div>

          {/* Bayar & Diskon */}
          <div className="space-y-1.5">
            <div className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-slate-500">Bayar &amp; Diskon</div>
            <input
              type="number"
              value={bayarInput || ''}
              onChange={(e) => setBayarInput(Number(e.target.value) || 0)}
              placeholder="Bayar Rp. 0"
              className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold tabular-nums"
            />
            <div className="flex gap-1.5">
              <select
                value={diskonType}
                onChange={(e) => setDiskonType(e.target.value as 'nominal' | 'percent')}
                className="w-28 px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px]"
              >
                <option value="nominal">Diskon Rp</option>
                <option value="percent">Diskon %</option>
              </select>
              <input
                type="number"
                value={diskonVal || ''}
                onChange={(e) => setDiskonVal(Number(e.target.value) || 0)}
                placeholder="0"
                className="flex-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 tabular-nums"
              />
            </div>

            {/* Voucher */}
            <div className="flex gap-1.5">
              <input
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                placeholder="Kode voucher (mis. HADE10)"
                className="flex-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 uppercase text-[11px]"
              />
              {appliedVoucher ? (
                <button
                  onClick={() => setAppliedVoucher(null)}
                  className="px-2.5 py-1.5 rounded-full bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                >
                  Batalkan
                </button>
              ) : (
                <button
                  onClick={() => {
                    const f = vouchers.find((v) => v.code.toUpperCase() === voucherCode.trim().toUpperCase());
                    if (!f) return showToast('Voucher tidak ditemukan', 'error');
                    const amt = f.discountAmount || Math.round(subtotal * ((f.discountPct || 0) / 100));
                    setAppliedVoucher({ code: f.code, amount: amt });
                    showToast(`Voucher ${f.code} dipakai (-${formatRupiah(amt)})`);
                  }}
                  className="px-2.5 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Ticket className="w-3 h-3" /> Pakai
                </button>
              )}
            </div>
            <div className="text-[9.5px] text-slate-400">
              Voucher dipotong <b>setelah diskon item &amp; member</b>, <b>sebelum ongkir/PPN</b>.
            </div>
          </div>

          {/* Pelanggan Umum & Dropship Chips */}
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setModalCustOffline(true)}
              className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <User className="w-3 h-3" /> Pelanggan Umum
            </button>
            <button
              onClick={() => setModalDropship(true)}
              className={`px-2.5 py-1 rounded-full border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                dropship.active ? 'border-amber-500 bg-amber-100 text-amber-900' : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900'
              }`}
            >
              <Truck className="w-3 h-3" /> Dropship {dropship.active ? '✓' : ''}
            </button>
          </div>

          {/* ICONIC YELLOW -> SKYBLUE ACTION BAR (exact kasir_a60ebf5c.html line 878) */}
          <div
            className="flex flex-wrap items-center justify-between gap-1.5 p-2.5 rounded-md"
            style={{ background: 'linear-gradient(to right, #FFFF00, #87CEEB)' }}
          >
            <button onClick={() => setModalPrint(true)} className="px-2.5 py-1.5 rounded-lg bg-white/90 text-slate-900 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-white">
              <Printer className="w-3.5 h-3.5" /> Cetak
            </button>
            <button onClick={() => onOpenDoc('struk')} className="px-2.5 py-1.5 rounded-lg bg-white/90 text-slate-900 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-white">
              <RotateCw className="w-3.5 h-3.5" /> Ulang
            </button>
            <button onClick={() => setModalDraft(true)} className="px-2.5 py-1.5 rounded-lg bg-white/90 text-slate-900 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-white">
              <FilePlus2 className="w-3.5 h-3.5" /> Draft ({drafts.length})
            </button>
            <button
              disabled={lines.length === 0}
              onClick={() => {
                if (bayarInput === 0) setBayarInput(grandTotal);
                setModalSelesai(true);
              }}
              className="px-4 py-1.5 rounded-full text-white text-[11px] font-black uppercase tracking-[0.14em] shadow-md disabled:opacity-40 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #22c55e, #0ea5e9)' }}
            >
              SELESAI
            </button>
          </div>
        </aside>
      </div>

      {/* ================= MODAL PILIHAN CETAK ================= */}
      {modalPrint && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-sm p-5 space-y-3 text-xs">
            <div className="flex justify-between items-center font-extrabold text-sm">
              <span className="flex items-center gap-1.5"><Printer className="w-4 h-4" /> Pilihan Cetak</span>
              <button onClick={() => setModalPrint(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2">
              {([['struk', 'Struk 58mm'], ['invoice', 'Invoice'], ['sj', 'Surat Jalan'], ['po', 'Pre Order'], ['remember', 'Ingat pilihan ini']] as const).map(([k, lbl]) => (
                <label key={k} className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(printOptions[k])}
                    onChange={(e) => setPrintOptions((p) => ({ ...p, [k]: e.target.checked }))}
                  />
                  {lbl}
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => { lsSet('print_options', printOptions); setModalPrint(false); showToast('Pilihan cetak disimpan'); }} className="px-4 py-1.5 rounded-full bg-blue-600 text-white font-bold cursor-pointer">Simpan</button>
              <button onClick={() => setModalPrint(false)} className="px-4 py-1.5 rounded-full border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL FORM PESANAN JASA SABLON (exact kasir_a60ebf5c.html) ================= */}
      {modalSablon && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-4xl max-h-[90vh] overflow-y-auto p-5 space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-2">
              <h3 className="font-extrabold text-sm flex items-center gap-2"><Paintbrush className="w-4 h-4 text-amber-500" /> Form Pesanan Jasa Sablon</h3>
              <button onClick={() => setModalSablon(false)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div><label className="font-bold">Tanggal</label><input type="date" value={sblTanggal} onChange={(e) => setSblTanggal(e.target.value)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800" /></div>
              <div><label className="font-bold">Sumber</label><select value={sblSumber} onChange={(e) => setSblSumber(e.target.value)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800"><option>Offline</option><option>Shopee</option><option>Tokopedia</option><option>Lazada</option><option>TikTok</option><option>Blibli</option></select></div>
              <div><label className="font-bold">Nama Pelanggan</label><input value={sblNama} onChange={(e) => setSblNama(e.target.value)} placeholder="Nama pelanggan" className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800" /></div>
            </div>

            <fieldset className="border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-3 space-y-2.5">
              <legend className="px-2 text-[10px] font-bold text-slate-500">Tambah / Ubah Batch</legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="relative">
                  <label className="font-bold">Cari / Pilih SKU Dasar</label>
                  <input value={sblSkuSearch} onChange={(e) => setSblSkuSearch(e.target.value)} placeholder="contoh: HLS30 / OV20…" className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800" />
                  {sblSkuMatches.length > 0 && (
                    <div className="absolute left-0 right-0 top-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-lg z-30">
                      {sblSkuMatches.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => {
                            setSblBaseSku(p.sku);
                            setSblModel(p.model);
                            setSblUkuran(p.size);
                            setSblGsm(String(p.gsm));
                            setSblWarnaTas(p.color);
                            setSblSkuSearch('');
                          }}
                          className="w-full text-left px-2.5 py-1.5 hover:bg-blue-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <strong className="font-mono text-blue-600">{p.sku}</strong> — {p.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div><label className="font-bold">SKU Dasar</label><input value={sblBaseSku} onChange={(e) => setSblBaseSku(e.target.value)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-mono bg-white dark:bg-slate-800" /></div>
                <div><label className="font-bold">SKU Jasa (Auto)</label><input readOnly value={sblCalc.sablonSku} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-mono font-bold text-blue-600 bg-slate-50 dark:bg-slate-950" /></div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div><label className="font-bold">Model</label><input value={sblModel} onChange={(e) => setSblModel(e.target.value as typeof sblModel)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800" /></div>
                <div><label className="font-bold">Ukuran</label><input value={sblUkuran} onChange={(e) => setSblUkuran(e.target.value)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800" /></div>
                <div><label className="font-bold">Gramasi (GSM)</label><input value={sblGsm} onChange={(e) => setSblGsm(e.target.value)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800" /></div>
                <div><label className="font-bold">Warna Tas</label><input value={sblWarnaTas} onChange={(e) => setSblWarnaTas(e.target.value)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800" /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div><label className="font-bold">Jumlah Sisi (S)</label><input type="number" min={1} max={4} value={sblSisi} onChange={(e) => setSblSisi(Number(e.target.value) || 1)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800" /></div>
                <div><label className="font-bold">Qty (pcs)</label><input type="number" min={1} value={sblQty} onChange={(e) => setSblQty(Number(e.target.value) || 1)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-bold bg-white dark:bg-slate-800" /></div>
                <div>
                  <label className="font-bold">Harga Jasa / pcs (Tier Otomatis)</label>
                  <div className="mt-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 font-black text-amber-800 dark:text-amber-300 tabular-nums">
                    {formatRupiah(sblCalc.feePerPcs)} <span className="font-normal text-[10px]">({sblCalc.tierLabel})</span>
                  </div>
                </div>
              </div>
              <div>
                <label className="font-bold">Warna Tinta (klik pilih/batal — {sblInkColors.length} warna)</label>
                <div className="mt-1 grid grid-cols-5 sm:grid-cols-10 gap-1">
                  {PRICELIST_20_COLORS.map((c) => {
                    const picked = sblInkColors.includes(c.label);
                    return (
                      <button
                        key={c.label}
                        type="button"
                        onClick={() =>
                          setSblInkColors((prev) =>
                            prev.includes(c.label) ? prev.filter((x) => x !== c.label) : [...prev, c.label]
                          )
                        }
                        style={{ background: c.bg, color: c.fg }}
                        className={`h-7 rounded text-[8.5px] font-black border cursor-pointer ${
                          picked ? 'ring-2 ring-blue-500 border-white scale-105' : 'opacity-70 border-slate-600'
                        }`}
                      >
                        {picked ? `✓ ${c.label}` : c.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 items-end justify-between">
                <input value={sblKet} onChange={(e) => setSblKet(e.target.value)} placeholder="Keterangan batch (opsional)" className="flex-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-slate-800" />
                <button onClick={handleAddSablonBatch} className="px-4 py-1.5 rounded-full bg-slate-900 dark:bg-blue-600 text-white font-black inline-flex items-center gap-1 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> Tambah Batch
                </button>
              </div>
            </fieldset>

            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-950">
                    <th className="p-2 text-left">SKU (Jasa)</th>
                    <th className="p-2 text-left">Nama (Keranjang)</th>
                    <th className="p-2 text-center">S</th>
                    <th className="p-2 text-center">W</th>
                    <th className="p-2 text-right">Harga (pcs)</th>
                    <th className="p-2 text-right">Qty</th>
                    <th className="p-2 text-right">Subtotal</th>
                    <th className="p-2 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sblBatches.map((b) => (
                    <tr key={b.id}>
                      <td className="p-2 font-mono font-bold text-blue-600">{b.svcSku}</td>
                      <td className="p-2">{b.nama}</td>
                      <td className="p-2 text-center">{b.sides}</td>
                      <td className="p-2 text-center">{b.inkColors.length}</td>
                      <td className="p-2 text-right tabular-nums">{formatRupiah(b.unitPrice)}</td>
                      <td className="p-2 text-right tabular-nums">{b.qty}</td>
                      <td className="p-2 text-right font-bold tabular-nums">{formatRupiah(b.unitPrice * b.qty)}</td>
                      <td className="p-2 text-center"><button onClick={() => setSblBatches((p) => p.filter((x) => x.id !== b.id))} className="text-rose-600 font-bold cursor-pointer">×</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={handleSaveSablonToCart} className="px-4 py-2 rounded-full bg-blue-600 text-white font-black cursor-pointer">
                Simpan ke Keranjang
              </button>
              <button onClick={() => setModalSablon(false)} className="px-4 py-2 rounded-full border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL MEMBER (with PKP fields) ================= */}
      {modalMember && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg p-5 space-y-3 text-xs">
            <div className="flex justify-between font-extrabold text-sm"><span>Form Member</span><button onClick={() => setModalMember(false)}><X className="w-4 h-4" /></button></div>
            <div className="grid grid-cols-2 gap-2">
              <input value={mNama} onChange={(e) => setMNama(e.target.value)} placeholder="Nama Lengkap" className="border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
              <input value={mWa} onChange={(e) => setMWa(e.target.value)} placeholder="No. Tlp/WA" className="border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
            </div>
            <textarea value={mAlamat} onChange={(e) => setMAlamat(e.target.value)} rows={2} placeholder="Alamat lengkap" className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
            <div className="grid grid-cols-2 gap-2">
              <select value={mLevel} onChange={(e) => setMLevel(e.target.value as MemberLevel)} className="border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800"><option>Bronze</option><option>Silver</option><option>Gold</option><option>Diamond</option></select>
              <select value={mPkp ? 'true' : 'false'} onChange={(e) => setMPkp(e.target.value === 'true')} className="border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800"><option value="false">Non-PKP</option><option value="true">PKP</option></select>
            </div>
            {mPkp && (
              <div className="grid grid-cols-2 gap-2">
                <input value={mNpwp} onChange={(e) => setMNpwp(e.target.value)} placeholder="NPWP" className="border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
                <input value={mNamaPkp} onChange={(e) => setMNamaPkp(e.target.value)} placeholder="Nama PKP" className="border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  if (!mNama.trim()) return;
                  const created = addMember({ name: mNama.trim(), phone: mWa || '-', email: '', address: mAlamat || '-', level: mLevel, discountPct: settings.memberRules[mLevel].discountPct });
                  setActiveMember(created);
                  setTipePelanggan('member');
                  setModalMember(false);
                }}
                className="px-4 py-2 rounded-full bg-blue-600 text-white font-bold cursor-pointer"
              >
                Simpan
              </button>
              <button onClick={() => setModalMember(false)} className="px-4 py-2 rounded-full border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">Batal</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL PELANGGAN UMUM ================= */}
      {modalCustOffline && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-5 space-y-2.5 text-xs">
            <div className="flex justify-between font-extrabold text-sm"><span>Pelanggan Umum (Offline)</span><button onClick={() => setModalCustOffline(false)}><X className="w-4 h-4" /></button></div>
            <input value={custOffline.nama} onChange={(e) => setCustOffline({ ...custOffline, nama: e.target.value })} placeholder="Nama" className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
            <input value={custOffline.wa} onChange={(e) => setCustOffline({ ...custOffline, wa: e.target.value })} placeholder="No. Tlp/WA" className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
            <textarea value={custOffline.alamat} onChange={(e) => setCustOffline({ ...custOffline, alamat: e.target.value })} rows={2} placeholder="Alamat" className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
            <div className="flex justify-end gap-2">
              <button onClick={() => { setModalCustOffline(false); showToast('Data pelanggan umum disimpan'); }} className="px-4 py-1.5 rounded-full bg-blue-600 text-white font-bold cursor-pointer">Simpan</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL DROPSHIP ================= */}
      {modalDropship && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-5 space-y-2.5 text-xs">
            <div className="flex justify-between font-extrabold text-sm"><span>Dropship</span><button onClick={() => setModalDropship(false)}><X className="w-4 h-4" /></button></div>
            <input value={dropship.nama} onChange={(e) => setDropship({ ...dropship, nama: e.target.value })} placeholder="Nama Penerima" className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
            <input value={dropship.wa} onChange={(e) => setDropship({ ...dropship, wa: e.target.value })} placeholder="No. Tlp/WA Penerima" className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
            <textarea value={dropship.alamat} onChange={(e) => setDropship({ ...dropship, alamat: e.target.value })} rows={2} placeholder="Alamat Penerima" className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
            <div className="flex justify-end gap-2">
              <button onClick={() => { setDropship((d) => ({ ...d, active: false })); setModalDropship(false); }} className="px-3 py-1.5 rounded-full border border-rose-300 text-rose-600 font-bold cursor-pointer">Nonaktif</button>
              <button onClick={() => { setDropship((d) => ({ ...d, active: true })); setModalDropship(false); showToast('Dropship diaktifkan'); }} className="px-4 py-1.5 rounded-full bg-blue-600 text-white font-bold cursor-pointer">Simpan</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL ATUR PENGIRIMAN ================= */}
      {modalKirim && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-sm p-5 space-y-2.5 text-xs">
            <div className="flex justify-between font-extrabold text-sm"><span>Atur Pengiriman</span><button onClick={() => setModalKirim(false)}><X className="w-4 h-4" /></button></div>
            <input value={kurirNama} onChange={(e) => setKurirNama(e.target.value)} placeholder="Nama Kurir / Ekspedisi" className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
            <input type="number" value={ongkir} onChange={(e) => setOngkir(Number(e.target.value) || 0)} placeholder="Ongkir (Rp)" className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800 tabular-nums" />
            <button onClick={() => setModalKirim(false)} className="w-full py-2 rounded-full bg-blue-600 text-white font-bold cursor-pointer">Simpan</button>
          </div>
        </div>
      )}

      {/* ================= MODAL DRAFT ================= */}
      {modalDraft && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg p-5 space-y-3 text-xs">
            <div className="flex justify-between font-extrabold text-sm"><span>Draft Kasir</span><button onClick={() => setModalDraft(false)}><X className="w-4 h-4" /></button></div>
            <div className="flex gap-2">
              <input value={draftLabel} onChange={(e) => setDraftLabel(e.target.value)} placeholder="Nama draft..." className="flex-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-800" />
              <button
                onClick={() => {
                  if (lines.length === 0) return;
                  const next = [{ id: `d-${Date.now()}`, label: draftLabel || `Draft ${new Date().toLocaleTimeString('id-ID')}`, savedAt: new Date().toISOString().slice(0, 16), customerName: activeMember?.name || custOffline.nama, items: lines }, ...drafts];
                  setDrafts(next);
                  lsSet('kasir_drafts', next);
                  setDraftLabel('');
                  showToast('Draft tersimpan');
                }}
                className="px-4 py-2 rounded-full bg-blue-600 text-white font-bold cursor-pointer"
              >
                Simpan Draft
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-56 overflow-y-auto">
              {drafts.map((d) => (
                <div key={d.id} className="py-2 flex items-center justify-between">
                  <div><div className="font-bold">{d.label}</div><div className="text-[10px] text-slate-500">{d.customerName} · {d.items.length} item</div></div>
                  <div className="flex gap-1">
                    <button onClick={() => { setLines(d.items); setModalDraft(false); showToast('Draft dimuat'); }} className="px-2.5 py-1 rounded-full bg-emerald-600 text-white font-bold cursor-pointer">Muat</button>
                    <button onClick={() => { const n = drafts.filter((x) => x.id !== d.id); setDrafts(n); lsSet('kasir_drafts', n); }} className="px-2 py-1 rounded-full bg-rose-100 text-rose-700 font-bold cursor-pointer">Hapus</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL SELESAI ================= */}
      {modalSelesai && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-5 space-y-3 text-xs">
            <h3 className="font-extrabold text-base flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-emerald-600" /> Selesaikan Transaksi</h3>
            <div className="p-3 rounded-xl bg-slate-900 text-white flex justify-between text-base font-black">
              <span>GRAND TOTAL</span><span className="tabular-nums">{formatRupiah(grandTotal)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="font-bold">Bayar (Rp)</label><input type="number" value={bayarInput} onChange={(e) => setBayarInput(Number(e.target.value) || 0)} className="w-full mt-1 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 font-black text-base tabular-nums bg-white dark:bg-slate-800" /></div>
              <div><label className="font-bold">Kembalian</label><div className="mt-1 px-2.5 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 font-black text-base text-emerald-700 dark:text-emerald-300 tabular-nums">{formatRupiah(kembalian)}</div></div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setModalSelesai(false)} className="flex-1 py-2.5 rounded-full border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">Batal</button>
              <button onClick={handleFinish} className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-emerald-500 to-sky-500 text-white font-black cursor-pointer">OK &amp; CETAK</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ========================= 2. INVOICE A4 — invoice_628d44a2.html ========================= */
export function InvoiceView({ onBackKasir }: { onBackKasir: () => void }) {
  const { settings } = useHadeStore();
  const payload = useLastPayload();
  return (
    <div className="space-y-3">
      <div className="flex gap-2 no-print">
        <button onClick={onBackKasir} className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer">← Kembali ke Kasir</button>
        <button onClick={() => window.print()} className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"><Printer className="w-4 h-4" /> Cetak Invoice A4</button>
      </div>
      <div className="print-a4 bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 max-w-4xl mx-auto space-y-5 text-xs">
        <div className="flex flex-wrap justify-between gap-4 border-b-2 border-slate-900 pb-4">
          <div>
            <div className="text-xl font-black tracking-tight">{settings.companyName}</div>
            <div className="text-emerald-700 italic font-semibold">{settings.tagline}</div>
            <div className="text-slate-600 mt-1 max-w-sm">{settings.address}</div>
            <div className="text-slate-600">Telp/WA: {settings.whatsapp} · Email: {settings.email}</div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-blue-800">INVOICE</div>
            <div className="font-mono font-bold mt-1">No: {payload.invoiceNo}</div>
            <div>Tanggal: {payload.date} {payload.time}</div>
            <div>Ref Order: {payload.orderNo}</div>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold text-[10px]">{payload.paymentMethod === 'Tempo' ? 'TEMPO / BELUM LUNAS' : 'LUNAS'}</span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-500">Kepada Yth:</div>
            <div className="font-extrabold text-sm">{payload.customerName}</div>
            <div>{payload.customerPhone}</div>
            <div className="text-slate-600">{payload.customerAddress}</div>
          </div>
          <div className="sm:text-right">
            <div>Tipe: <strong>{payload.customerType}</strong> {payload.memberLevel ? `(${payload.memberLevel})` : ''}</div>
            <div>Pengiriman: <strong>{payload.deliveryType}</strong></div>
            <div>Metode Bayar: <strong>{payload.paymentMethod}</strong></div>
          </div>
        </div>
        <table className="w-full border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-slate-900 text-white">
              <th className="p-2 text-center border border-slate-300 w-10">No</th>
              <th className="p-2 text-left border border-slate-300">SKU</th>
              <th className="p-2 text-left border border-slate-300">Deskripsi Barang</th>
              <th className="p-2 text-center border border-slate-300">Qty</th>
              <th className="p-2 text-right border border-slate-300">Harga</th>
              <th className="p-2 text-right border border-slate-300">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {payload.items.map((item, idx) => {
              const pcs = convertUomToPcs(item.qty, (item.uom as 'pcs' | 'lusin' | 'kodi') || 'pcs');
              const lineTotal = Math.round((item.unitPrice + (item.sablonUnitFee || 0)) * pcs * (1 - (item.discountPct || 0) / 100));
              return (
                <tr key={idx}>
                  <td className="p-2 text-center border border-slate-300">{idx + 1}</td>
                  <td className="p-2 font-mono text-[10px] border border-slate-300">{item.sablonSku || item.sku}</td>
                  <td className="p-2 border border-slate-300"><strong>{item.name}</strong></td>
                  <td className="p-2 text-center border border-slate-300">{item.qty} {item.uom}</td>
                  <td className="p-2 text-right tabular-nums border border-slate-300">{formatRupiah(item.unitPrice + (item.sablonUnitFee || 0))}</td>
                  <td className="p-2 text-right font-bold tabular-nums border border-slate-300">{formatRupiah(lineTotal)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
          <div className="sm:col-span-7 space-y-2">
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 italic"><strong>Terbilang:</strong> {terbilangID(payload.grandTotal)}</div>
          </div>
          <div className="sm:col-span-5 space-y-1 text-right">
            <div className="flex justify-between"><span>Subtotal:</span><span className="tabular-nums font-bold">{formatRupiah(payload.subtotal)}</span></div>
            <div className="flex justify-between"><span>PPN ({payload.ppnRate}%):</span><span className="tabular-nums">{formatRupiah(payload.ppnAmount)}</span></div>
            <div className="flex justify-between border-t-2 border-slate-900 pt-1 text-base font-black"><span>TOTAL:</span><span className="tabular-nums">{formatRupiah(payload.grandTotal)}</span></div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 pt-8 text-center">
          <div><div>Penerima,</div><div className="h-14" /><div className="border-t border-slate-400 pt-1">( {payload.customerName} )</div></div>
          <div className="flex flex-col items-center"><QrCodeSvg value={payload.invoiceNo} size={72} /></div>
          <div><div>Hormat Kami,</div><div className="h-14" /><div className="border-t border-slate-400 pt-1">( {payload.cashier} )</div></div>
        </div>
      </div>
    </div>
  );
}

/* ========================= 3. STRUK 58mm — struk_34f9c4e9.html ========================= */
export function Struk58View({ onBackKasir }: { onBackKasir: () => void }) {
  const { settings } = useHadeStore();
  const payload = useLastPayload();
  return (
    <div className="space-y-3">
      <div className="flex gap-2 no-print">
        <button onClick={onBackKasir} className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer">← Kembali ke Kasir</button>
        <button onClick={() => window.print()} className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"><Printer className="w-4 h-4" /> Cetak Struk 58mm</button>
      </div>
      <div className="print-thermal w-[240px] mx-auto bg-white text-black font-mono text-[10px] leading-snug p-3 rounded-lg border border-dashed border-slate-400 shadow">
        <div className="text-center border-b border-dashed border-black pb-2 mb-2">
          <div className="font-black text-xs">{settings.brandName}</div>
          <div>{settings.companyName}</div>
          <div className="text-[9px]">{settings.address}</div>
          <div>WA: {settings.whatsapp}</div>
        </div>
        <div className="space-y-0.5 border-b border-dashed border-black pb-2 mb-2">
          <div className="flex justify-between"><span>No:</span><span>{payload.orderNo}</span></div>
          <div className="flex justify-between"><span>Tgl:</span><span>{payload.date} {payload.time}</span></div>
          <div className="flex justify-between"><span>Plgn:</span><span>{payload.customerName}</span></div>
        </div>
        <div className="space-y-1.5 border-b border-dashed border-black pb-2 mb-2">
          {payload.items.map((item, idx) => {
            const pcs = convertUomToPcs(item.qty, (item.uom as 'pcs' | 'lusin' | 'kodi') || 'pcs');
            const total = Math.round((item.unitPrice + (item.sablonUnitFee || 0)) * pcs);
            return (
              <div key={idx}>
                <div className="font-bold">{item.name}</div>
                <div className="flex justify-between tabular-nums">
                  <span>{item.qty} {item.uom} × {formatRupiah(item.unitPrice + (item.sablonUnitFee || 0), false)}</span>
                  <span>{formatRupiah(total, false)}</span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="space-y-0.5 border-b border-dashed border-black pb-2 mb-2">
          <div className="flex justify-between font-black text-xs"><span>TOTAL</span><span>{formatRupiah(payload.grandTotal, false)}</span></div>
          <div className="flex justify-between"><span>Bayar ({payload.paymentMethod})</span><span>{formatRupiah(payload.paidAmount, false)}</span></div>
          <div className="flex justify-between"><span>Kembali</span><span>{formatRupiah(payload.changeAmount, false)}</span></div>
        </div>
        <div className="text-center flex flex-col items-center gap-1 pt-1">
          <QrCodeSvg value={payload.orderNo} size={56} />
          <div className="font-bold">TERIMA KASIH</div>
        </div>
      </div>
    </div>
  );
}

/* ========================= 4. SURAT JALAN — surat_jalan_563dde72.html ========================= */
export function SuratJalanView({ onBackKasir }: { onBackKasir: () => void }) {
  const { settings } = useHadeStore();
  const payload = useLastPayload();
  return (
    <div className="space-y-3">
      <div className="flex gap-2 no-print">
        <button onClick={onBackKasir} className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer">← Kasir</button>
        <button onClick={() => window.print()} className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"><Printer className="w-4 h-4" /> Cetak Surat Jalan</button>
      </div>
      <div className="print-a4 bg-white text-slate-900 rounded-2xl border border-slate-200 p-6 max-w-4xl mx-auto space-y-4 text-xs">
        <div className="flex justify-between border-b-2 border-slate-900 pb-3">
          <div><div className="text-xl font-black">{settings.companyName}</div><div>{settings.address}</div></div>
          <div className="text-right"><div className="text-2xl font-black">SURAT JALAN</div><div className="font-mono font-bold">{payload.suratJalanNo}</div></div>
        </div>
        <table className="w-full border-collapse border border-slate-300">
          <thead>
            <tr className="bg-slate-100"><th className="p-2 border border-slate-300">No</th><th className="p-2 text-left border border-slate-300">SKU</th><th className="p-2 text-left border border-slate-300">Barang</th><th className="p-2 text-center border border-slate-300">Qty</th><th className="p-2 text-center border border-slate-300">Cek</th></tr>
          </thead>
          <tbody>
            {payload.items.map((item, i) => (
              <tr key={i}><td className="p-2 text-center border border-slate-300">{i + 1}</td><td className="p-2 font-mono text-[10px] border border-slate-300">{item.sku}</td><td className="p-2 border border-slate-300">{item.name}</td><td className="p-2 text-center font-bold border border-slate-300">{item.qty} {item.uom}</td><td className="p-2 text-center border border-slate-300">☐</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ========================= 5. PRE-ORDER, PO & RFC ========================= */
export function PreOrderView({ onBackKasir }: { onBackKasir: () => void }) {
  const { settings } = useHadeStore();
  const payload = useLastPayload();
  const [dpAmount, setDpAmount] = useState(Math.round(payload.grandTotal * 0.5));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 items-center no-print hade-panel-card p-3 rounded-2xl text-xs">
        <button onClick={onBackKasir} className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 font-bold cursor-pointer">← Kasir</button>
        <input type="number" value={dpAmount} onChange={(e) => setDpAmount(Number(e.target.value) || 0)} className="border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1 w-32 bg-white dark:bg-slate-900" />
        <button onClick={() => window.print()} className="ml-auto px-4 py-1.5 rounded-xl bg-blue-600 text-white font-bold cursor-pointer"><Printer className="w-4 h-4 inline mr-1" /> Cetak Pre-Order</button>
      </div>
      <div className="print-a4 bg-white text-slate-900 rounded-2xl border border-slate-200 p-6 max-w-4xl mx-auto text-xs space-y-3">
        <div className="flex justify-between border-b-2 border-amber-500 pb-2">
          <div className="font-black text-lg">{settings.companyName}</div>
          <div className="text-right"><div className="text-xl font-black text-amber-600">PRE-ORDER</div><div className="font-mono">{payload.orderNo}</div></div>
        </div>
        <div>Total: <strong>{formatRupiah(payload.grandTotal)}</strong> · DP: <strong>{formatRupiah(dpAmount)}</strong> · Sisa: <strong>{formatRupiah(Math.max(0, payload.grandTotal - dpAmount))}</strong></div>
      </div>
    </div>
  );
}

export function PurchaseOrderView() {
  const { suppliers, products, settings, showToast } = useHadeStore();
  const [supplierName, setSupplierName] = useState(suppliers[0]?.name || 'Pabrik JS');
  const [poNo] = useState(() => generateDocNumber(settings.poPrefix, 1));
  const [poRows, setPoRows] = useState(products.slice(0, 2).map((p) => ({ sku: p.sku, nama: `${p.name} (${p.size})`, qty: 50, satuan: 'lusin', harga: Math.round(p.price * 0.65 * 12) })));
  const total = poRows.reduce((s, r) => s + r.qty * r.harga, 0);
  return (
    <div className="space-y-3">
      <div className="hade-panel-card rounded-2xl p-3 flex flex-wrap gap-2 items-center text-xs no-print">
        <select value={supplierName} onChange={(e) => setSupplierName(e.target.value)} className="border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-white dark:bg-slate-900 font-semibold">
          {suppliers.map((s) => <option key={s.id}>{s.name}</option>)}
        </select>
        <button onClick={() => setPoRows((p) => [...p, { sku: 'NEW', nama: 'Item Baru', qty: 10, satuan: 'kodi', harga: 15000 }])} className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 font-bold cursor-pointer">+ Baris</button>
        <button onClick={() => { lsSet('po_data', { poNo, supplierName, rows: poRows, total }); showToast('PO disimpan'); }} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">Simpan PO</button>
        <button onClick={() => window.print()} className="ml-auto px-4 py-1.5 rounded-xl bg-blue-600 text-white font-bold cursor-pointer"><Printer className="w-4 h-4 inline mr-1" /> Cetak</button>
      </div>
      <div className="print-a4 bg-white text-slate-900 rounded-2xl border border-slate-200 p-6 max-w-4xl mx-auto text-xs space-y-3">
        <div className="flex justify-between border-b-2 border-slate-900 pb-2">
          <div className="font-black text-lg">{settings.companyName}</div>
          <div className="text-right"><div className="text-xl font-black text-blue-700">PURCHASE ORDER</div><div className="font-mono">{poNo}</div></div>
        </div>
        <table className="w-full border-collapse border border-slate-300">
          <thead><tr className="bg-slate-900 text-white"><th className="p-2 border border-slate-300">SKU</th><th className="p-2 text-left border border-slate-300">Nama</th><th className="p-2 text-center border border-slate-300">Qty</th><th className="p-2 text-right border border-slate-300">Harga</th><th className="p-2 text-right border border-slate-300">Subtotal</th></tr></thead>
          <tbody>
            {poRows.map((r, i) => (
              <tr key={i}><td className="p-2 border border-slate-300 font-mono">{r.sku}</td><td className="p-2 border border-slate-300">{r.nama}</td><td className="p-2 text-center border border-slate-300">{r.qty} {r.satuan}</td><td className="p-2 text-right border border-slate-300 tabular-nums">{formatRupiah(r.harga)}</td><td className="p-2 text-right font-bold border border-slate-300 tabular-nums">{formatRupiah(r.qty * r.harga)}</td></tr>
            ))}
          </tbody>
        </table>
        <div className="text-right font-black text-base">TOTAL PO: {formatRupiah(total)}</div>
      </div>
    </div>
  );
}

export function RfcView() {
  const { settings } = useHadeStore();
  const [tab, setTab] = useState<'form' | 'surat'>('form');
  const [customer, setCustomer] = useState('Toko Berkah Mandiri');
  const [itemText, setItemText] = useState('HBPA 25x35x10 Hitam (50 pcs)');
  const [reason, setReason] = useState('Cacat jahitan');
  const [rfcNo] = useState(() => generateDocNumber(settings.rfcPrefix, 1));
  return (
    <div className="space-y-3">
      <div className="flex gap-2 no-print">
        <button onClick={() => setTab('form')} className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${tab === 'form' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-800 border border-slate-300'}`}>RFC Form</button>
        <button onClick={() => setTab('surat')} className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer ${tab === 'surat' ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-800 border border-slate-300'}`}>RFC Surat</button>
        <button onClick={() => window.print()} className="ml-auto px-4 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"><Printer className="w-4 h-4 inline mr-1" /> Cetak</button>
      </div>
      {tab === 'form' ? (
        <div className="hade-panel-card rounded-2xl p-5 max-w-xl space-y-2.5 text-xs">
          <div className="font-extrabold text-sm flex items-center gap-1.5"><RotateCcw className="w-4 h-4 text-rose-600" /> Return From Customer ({rfcNo})</div>
          <input value={customer} onChange={(e) => setCustomer(e.target.value)} className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-900" />
          <input value={itemText} onChange={(e) => setItemText(e.target.value)} className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-900" />
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 bg-white dark:bg-slate-900" />
          <button onClick={() => setTab('surat')} className="px-4 py-2 rounded-full bg-blue-600 text-white font-bold cursor-pointer">Lihat Surat Retur</button>
        </div>
      ) : (
        <div className="print-a4 bg-white text-slate-900 rounded-2xl border border-slate-200 p-8 max-w-3xl mx-auto text-xs space-y-4">
          <div className="flex justify-between border-b-2 border-slate-900 pb-2"><div className="font-black text-lg">{settings.companyName}</div><div className="font-black text-rose-700">SURAT RETUR ({rfcNo})</div></div>
          <p>Diterima barang retur dari <strong>{customer}</strong>: {itemText} — Alasan: {reason}.</p>
        </div>
      )}
    </div>
  );
}

// Keep unused imports clean
