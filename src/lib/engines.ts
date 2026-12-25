import { PricelistTier, SablonStatusCode } from '../types/hade';

/**
 * Format angka ke Rupiah Indonesia tanpa desimal (e.g., Rp 7.500)
 */
export function formatRupiah(value: number, withSpace = true): string {
  const num = Math.round(Number.isFinite(value) ? value : 0);
  const abs = Math.abs(num).toLocaleString('id-ID');
  const prefix = withSpace ? 'Rp ' : 'Rp';
  return num < 0 ? `– ${prefix}${abs}` : `${prefix}${abs}`;
}

/**
 * Konversi satuan UOM sesuai SPEC-02F:
 * 1 LUSIN = 12 PCS, 1 KODI = 20 PCS
 */
export function convertUomToPcs(qty: number, uom: 'pcs' | 'lusin' | 'kodi'): number {
  if (uom === 'lusin') return qty * 12;
  if (uom === 'kodi') return qty * 20;
  return qty;
}

/**
 * Rumus Sablon HADE (sablon_logic.txt & pricelist_sablon.html):
 * 1–49 pcs: t100000 × 2.5
 * 50–99 pcs: t50
 * 100–999 pcs: t100
 * 1.000–9.999 pcs: t1000
 * 10.000–99.999 pcs: t10000
 * >=100.000 pcs: t100000
 */
export function getSablonBasePriceByQty(qty: number, tiers: PricelistTier): { price: number; tierLabel: string } {
  if (qty < 50) {
    return { price: Math.round(tiers.t100000 * 2.5), tierLabel: '1–49 pcs (×2.5 tier tertinggi)' };
  }
  if (qty < 100) {
    return { price: tiers.t50, tierLabel: '50–99 pcs' };
  }
  if (qty < 1000) {
    return { price: tiers.t100, tierLabel: '100–999 pcs' };
  }
  if (qty < 10000) {
    return { price: tiers.t1000, tierLabel: '1.000–9.999 pcs' };
  }
  if (qty < 100000) {
    return { price: tiers.t10000, tierLabel: '10.000–99.999 pcs' };
  }
  return { price: tiers.t100000, tierLabel: '≥100.000 pcs' };
}

/**
 * Hitung total jasa sablon sesuai rumus:
 * SKU Jasa = S{sides}W{colors}-{BASE_SKU}
 * Harga Jasa Efektif / pcs = harga_dasar × S × W
 * Subtotal = Qty × harga_dasar × S × W
 */
export function calculateSablon(
  qty: number,
  sides: number,
  colors: number,
  baseSku: string,
  tiers: PricelistTier
) {
  const safeSides = Math.max(1, Math.min(4, Math.round(sides)));
  const safeColors = Math.max(1, Math.min(6, Math.round(colors)));
  const safeQty = Math.max(1, Math.round(qty));
  const { price: basePrice, tierLabel } = getSablonBasePriceByQty(safeQty, tiers);
  const feePerPcs = basePrice * safeSides * safeColors;
  const subtotal = feePerPcs * safeQty;
  const sablonSku = `S${safeSides}W${safeColors}-${baseSku}`;
  return {
    basePrice,
    tierLabel,
    feePerPcs,
    subtotal,
    sablonSku,
    sides: safeSides,
    colors: safeColors,
  };
}

/**
 * Simulasi harga grosir (Wizard Step 3 — Cek & Simulasi Harga)
 * 50 pcs → diskon member 5% = Rp 7.125/pcs dari base Rp 7.500
 * 100 pcs → harga grosir ~10% lebih hemat
 * 500 pcs → harga grosir ~16.6% lebih hemat
 */
export function simulateUnitPrice(basePrice: number, qty: number, memberDiscountPct = 0): number {
  let volumeDiscount = 0;
  if (qty >= 500) volumeDiscount = 0.1666;
  else if (qty >= 100) volumeDiscount = 0.10;
  const afterVolume = Math.round((basePrice * (1 - volumeDiscount)) / 25) * 25;
  if (qty < 100 && memberDiscountPct > 0) {
    return Math.round((basePrice * (1 - memberDiscountPct / 100)) / 25) * 25;
  }
  return afterVolume;
}

/**
 * Alur status Sablon: ML → AD → SD → AC → SDC → PAK → KRM → SLS → RET
 */
export const SABLON_STATUS_FLOW: { code: SablonStatusCode; label: string; color: string }[] = [
  { code: 'ML', label: 'Menunggu Layout', color: 'bg-slate-100 text-slate-700' },
  { code: 'AD', label: 'Approval Desain', color: 'bg-amber-100 text-amber-800' },
  { code: 'SD', label: 'Siap Dikerjakan', color: 'bg-sky-100 text-sky-800' },
  { code: 'AC', label: 'Antri Cetak', color: 'bg-indigo-100 text-indigo-800' },
  { code: 'SDC', label: 'Sedang Dicetak', color: 'bg-purple-100 text-purple-800' },
  { code: 'PAK', label: 'Packing', color: 'bg-cyan-100 text-cyan-800' },
  { code: 'KRM', label: 'Dikirim', color: 'bg-blue-100 text-blue-800' },
  { code: 'SLS', label: 'Selesai', color: 'bg-emerald-100 text-emerald-800' },
  { code: 'RET', label: 'Retur', color: 'bg-rose-100 text-rose-800' },
];

export function getSablonStatusMeta(code: SablonStatusCode) {
  return SABLON_STATUS_FLOW.find((s) => s.code === code) || SABLON_STATUS_FLOW[0];
}

/**
 * Generator Nomor Dokumen sesuai SPEC-02F:
 * INV-KHI/YYYYMMDD/001, HD-YYMMDD-000568, SJ-KHI/YYYYMMDD/001, dll.
 */
export function generateDocNumber(prefix: string, seq: number, compact = false): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  if (compact) {
    return `${prefix}-${String(y).slice(2)}${m}${d}-${String(seq).padStart(6, '0')}`;
  }
  return `${prefix}/${y}${m}${d}/${String(seq).padStart(3, '0')}`;
}

/**
 * Pembulatan harga sesuai pengaturan global
 */
export function roundPrice(value: number, step = 50): number {
  if (!step || step <= 1) return Math.round(value);
  return Math.round(value / step) * step;
}

/**
 * Hitung PPN (menggunakan rate dari GlobalSettings, tidak pernah hardcode)
 */
export function calculateTax(amount: number, ratePct: number, inclusive = false) {
  if (!ratePct || ratePct <= 0) {
    return { base: amount, tax: 0, total: amount };
  }
  if (inclusive) {
    const base = Math.round(amount / (1 + ratePct / 100));
    return { base, tax: amount - base, total: amount };
  }
  const tax = Math.round(amount * (ratePct / 100));
  return { base: amount, tax, total: amount + tax };
}

/**
 * Terbilang Bahasa Indonesia (clean, bug-free TS implementation)
 */
export function terbilangID(raw: number): string {
  const n = Math.floor(Math.abs(raw));
  if (n === 0) return 'Nol Rupiah';

  const words = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];

  const convert = (num: number): string => {
    if (num < 12) return words[num];
    if (num < 20) return `${words[num - 10]} Belas`;
    if (num < 100) {
      const rem = num % 10;
      return `${words[Math.floor(num / 10)]} Puluh${rem > 0 ? ' ' + words[rem] : ''}`;
    }
    if (num < 200) return `Seratus${num % 100 > 0 ? ' ' + convert(num % 100) : ''}`;
    if (num < 1000) return `${words[Math.floor(num / 100)]} Ratus${num % 100 > 0 ? ' ' + convert(num % 100) : ''}`;
    if (num < 2000) return `Seribu${num % 1000 > 0 ? ' ' + convert(num % 1000) : ''}`;
    if (num < 1_000_000) return `${convert(Math.floor(num / 1000))} Ribu${num % 1000 > 0 ? ' ' + convert(num % 1000) : ''}`;
    if (num < 1_000_000_000) return `${convert(Math.floor(num / 1_000_000))} Juta${num % 1_000_000 > 0 ? ' ' + convert(num % 1_000_000) : ''}`;
    return `${convert(Math.floor(num / 1_000_000_000))} Miliar${num % 1_000_000_000 > 0 ? ' ' + convert(num % 1_000_000_000) : ''}`;
  };

  return `${convert(n).replace(/\s+/g, ' ').trim()} Rupiah`;
}

export function formatIndonesianClock(date: Date): string {
  const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const day = days[date.getDay()];
  const d = date.getDate();
  const mon = months[date.getMonth()];
  const y = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${day}, ${d} ${mon} ${y} · ${hh}:${mm}`;
}
