/**
 * Canonical localStorage helpers matching HADE legacy .html keys
 * so React modules and original HTML preview sheets stay interoperable.
 */

export function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function lsSet<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function lsGetRaw(key: string, fallback = ''): string {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export function lsSetRaw(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

export function exportCsvFile(filename: string, headers: string[], rows: (string | number | undefined)[][]): void {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Exact 20-color palette from Pricelist_offline_967e2207.html
 */
export const PRICELIST_20_COLORS = [
  { label: 'MERAH', bg: '#ff0f0f', fg: '#ffffff' },
  { label: 'MARUN', bg: '#6f0c0c', fg: '#ffffff' },
  { label: 'PINK', bg: '#ff8eb6', fg: '#000000' },
  { label: 'MAGENTA', bg: '#ff2aa6', fg: '#ffffff' },
  { label: 'UNGU', bg: '#7d3cff', fg: '#ffffff' },
  { label: 'HITAM', bg: '#0b0b0b', fg: '#ffffff' },
  { label: 'ABU-ABU', bg: '#7a7d80', fg: '#ffffff' },
  { label: 'PUTIH', bg: '#ececec', fg: '#000000' },
  { label: 'KREM', bg: '#fff4c6', fg: '#000000' },
  { label: 'COKELAT', bg: '#7d3f00', fg: '#ffffff' },
  { label: 'HIJAU TUA', bg: '#147517', fg: '#ffffff' },
  { label: 'HIJAU MUDA', bg: '#22ff22', fg: '#000000' },
  { label: 'TOSCA', bg: '#1abc9c', fg: '#000000' },
  { label: 'KUNING', bg: '#ffe800', fg: '#000000' },
  { label: 'ORANGE', bg: '#ff7f00', fg: '#000000' },
  { label: 'BIRU TUA', bg: '#0032ff', fg: '#ffffff' },
  { label: 'BIRU MUDA', bg: '#9dd7ff', fg: '#000000' },
  { label: 'BIRU POCARI', bg: '#2b77ea', fg: '#ffffff' },
  { label: 'BIRU NAVY', bg: '#0b2239', fg: '#ffffff' },
  {
    label: 'MIX',
    bg: 'linear-gradient(90deg,#ff0f0f 0%,#ffe800 20%,#22ff22 40%,#0032ff 60%,#ff2aa6 80%,#0b0b0b 100%)',
    fg: '#000000',
  },
];

export interface KasirPrintPayload {
  orderNo: string;
  invoiceNo: string;
  suratJalanNo: string;
  date: string;
  time: string;
  cashier: string;
  customerType: 'UMUM' | 'MEMBER' | 'DROPSHIP';
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  dropshipSender?: string;
  dropshipPhone?: string;
  memberLevel?: string;
  memberDiscountPct: number;
  voucherCode?: string;
  voucherDiscountAmount: number;
  deliveryType: 'Ambil di Toko' | 'Kirim ke Alamat';
  shippingCost: number;
  courierName?: string;
  paymentMethod: 'Cash' | 'Transfer' | 'QRIS' | 'Tempo';
  paidAmount: number;
  changeAmount: number;
  dueDate?: string;
  dpAmount?: number;
  items: {
    sku: string;
    name: string;
    model: string;
    size: string;
    color: string;
    gsm: number;
    qty: number;
    uom: string;
    unitPrice: number;
    discountPct: number;
    orderType: 'Polos' | 'Custom Sablon';
    sablonSku?: string;
    sablonSides?: number;
    sablonColors?: number;
    sablonUnitFee?: number;
    note?: string;
  }[];
  subtotal: number;
  memberDiscountAmount: number;
  ppnRate: number;
  ppnAmount: number;
  grandTotal: number;
  note?: string;
}

export interface SlipContextData {
  periode: string;
  nik: string;
  name: string;
  role: string;
  division: string;
  contractType: string;
  gajiPokok: number;
  tunjanganTetap: number;
  tunjanganTidakTetap: number;
  lembur: number;
  borongan: number;
  komisi: number;
  thr: number;
  bpjsPerusahaan: number;
  bpjsKaryawan: number;
  kasbon: number;
  potonganLain: number;
  pph21: number;
  totalPendapatan: number;
  totalPotongan: number;
  gajiBersih: number;
  bankInfo?: string;
}
