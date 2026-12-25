import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  FileText,
  Gift,
  Headphones,
  Home,
  Info,
  MessageCircle,
  Minus,
  Palette,
  Pencil,
  Plus,
  Printer,
  ShoppingBag,
  ShoppingCart,
  Store,
  Truck,
  User,
  Utensils,
} from 'lucide-react';
import { HADE_COLORS, HADE_SIZES } from '../../data/seed';
import { useHadeStore } from '../../store/useHadeStore';
import {
  calculateSablon,
  formatRupiah,
  generateDocNumber,
  simulateUnitPrice,
} from '../../lib/engines';
import { BagModelCode, DeliveryType, SalesOrder } from '../../types/hade';
import { HaDeLogo, LeafAccent } from '../HaDeLogo';
import { SpunbondBagIllustration } from '../SpunbondBagIllustration';
import { QrCodeSvg } from '../QrCodeSvg';

interface OrderWizardViewProps {
  initialModel?: BagModelCode;
  initialSize?: string;
  initialColor?: string;
  initialQty?: number;
  initialCustomSablon?: boolean;
  onExit: () => void;
  onOpenCart: () => void;
  onOpenMemberPicker: () => void;
  onOpenSizeGuide: () => void;
  onOpenOrderTracker: () => void;
  onOpenCatalog: () => void;
}

const MODEL_BASE_PRICE: Record<BagModelCode, { label: string; fullName: string; price: number; defaultColor: string }> = {
  HBPA: { label: 'HBPA (Box Press)', fullName: 'Tas Spunbond HBPA', price: 8500, defaultColor: 'Hijau' },
  HLS: { label: 'HLS (Lipat Samping)', fullName: 'Tas Spunbond HLS', price: 7500, defaultColor: 'Hijau' },
  OVAL: { label: 'Oval (D-Cut)', fullName: 'Tas Spunbond Oval', price: 6500, defaultColor: 'Kuning' },
  THERMAL: { label: 'Thermal Bag', fullName: 'Thermal Bag', price: 28500, defaultColor: 'Navy' },
  SABLON: { label: 'Custom Sablon', fullName: 'Tas Spunbond HLS', price: 7500, defaultColor: 'Hijau' },
};

const QUICK_CATEGORIES = [
  { label: 'Semua Produk', icon: ShoppingBag },
  { label: 'Food & Kuliner', icon: Utensils },
  { label: 'Retail & Toko', icon: Store },
  { label: 'Event & Promosi', icon: Gift },
  { label: 'Packaging', icon: FileText },
  { label: 'Sablon Custom', icon: Palette },
];

export function OrderWizardView({
  initialModel = 'HLS',
  initialSize = '25×35×10',
  initialColor = 'Hijau',
  initialQty = 50,
  initialCustomSablon = false,
  onExit,
  onOpenCart,
  onOpenMemberPicker,
  onOpenSizeGuide,
  onOpenOrderTracker,
  onOpenCatalog,
}: OrderWizardViewProps) {
  const { cart, activeMember, settings, orders, addOrder, addSablonOrder, showToast } = useHadeStore();
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(initialCustomSablon ? 2 : 1);
  const [category, setCategory] = useState(initialCustomSablon ? 'Sablon Custom' : 'Semua Produk');
  const [model, setModel] = useState<BagModelCode>(initialModel === 'SABLON' ? 'HLS' : initialModel);
  const [size, setSize] = useState(initialSize);
  const [color, setColor] = useState(() => HADE_COLORS.find((c) => c.name === initialColor) || HADE_COLORS[1]);
  const [showMoreColors, setShowMoreColors] = useState(false);

  // Step 2
  const [orderType, setOrderType] = useState<'Polos' | 'Custom Sablon'>(initialCustomSablon ? 'Custom Sablon' : 'Polos');
  const [qty, setQty] = useState(initialQty);
  const [sablonSides, setSablonSides] = useState(1);
  const [sablonColors, setSablonColors] = useState(1);
  const [note, setNote] = useState('');

  // Step 4
  const [customerName, setCustomerName] = useState(activeMember?.name || 'Budi Setiawan');
  const [customerPhone, setCustomerPhone] = useState(activeMember?.phone || '0812 3456 7890');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('Ambil di Toko');
  const [shippingAddress, setShippingAddress] = useState(activeMember?.address || '');

  // Step 5 (success)
  const [createdOrder, setCreatedOrder] = useState<SalesOrder | null>(null);

  React.useEffect(() => {
    if (activeMember) {
      setCustomerName(activeMember.name);
      setCustomerPhone(activeMember.phone);
      if (!shippingAddress) setShippingAddress(activeMember.address);
    }
  }, [activeMember]);

  const modelMeta = MODEL_BASE_PRICE[model];
  const baseUnitPrice = modelMeta.price;
  const memberDiscPct = activeMember ? activeMember.discountPct : 0;
  const sizeObj = HADE_SIZES.find((s) => s.dim === size) || HADE_SIZES[3];
  const baseSku = `${model}75-${size.replace(/×/g, '')}-${color.code}`;

  const sablonCalc = useMemo(
    () => calculateSablon(qty, sablonSides, sablonColors, baseSku, settings.sablonTiers),
    [qty, sablonSides, sablonColors, baseSku, settings.sablonTiers]
  );

  const bagSubtotal = baseUnitPrice * qty;
  const sablonSubtotal = orderType === 'Custom Sablon' ? sablonCalc.subtotal : 0;
  const grossSubtotal = bagSubtotal + sablonSubtotal;
  const memberDiscAmount = Math.round((grossSubtotal * memberDiscPct) / 100);
  const grandTotal = grossSubtotal - memberDiscAmount;

  const simOptions = [50, 100, 500].map((simQty) => {
    const unit = simulateUnitPrice(baseUnitPrice, simQty, memberDiscPct);
    const sab = orderType === 'Custom Sablon' ? calculateSablon(simQty, sablonSides, sablonColors, baseSku, settings.sablonTiers).subtotal : 0;
    const total = unit * simQty + sab;
    return { qty: simQty, unit: Math.round(total / simQty), total };
  });

  const handleConfirmOrder = () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      showToast('Nama pemesan dan nomor WhatsApp wajib diisi', 'error');
      return;
    }
    const seq = 568 + orders.length;
    const orderNo = generateDocNumber('HD', seq, true);
    const invoiceNo = generateDocNumber(settings.invPrefix, orders.length + 1);
    const suratJalanNo = generateDocNumber(settings.sjPrefix, orders.length + 1);

    const newOrder: SalesOrder = {
      id: `ord-${Date.now()}`,
      orderNo,
      invoiceNo,
      suratJalanNo,
      date: new Date().toISOString(),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      memberId: activeMember?.id,
      deliveryType,
      shippingAddress: deliveryType === 'Kirim ke Alamat' ? shippingAddress : undefined,
      paymentMethod: 'QRIS',
      paymentStatus: 'Diproses',
      items: [
        {
          id: `item-${Date.now()}`,
          productId: `prod-${model.toLowerCase()}-m-${color.code.toLowerCase()}`,
          sku: orderType === 'Custom Sablon' ? sablonCalc.sablonSku : baseSku,
          name: modelMeta.fullName,
          model,
          size: `${sizeObj.label} (${sizeObj.dim.replace(/×/g, ' × ')} cm)`,
          gsm: 75,
          color: color.name,
          colorHex: color.hex,
          qty,
          unitPrice: baseUnitPrice,
          orderType,
          sablonSides: orderType === 'Custom Sablon' ? sablonSides : undefined,
          sablonColors: orderType === 'Custom Sablon' ? sablonColors : undefined,
          sablonUnitFee: orderType === 'Custom Sablon' ? sablonCalc.feePerPcs : undefined,
          sablonSku: orderType === 'Custom Sablon' ? sablonCalc.sablonSku : undefined,
          note: note.trim() || undefined,
        },
      ],
      subtotal: grossSubtotal,
      memberDiscountPct: memberDiscPct,
      memberDiscountAmount: memberDiscAmount,
      voucherDiscountAmount: 0,
      taxRate: 0,
      taxAmount: 0,
      grandTotal,
      estimatedReady: orderType === 'Custom Sablon' ? '2–4 Hari Kerja' : 'Hari ini, 16:00 WIB',
      note: note.trim() || undefined,
      source: 'Kiosk',
    };

    addOrder(newOrder);

    if (orderType === 'Custom Sablon') {
      addSablonOrder({
        id: `sab-${Date.now()}`,
        orderNo: generateDocNumber(`${settings.sablonPrefix}/SBL`, orders.length + 1),
        date: new Date().toISOString().slice(0, 10),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        baseSku,
        sablonSku: sablonCalc.sablonSku,
        model: modelMeta.label,
        ukuran: `${sizeObj.dim.replace(/×/g, ' × ')} cm`,
        warna: color.name,
        gramasi: '75 GSM',
        qty,
        sides: sablonSides,
        inkColors: sablonColors,
        inkPalette: Array.from({ length: sablonColors }).map((_, idx) => (idx === 0 ? '#ffffff' : '#13a10e')),
        baseServicePrice: sablonCalc.basePrice,
        serviceSubtotal: sablonCalc.subtotal,
        bagUnitPrice: baseUnitPrice,
        grandTotal,
        status: 'ML',
        deadline: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
        note: note.trim() || undefined,
      });
    }

    setCreatedOrder(newOrder);
    setStep(5);
  };

  const cartCount = cart.reduce((a, b) => a + b.qty, 0);
  const displayedColors = showMoreColors ? HADE_COLORS : HADE_COLORS.slice(0, 9);

  return (
    <div className="min-h-screen hade-eco-bg flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-emerald-100 no-print">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => (step === 1 || step === 5 ? onExit() : setStep((s) => (s - 1) as typeof step))}
              className="w-9 h-9 rounded-full hover:bg-emerald-50 flex items-center justify-center text-neutral-800 cursor-pointer"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <HaDeLogo size="sm" />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenCart}
              className="relative w-10 h-10 rounded-full bg-hade-800 text-white flex items-center justify-center hover:bg-hade-900 cursor-pointer"
              aria-label="Keranjang"
            >
              <ShoppingCart className="w-4.5 h-4.5" />
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-red-600 text-[10px] font-extrabold flex items-center justify-center px-1">
                {cartCount}
              </span>
            </button>
            <button
              onClick={onExit}
              className="w-10 h-10 rounded-full bg-hade-800 text-white flex items-center justify-center hover:bg-hade-900 cursor-pointer"
              aria-label="Beranda"
            >
              <Home className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* 4-Step Progress Bar */}
        {step <= 4 && (
          <div className="max-w-2xl mx-auto px-4 pb-3 pt-1">
            <div className="flex items-center justify-between relative">
              <div className="absolute left-6 right-6 top-4 h-0.5 bg-neutral-200 -z-0">
                <div
                  className="h-full bg-hade-600 transition-all duration-300"
                  style={{ width: `${((step - 1) / 3) * 100}%` }}
                />
              </div>
              {[
                { num: 1, label: 'Pilih Produk' },
                { num: 2, label: 'Atur Detail' },
                { num: 3, label: 'Cek Harga' },
                { num: 4, label: 'Pesan' },
              ].map((s) => {
                const done = step > s.num;
                const active = step === s.num;
                return (
                  <button
                    key={s.num}
                    onClick={() => s.num < step && setStep(s.num as typeof step)}
                    className={`relative z-10 flex flex-col items-center gap-1 ${s.num < step ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold transition ${
                        done || active
                          ? 'bg-hade-700 text-white shadow-sm'
                          : 'bg-neutral-300 text-neutral-600'
                      }`}
                    >
                      {done ? <Check className="w-4 h-4 stroke-[3]" /> : s.num}
                    </div>
                    <span
                      className={`text-[11px] sm:text-xs ${
                        active ? 'font-extrabold text-neutral-950' : done ? 'font-bold text-hade-800' : 'font-medium text-neutral-500'
                      }`}
                    >
                      {s.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-5 space-y-5 pb-12">
        {/* STEP 1 — PILIH PRODUK */}
        {step === 1 && (
          <>
            <section className="hade-hero-gradient rounded-3xl p-5 sm:p-6 border border-emerald-200 flex items-center justify-between gap-4 relative overflow-hidden">
              <div className="space-y-1.5 z-10">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 leading-tight">
                  Pilih Produk <span className="text-hade-800">HADE</span>
                </h1>
                <p className="text-xs sm:text-sm text-neutral-700 max-w-xs">
                  Pilih model tas spunbond sesuai kebutuhan Anda.
                </p>
              </div>
              <div className="flex items-end -space-x-6 shrink-0">
                <SpunbondBagIllustration model="HLS" colorHex="#f8fafc" printStyle="hade" size="sm" className="w-20 h-20 sm:w-24 sm:h-24" />
                <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" printStyle="hade" size="md" className="w-24 h-24 sm:w-28 sm:h-28 z-10" />
                <SpunbondBagIllustration model="HLS" colorHex="#f5deb3" printStyle="hade" size="sm" className="w-20 h-20 sm:w-24 sm:h-24" />
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-neutral-950">Kategori Produk</h2>
                <button onClick={onOpenCatalog} className="text-xs font-bold text-hade-700 hover:underline cursor-pointer">
                  Lihat Semua →
                </button>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {QUICK_CATEGORIES.map((c) => {
                  const active = category === c.label;
                  return (
                    <button
                      key={c.label}
                      onClick={() => {
                        setCategory(c.label);
                        if (c.label === 'Sablon Custom') setOrderType('Custom Sablon');
                      }}
                      className={`rounded-2xl p-3 flex flex-col items-center justify-center text-center gap-1.5 border-2 transition cursor-pointer ${
                        active
                          ? 'bg-emerald-50 border-hade-600 text-hade-900 shadow-sm'
                          : 'bg-white border-emerald-100 text-neutral-700 hover:border-hade-300'
                      }`}
                    >
                      <c.icon className="w-6 h-6 text-hade-700" />
                      <span className="text-[11px] font-bold leading-tight">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2.5">
              <h2 className="text-sm font-extrabold text-neutral-950">Pilih Model Tas</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    { code: 'HBPA', title: 'HBPA', sub: '(Box Press)', hex: '#13a10e' },
                    { code: 'HLS', title: 'HLS', sub: '(Lipat Samping)', hex: '#e11d27' },
                    { code: 'OVAL', title: 'Oval', sub: '(D-Cut)', hex: '#fde014' },
                    { code: 'THERMAL', title: 'Thermal Bag', sub: '(Insulated)', hex: '#1e3a5f' },
                  ] as const
                ).map((m) => {
                  const active = model === m.code;
                  return (
                    <button
                      key={m.code}
                      onClick={() => setModel(m.code)}
                      className={`relative hade-card rounded-2xl p-3 flex flex-col items-center text-center border-2 transition cursor-pointer ${
                        active ? 'border-hade-600 bg-emerald-50/40 ring-2 ring-hade-200' : 'border-transparent hover:border-hade-300'
                      }`}
                    >
                      {active && (
                        <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-hade-700 text-white flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                      <SpunbondBagIllustration model={m.code} colorHex={m.hex} size="sm" className="w-24 h-24" />
                      <div className="text-sm font-extrabold text-neutral-900 mt-1">{m.title}</div>
                      <div className="text-[11px] text-neutral-500">{m.sub}</div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-neutral-950">
                  Pilih Ukuran <span className="text-xs font-medium text-neutral-500">(Contoh: {model})</span>
                </h2>
                <button onClick={onOpenSizeGuide} className="text-xs font-bold text-hade-700 hover:underline cursor-pointer">
                  Lihat Panduan Ukuran →
                </button>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                {HADE_SIZES.map((s) => {
                  const active = size === s.dim;
                  return (
                    <button
                      key={s.dim}
                      onClick={() => setSize(s.dim)}
                      className={`relative rounded-xl border-2 py-2.5 px-1.5 text-center transition cursor-pointer ${
                        active ? 'border-hade-600 bg-emerald-50 text-hade-900' : 'border-emerald-100 bg-white text-neutral-800 hover:border-hade-300'
                      }`}
                    >
                      {active && (
                        <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-hade-700 text-white flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                      <div className="text-xs font-extrabold">{s.label}</div>
                      <div className="text-[10px] font-medium text-neutral-600 tabular-nums">{s.dim} cm</div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-neutral-950">
                  Pilih Warna: <span className="text-hade-700">{color.name}</span>
                </h2>
                <button
                  onClick={() => setShowMoreColors((v) => !v)}
                  className="text-xs font-bold text-hade-700 hover:underline cursor-pointer"
                >
                  {showMoreColors ? 'Ringkas' : 'Warna Lainnya →'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {displayedColors.map((c) => {
                  const active = color.name === c.name;
                  return (
                    <button
                      key={c.name}
                      onClick={() => setColor(c)}
                      className="flex flex-col items-center gap-1 cursor-pointer"
                    >
                      <div
                        style={{ backgroundColor: c.hex }}
                        className={`w-11 h-11 rounded-xl flex items-center justify-center transition ${
                          c.border ? 'border border-neutral-300' : 'border border-black/10'
                        } ${active ? 'ring-2 ring-hade-600 ring-offset-2 scale-105' : 'hover:scale-105'}`}
                      >
                        {active && (
                          <Check
                            className={`w-4 h-4 stroke-[3] ${
                              c.name === 'Putih' || c.name === 'Kuning' || c.name === 'Krem' ? 'text-hade-800' : 'text-white'
                            }`}
                          />
                        )}
                      </div>
                      <span className={`text-[10px] ${active ? 'font-extrabold text-hade-800' : 'font-medium text-neutral-600'}`}>
                        {c.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <button
              onClick={() => setStep(2)}
              className="hade-btn-primary w-full py-4 rounded-full text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Lanjut Atur Detail</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* STEP 2 — ATUR DETAIL PESANAN */}
        {step === 2 && (
          <>
            <section className="hade-hero-gradient rounded-3xl p-5 border border-emerald-200 flex items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-950">Atur Detail Pesanan</h1>
                <p className="text-xs sm:text-sm text-neutral-700 mt-1">
                  Sesuaikan kebutuhan tas Anda, polos atau dengan sablon custom.
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-2">
                <div className="w-14 h-14 rounded-full hade-spunbond-texture border-2 border-white shadow" />
                <SpunbondBagIllustration model={model} colorHex={color.hex} printStyle="hade" size="sm" />
              </div>
            </section>

            {/* Ringkasan Produk */}
            <section className="hade-card rounded-2xl p-4 space-y-3">
              <div className="text-sm font-extrabold text-neutral-950">Ringkasan Produk</div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="w-20 h-20 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                  <SpunbondBagIllustration model={model} colorHex={color.hex} printStyle={orderType === 'Custom Sablon' ? 'hade' : 'none'} size="sm" />
                </div>
                <div className="flex-1 min-w-[160px] text-xs space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-extrabold text-neutral-950">{modelMeta.fullName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-hade-700 text-white text-[10px] font-bold">75 GSM</span>
                  </div>
                  <div className="text-neutral-600">Ukuran : <strong className="text-neutral-900">{sizeObj.label} ({sizeObj.dim.replace(/×/g, ' × ')} cm)</strong></div>
                  <div className="text-neutral-600">Warna : <strong className="text-neutral-900">{color.name}</strong></div>
                  <div className="text-neutral-600">Model : <strong className="text-neutral-900">{modelMeta.label}</strong></div>
                </div>
                <button
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-hade-600 text-hade-800 text-xs font-bold hover:bg-emerald-50 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Ubah Produk
                </button>
              </div>
            </section>

            {/* Jenis Pesanan */}
            <section className="hade-card rounded-2xl p-4 space-y-3">
              <div className="text-sm font-extrabold text-neutral-950">Jenis Pesanan</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    { val: 'Polos', title: 'Polos', desc: 'Tanpa sablon', icon: ShoppingBag },
                    { val: 'Custom Sablon', title: 'Custom Sablon', desc: 'Dengan desain/logo', icon: Palette },
                  ] as const
                ).map((opt) => {
                  const active = orderType === opt.val;
                  return (
                    <button
                      key={opt.val}
                      onClick={() => {
                        setOrderType(opt.val);
                        if (opt.val === 'Custom Sablon' && qty < 50) setQty(50);
                      }}
                      className={`relative rounded-2xl border-2 p-4 flex items-center gap-3.5 text-left transition cursor-pointer ${
                        active ? 'border-hade-600 bg-emerald-50/70' : 'border-neutral-200 bg-white hover:border-hade-300'
                      }`}
                    >
                      {active && (
                        <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-hade-700 text-white flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                      <div className="w-11 h-11 rounded-xl bg-emerald-100 text-hade-700 flex items-center justify-center shrink-0">
                        <opt.icon className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="text-sm font-extrabold text-neutral-950">{opt.title}</div>
                        <div className="text-xs text-neutral-500">{opt.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Sablon Tier Calculator */}
              {orderType === 'Custom Sablon' && (
                <div className="mt-2 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-extrabold text-hade-900">Kalkulator Jasa Sablon Otomatis</div>
                    <span className="font-mono text-[11px] font-bold bg-white border border-emerald-200 px-2.5 py-0.5 rounded-lg text-hade-800">
                      SKU: {sablonCalc.sablonSku}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-neutral-700">Jumlah Sisi (1–4)</label>
                      <div className="grid grid-cols-4 gap-1.5 mt-1">
                        {[1, 2, 3, 4].map((s) => (
                          <button
                            key={s}
                            onClick={() => setSablonSides(s)}
                            className={`py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                              sablonSides === s ? 'bg-hade-700 text-white border-hade-700' : 'bg-white text-neutral-700 border-emerald-200'
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-neutral-700">Jumlah Warna Tinta</label>
                      <div className="grid grid-cols-4 gap-1.5 mt-1">
                        {[1, 2, 3, 4].map((w) => (
                          <button
                            key={w}
                            onClick={() => setSablonColors(w)}
                            className={`py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                              sablonColors === w ? 'bg-hade-700 text-white border-hade-700' : 'bg-white text-neutral-700 border-emerald-200'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-emerald-200">
                    <span className="text-neutral-700">
                      Tier <strong>{sablonCalc.tierLabel}</strong>: {formatRupiah(sablonCalc.basePrice)} × {sablonSides} sisi × {sablonColors} warna ={' '}
                      <strong className="text-hade-900">{formatRupiah(sablonCalc.feePerPcs)}/pcs</strong>
                    </span>
                    <span className="font-extrabold text-hade-900 tabular-nums">
                      Subtotal Jasa: {formatRupiah(sablonCalc.subtotal)}
                    </span>
                  </div>
                </div>
              )}
            </section>

            {/* Jumlah Pesanan */}
            <section className="hade-card rounded-2xl p-4 space-y-3">
              <div className="text-sm font-extrabold text-neutral-950">Jumlah Pesanan</div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center rounded-xl border border-neutral-200 bg-white overflow-hidden">
                  <button
                    onClick={() => setQty((q) => Math.max(1, q - 10))}
                    className="w-10 h-10 flex items-center justify-center hover:bg-emerald-50 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                    className="w-16 text-center text-sm font-extrabold tabular-nums focus:outline-none"
                  />
                  <button
                    onClick={() => setQty((q) => q + 10)}
                    className="w-10 h-10 flex items-center justify-center hover:bg-emerald-50 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                {[
                  { val: 12, label: '12 pcs', sub: '(Lusin)' },
                  { val: 20, label: '20 pcs', sub: '(Kodi)' },
                  { val: 50, label: '50 pcs', sub: '' },
                  { val: 100, label: '100 pcs', sub: '' },
                  { val: 500, label: '500+ pcs', sub: '' },
                ].map((qOpt) => (
                  <button
                    key={qOpt.val}
                    onClick={() => setQty(qOpt.val)}
                    className={`px-3 py-2 rounded-xl border text-xs font-extrabold leading-tight cursor-pointer transition ${
                      qty === qOpt.val
                        ? 'border-hade-600 bg-emerald-50 text-hade-900'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:border-hade-300'
                    }`}
                  >
                    <div>{qOpt.label}</div>
                    {qOpt.sub && <div className="text-[10px] font-medium text-neutral-500">{qOpt.sub}</div>}
                  </button>
                ))}
              </div>
            </section>

            {/* Catatan */}
            <section className="hade-card rounded-2xl p-4 space-y-2">
              <div className="text-sm font-extrabold text-neutral-950">
                Catatan <span className="text-xs font-normal text-neutral-500">(Opsional)</span>
              </div>
              <textarea
                maxLength={200}
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: warna campur, logo dikirim via WhatsApp, dll."
                className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-hade-500 resize-none"
              />
              <div className="text-right text-[11px] text-neutral-400 tabular-nums">{note.length} / 200</div>
            </section>

            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-amber-900 font-semibold">
              <Info className="w-5 h-5 text-amber-600 shrink-0" />
              <span>Minimum order untuk pesanan sablon: <strong>50 pcs</strong></span>
            </div>

            <button
              onClick={() => setStep(3)}
              className="hade-btn-primary w-full py-4 rounded-full text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Lihat Simulasi Harga</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* STEP 3 — CEK & SIMULASI HARGA */}
        {step === 3 && (
          <>
            <section className="hade-hero-gradient rounded-3xl p-5 border border-emerald-200 flex items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-950">Cek & Simulasi Harga</h1>
                <p className="text-xs sm:text-sm text-neutral-700 mt-1">
                  Berikut rincian dan estimasi biaya pesanan Anda.
                </p>
              </div>
              <LeafAccent className="w-16 h-10 hidden sm:block" />
            </section>

            <section className="hade-card rounded-2xl p-4 flex flex-wrap items-center gap-4">
              <div className="w-20 h-20 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                <SpunbondBagIllustration model={model} colorHex={color.hex} printStyle="hade" size="sm" />
              </div>
              <div className="flex-1 min-w-[160px] text-xs space-y-1">
                <div className="text-sm font-extrabold text-neutral-950">Detail Produk</div>
                <div>Produk : <strong>{modelMeta.fullName}</strong> <span className="ml-1 px-2 py-0.5 rounded-full bg-hade-700 text-white text-[10px] font-bold">75 GSM</span></div>
                <div>Ukuran : <strong>{sizeObj.label} ({sizeObj.dim.replace(/×/g, ' × ')} cm)</strong></div>
                <div>Warna : <strong>{color.name}</strong></div>
                <div>Jenis : <strong>{orderType === 'Custom Sablon' ? `Custom Sablon (${sablonSides} sisi, ${sablonColors} warna)` : 'Polos (Tanpa Sablon)'}</strong></div>
                <div>Jumlah : <strong>{qty.toLocaleString('id-ID')} pcs</strong></div>
              </div>
              <button
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-hade-600 text-hade-800 text-xs font-bold hover:bg-emerald-50 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Ubah Detail
              </button>
            </section>

            <section className="hade-card rounded-2xl p-5 space-y-3">
              <h2 className="text-base font-extrabold text-neutral-950">Rincian Harga</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-neutral-600">Harga Satuan</span>
                  <span className="font-bold tabular-nums">{formatRupiah(baseUnitPrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Jumlah</span>
                  <span className="font-bold tabular-nums">{qty.toLocaleString('id-ID')} pcs</span>
                </div>
                {orderType === 'Custom Sablon' && (
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Jasa Sablon ({formatRupiah(sablonCalc.feePerPcs)}/pcs)</span>
                    <span className="font-bold tabular-nums">{formatRupiah(sablonSubtotal)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 border-t border-emerald-50">
                  <span className="text-neutral-600">Subtotal</span>
                  <span className="font-bold tabular-nums">{formatRupiah(grossSubtotal)}</span>
                </div>
                {memberDiscAmount > 0 && (
                  <div className="flex justify-between text-hade-700 font-bold">
                    <span>Diskon Member ({memberDiscPct}%)</span>
                    <span className="tabular-nums">{formatRupiah(-memberDiscAmount)}</span>
                  </div>
                )}
                <div className="rounded-xl bg-emerald-100/80 px-4 py-3 flex items-center justify-between mt-2">
                  <span className="text-base font-extrabold text-neutral-950">Total Pembayaran</span>
                  <span className="text-xl sm:text-2xl font-extrabold text-hade-900 tabular-nums">
                    {formatRupiah(grandTotal)}
                  </span>
                </div>
              </div>
            </section>

            {/* Lebih Hemat banner */}
            <section className="rounded-2xl bg-gradient-to-r from-amber-50 to-emerald-50 border border-emerald-200 px-5 py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-hade-700 text-white flex items-center justify-center shrink-0">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-neutral-950">Lebih Hemat!</div>
                  <div className="text-xs text-neutral-700">Dapatkan harga khusus untuk pembelian ≥ 100 pcs.</div>
                </div>
              </div>
              <SpunbondBagIllustration model={model} colorHex={color.hex} printStyle="hade" size="xs" className="hidden sm:block" />
            </section>

            {/* Simulasi Harga Lainnya */}
            <section className="space-y-2.5">
              <h2 className="text-sm font-extrabold text-neutral-950">Simulasi Harga Lainnya</h2>
              <div className="grid grid-cols-3 gap-3">
                {simOptions.map((opt) => {
                  const active = qty === opt.qty;
                  return (
                    <button
                      key={opt.qty}
                      onClick={() => setQty(opt.qty)}
                      className={`relative rounded-2xl border-2 p-3.5 text-center transition cursor-pointer ${
                        active ? 'border-hade-600 bg-emerald-50/70' : 'border-emerald-100 bg-white hover:border-hade-300'
                      }`}
                    >
                      {active && (
                        <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-hade-700 text-white flex items-center justify-center">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                      <div className="text-sm font-extrabold text-neutral-950">{opt.qty} pcs</div>
                      <div className="text-[11px] text-neutral-500 tabular-nums mt-0.5">{formatRupiah(opt.unit)} / pcs</div>
                      <div className="text-xs sm:text-sm font-extrabold text-hade-900 tabular-nums mt-1">
                        {formatRupiah(opt.total)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={() => setStep(2)}
                className="px-6 py-3.5 rounded-full bg-white border-2 border-hade-600 text-hade-800 font-extrabold text-sm hover:bg-emerald-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Kembali
              </button>
              <button
                onClick={() => setStep(4)}
                className="flex-1 hade-btn-primary py-3.5 rounded-full text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Lanjut Buat Pesanan</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </>
        )}

        {/* STEP 4 — KONFIRMASI PESANAN */}
        {step === 4 && (
          <>
            <section className="hade-hero-gradient rounded-3xl p-5 border border-emerald-200 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-2xl sm:text-3xl font-extrabold text-neutral-950">
                  <ClipboardCheck className="w-7 h-7 text-hade-700" />
                  Konfirmasi Pesanan
                </div>
                <p className="text-xs sm:text-sm text-neutral-700">
                  Periksa kembali detail pesanan Anda sebelum diproses.
                </p>
              </div>
              <LeafAccent className="w-16 h-10 hidden sm:block" />
            </section>

            <section className="hade-card rounded-2xl p-4 flex flex-wrap items-center gap-4">
              <div className="w-20 h-20 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                <SpunbondBagIllustration model={model} colorHex={color.hex} printStyle="hade" size="sm" />
              </div>
              <div className="flex-1 min-w-[160px] text-xs space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-extrabold text-neutral-950">{modelMeta.fullName}</span>
                  <span className="px-2 py-0.5 rounded-full bg-hade-700 text-white text-[10px] font-bold">75 GSM</span>
                </div>
                <div>Ukuran : <strong>{sizeObj.label} ({sizeObj.dim.replace(/×/g, ' × ')} cm)</strong></div>
                <div>Warna : <strong>{color.name}</strong></div>
                <div>Jenis : <strong>{orderType === 'Custom Sablon' ? `Custom Sablon (${sablonCalc.sablonSku})` : 'Polos (Tanpa Sablon)'}</strong></div>
                <div>Jumlah : <strong>{qty.toLocaleString('id-ID')} pcs</strong></div>
              </div>
              <button
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-hade-600 text-hade-800 text-xs font-bold hover:bg-emerald-50 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Ubah Pesanan
              </button>
            </section>

            <section className="hade-card rounded-2xl p-5 space-y-2.5 text-sm">
              <div className="text-base font-extrabold text-neutral-950 pb-1">Rincian Pembayaran</div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Harga Satuan</span>
                <span className="font-bold tabular-nums">{formatRupiah(baseUnitPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Subtotal ({qty} pcs)</span>
                <span className="font-bold tabular-nums">{formatRupiah(grossSubtotal)}</span>
              </div>
              {memberDiscAmount > 0 && (
                <div className="flex justify-between text-hade-700 font-bold">
                  <span>Diskon Member ({memberDiscPct}%)</span>
                  <span className="tabular-nums">{formatRupiah(-memberDiscAmount)}</span>
                </div>
              )}
              <div className="rounded-xl bg-emerald-100/80 px-4 py-3 flex items-center justify-between mt-1">
                <span className="text-base font-extrabold text-neutral-950">Total Pembayaran</span>
                <span className="text-xl font-extrabold text-hade-900 tabular-nums">{formatRupiah(grandTotal)}</span>
              </div>
            </section>

            <section className="hade-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-base font-extrabold text-neutral-950">
                  <User className="w-5 h-5 text-hade-700" />
                  Data Pemesan
                </div>
                <button
                  onClick={onOpenMemberPicker}
                  className="text-xs font-extrabold text-hade-700 hover:underline cursor-pointer"
                >
                  Pilih dari Member →
                </button>
              </div>

              <div className="space-y-3 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <label className="sm:col-span-4 text-xs font-bold text-neutral-700 bg-emerald-50/70 px-3 py-2 rounded-xl">
                    Nama Pemesan
                  </label>
                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="sm:col-span-8 rounded-xl border border-neutral-200 px-3.5 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-hade-500"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <label className="sm:col-span-4 text-xs font-bold text-neutral-700 bg-emerald-50/70 px-3 py-2 rounded-xl">
                    No. WhatsApp
                  </label>
                  <input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="sm:col-span-8 rounded-xl border border-neutral-200 px-3.5 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-hade-500"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <label className="sm:col-span-4 text-xs font-bold text-neutral-700 bg-emerald-50/70 px-3 py-2 rounded-xl">
                    Tipe Pengambilan
                  </label>
                  <div className="sm:col-span-8 grid grid-cols-2 gap-2">
                    {(['Ambil di Toko', 'Kirim ke Alamat'] as const).map((dt) => {
                      const active = deliveryType === dt;
                      return (
                        <button
                          key={dt}
                          onClick={() => setDeliveryType(dt)}
                          className={`relative py-2.5 px-3 rounded-xl border-2 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                            active ? 'border-hade-600 bg-emerald-50 text-hade-900' : 'border-neutral-200 bg-white text-neutral-700'
                          }`}
                        >
                          {active && (
                            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-hade-700 text-white flex items-center justify-center">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                          {dt === 'Ambil di Toko' ? <Store className="w-4 h-4" /> : <Truck className="w-4 h-4" />}
                          <span>{dt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {deliveryType === 'Kirim ke Alamat' && (
                  <textarea
                    rows={2}
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Masukkan alamat lengkap pengiriman..."
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-hade-500 resize-none"
                  />
                )}
              </div>
            </section>

            {/* Estimasi Siap */}
            <section className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Calendar className="w-7 h-7 text-hade-700 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-neutral-600">Estimasi Siap</div>
                  <div className="text-base font-extrabold text-hade-900">
                    {orderType === 'Custom Sablon' ? '2–4 Hari Kerja' : 'Hari ini, 16:00 WIB'}
                  </div>
                  <div className="text-[11px] text-neutral-600">
                    {orderType === 'Custom Sablon' ? '(tergantung antrian cetak)' : '(± 3–6 jam)'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-neutral-600 max-w-[230px]">
                <Info className="w-4 h-4 text-hade-700 shrink-0" />
                <span>Estimasi menyesuaikan ketersediaan stok & antrian produksi.</span>
              </div>
            </section>

            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={() => setStep(3)}
                className="px-6 py-3.5 rounded-full bg-white border-2 border-hade-600 text-hade-800 font-extrabold text-sm hover:bg-emerald-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Kembali
              </button>
              <button
                onClick={handleConfirmOrder}
                className="flex-1 hade-btn-primary py-3.5 rounded-full text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>Buat Pesanan Sekarang</span>
              </button>
            </div>
          </>
        )}

        {/* STEP 5 — PESANAN BERHASIL (with QR Code) */}
        {step === 5 && createdOrder && (
          <div className="space-y-4">
            <section className="hade-hero-gradient rounded-3xl p-6 border border-emerald-200 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="w-12 h-12 rounded-full bg-hade-700 text-white flex items-center justify-center shadow-md">
                  <Check className="w-7 h-7 stroke-[3]" />
                </div>
                <h1 className="text-3xl font-extrabold text-neutral-950">Pesanan Berhasil!</h1>
                <p className="text-xs sm:text-sm text-neutral-700 max-w-xs">
                  Terima kasih! Pesanan Anda sudah kami terima dan sedang diproses.
                </p>
              </div>
              <div className="flex items-end -space-x-6">
                <SpunbondBagIllustration model="HLS" colorHex="#f8fafc" printStyle="hade" size="sm" />
                <SpunbondBagIllustration model="HBPA" colorHex="#13a10e" printStyle="hade" size="md" className="z-10" />
                <SpunbondBagIllustration model="HLS" colorHex="#f5deb3" printStyle="hade" size="sm" />
              </div>
            </section>

            {/* Nomor & Status */}
            <section className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-7 bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-neutral-600">Nomor Pesanan</div>
                  <div className="text-xl font-extrabold font-mono text-neutral-950 tracking-tight">
                    {createdOrder.orderNo}
                  </div>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(createdOrder.orderNo);
                    showToast('Nomor pesanan disalin!');
                  }}
                  className="p-2.5 rounded-xl bg-white border border-emerald-200 text-hade-800 hover:bg-emerald-100 cursor-pointer"
                  aria-label="Salin nomor pesanan"
                >
                  <Copy className="w-5 h-5" />
                </button>
              </div>
              <div className="sm:col-span-5 bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-neutral-600">Status Pesanan</div>
                  <div className="text-lg font-extrabold text-amber-800">{createdOrder.paymentStatus}</div>
                </div>
              </div>
            </section>

            {/* Detail + QR */}
            <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8 space-y-4">
                <div className="hade-card rounded-2xl p-4 flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
                    <SpunbondBagIllustration
                      model={createdOrder.items[0].model}
                      colorHex={createdOrder.items[0].colorHex}
                      printStyle="hade"
                      size="sm"
                    />
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-extrabold text-sm text-neutral-950">
                      {createdOrder.items[0].name}{' '}
                      <span className="ml-1 px-2 py-0.5 rounded-full bg-hade-700 text-white text-[10px]">75 GSM</span>
                    </div>
                    <div>Ukuran : <strong>{createdOrder.items[0].size}</strong></div>
                    <div>Warna : <strong>{createdOrder.items[0].color}</strong></div>
                    <div>Jenis : <strong>{createdOrder.items[0].orderType}</strong></div>
                    <div>Jumlah : <strong>{createdOrder.items[0].qty} pcs</strong></div>
                  </div>
                </div>

                <div className="hade-card rounded-2xl p-4 space-y-2 text-sm">
                  <div className="font-extrabold text-neutral-950">Rincian Pembayaran</div>
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Subtotal ({createdOrder.items[0].qty} pcs)</span>
                    <span className="font-bold tabular-nums">{formatRupiah(createdOrder.subtotal)}</span>
                  </div>
                  {createdOrder.memberDiscountAmount > 0 && (
                    <div className="flex justify-between text-hade-700 font-bold">
                      <span>Diskon Member ({createdOrder.memberDiscountPct}%)</span>
                      <span className="tabular-nums">{formatRupiah(-createdOrder.memberDiscountAmount)}</span>
                    </div>
                  )}
                  <div className="rounded-xl bg-emerald-100/80 px-3.5 py-2.5 flex justify-between font-extrabold text-neutral-950">
                    <span>Total Pembayaran</span>
                    <span className="text-lg text-hade-900 tabular-nums">{formatRupiah(createdOrder.grandTotal)}</span>
                  </div>
                </div>
              </div>

              <div className="md:col-span-4 hade-card rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-2">
                <QrCodeSvg value={`HADE:${createdOrder.orderNo}:${createdOrder.grandTotal}`} size={146} showCenterLogo />
                <div className="text-sm font-extrabold text-neutral-950 mt-1">QR Pesanan</div>
                <p className="text-[11px] text-neutral-500">Tunjukkan kode ini saat pengambilan di toko.</p>
              </div>
            </section>

            {/* Pickup info */}
            <section className="hade-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="flex items-start gap-3">
                <Store className="w-6 h-6 text-hade-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-extrabold text-neutral-950">Pengambilan Pesanan</div>
                  <div className="text-xs font-bold text-neutral-800">{createdOrder.deliveryType}</div>
                  <div className="text-[11px] text-neutral-500">{settings.address}</div>
                </div>
              </div>
              <div className="flex items-start gap-3 sm:border-l sm:border-emerald-100 sm:pl-4">
                <Calendar className="w-6 h-6 text-hade-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-neutral-600">Estimasi Siap</div>
                  <div className="text-base font-extrabold text-hade-900">{createdOrder.estimatedReady}</div>
                </div>
              </div>
            </section>

            {/* Actions */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 no-print">
              <button
                onClick={() => {
                  const summary = `Pesanan ${createdOrder.orderNo}\n${createdOrder.items[0].name} (${createdOrder.items[0].qty} pcs)\nTotal: ${formatRupiah(createdOrder.grandTotal)}`;
                  navigator.clipboard?.writeText(summary);
                  showToast('Ringkasan WhatsApp disalin ke clipboard!');
                }}
                className="py-3 rounded-2xl bg-emerald-100 border border-emerald-300 text-hade-900 text-xs font-extrabold inline-flex items-center justify-center gap-2 hover:bg-emerald-200 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" /> Kirim ke WhatsApp
              </button>
              <button
                onClick={() => window.print()}
                className="py-3 rounded-2xl bg-emerald-100 border border-emerald-300 text-hade-900 text-xs font-extrabold inline-flex items-center justify-center gap-2 hover:bg-emerald-200 cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Cetak Bukti Pesanan
              </button>
              <button
                onClick={() => {
                  window.print();
                  showToast('Pilih "Save as PDF" pada dialog cetak', 'info');
                }}
                className="py-3 rounded-2xl bg-emerald-100 border border-emerald-300 text-hade-900 text-xs font-extrabold inline-flex items-center justify-center gap-2 hover:bg-emerald-200 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Unduh PDF
              </button>
            </section>

            {/* Lanjutkan Belanja */}
            <section className="hade-card rounded-2xl p-4 space-y-3 no-print">
              <div className="text-sm font-extrabold text-neutral-950">Lanjutkan Belanja</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { icon: ShoppingBag, label: 'Produk Lainnya', onClick: onOpenCatalog },
                  { icon: Plus, label: 'Buat Pesanan Baru', onClick: () => setStep(1) },
                  { icon: FileText, label: 'Cek Status Pesanan', onClick: onOpenOrderTracker },
                  { icon: Headphones, label: 'Hubungi CS', onClick: () => showToast(`Hubungi WA: ${settings.whatsapp}`, 'info') },
                ].map((act) => (
                  <button
                    key={act.label}
                    onClick={act.onClick}
                    className="rounded-xl border border-emerald-100 bg-emerald-50/40 hover:bg-emerald-100 p-3 flex flex-col items-center gap-1.5 text-[11px] font-bold text-neutral-800 cursor-pointer"
                  >
                    <act.icon className="w-5 h-5 text-hade-700" />
                    {act.label}
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
