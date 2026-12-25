export type AppMode = 'storefront' | 'kiosk' | 'wizard' | 'official' | 'erp';

export type StorefrontPage =
  | 'beranda'
  | 'produk'
  | 'detail'
  | 'custom'
  | 'promo'
  | 'tentang'
  | 'kontak';

export type ErpPage =
  | 'dashboard'
  | 'kasir'
  | 'sablon'
  | 'stok_gudang'
  | 'stok_etalase'
  | 'opname'
  | 'pricelist'
  | 'perbandingan'
  | 'member'
  | 'suplier'
  | 'karyawan'
  | 'pengaturan';

export type BagModelCode = 'HBPA' | 'HLS' | 'OVAL' | 'THERMAL' | 'SABLON';

export type MemberLevel = 'Bronze' | 'Silver' | 'Gold' | 'Diamond';

export type SablonStatusCode = 'ML' | 'AD' | 'SD' | 'AC' | 'SDC' | 'PAK' | 'KRM' | 'SLS' | 'RET';

export type PaymentMethod = 'Cash' | 'Transfer' | 'QRIS' | 'Tempo';

export type DeliveryType = 'Ambil di Toko' | 'Kirim ke Alamat';

export interface ColorOption {
  code: string;
  name: string;
  hex: string;
  border?: boolean;
}

export interface SizeOption {
  label: string;
  dim: string;
  widthCm: number;
  heightCm: number;
  gussetCm: number;
  group: 'S' | 'M' | 'L' | 'XL' | 'Jumbo';
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  model: BagModelCode;
  modelLabel: string;
  badgeText: string;
  size: string;
  sizeGroup: 'S' | 'M' | 'L' | 'XL' | 'Jumbo';
  gsm: 55 | 65 | 75;
  color: string;
  colorHex: string;
  price: number;
  promoPrice?: number;
  promoDiscountPct?: number;
  minOrder: number;
  rating: number;
  soldCount: number;
  stockGudang: number;
  stockEtalase: number;
  useCase: ('Food & Kuliner' | 'Retail & Toko' | 'Event & Promosi' | 'Packaging' | 'Sablon Custom')[];
  description: string;
  features: string[];
  isCustom?: boolean;
  isBestseller?: boolean;
  createdAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  sku: string;
  name: string;
  model: BagModelCode;
  size: string;
  gsm: number;
  color: string;
  colorHex: string;
  qty: number;
  unitPrice: number;
  itemDiscountPct?: number;
  orderType: 'Polos' | 'Custom Sablon';
  sablonSides?: number;
  sablonColors?: number;
  sablonUnitFee?: number;
  sablonSku?: string;
  note?: string;
}

export interface Member {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  level: MemberLevel;
  discountPct: number;
  totalSpent: number;
  points: number;
  joinedAt: string;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  city: string;
  category: string;
  terminDays: number;
  balancePayable: number;
  status: 'Aktif' | 'Nonaktif';
}

export interface StockMovement {
  id: string;
  date: string;
  sku: string;
  productName: string;
  type: 'MASUK_GUDANG' | 'PINDAH_ETALASE' | 'OPNAME' | 'PENJUALAN' | 'RETUR_RFC';
  qtyDelta: number;
  note: string;
  actor: string;
}

export interface SablonOrder {
  id: string;
  orderNo: string;
  date: string;
  customerName: string;
  customerPhone: string;
  baseSku: string;
  sablonSku: string;
  model: string;
  ukuran: string;
  warna: string;
  gramasi: string;
  qty: number;
  sides: number;
  inkColors: number;
  inkPalette: string[];
  baseServicePrice: number;
  serviceSubtotal: number;
  bagUnitPrice: number;
  grandTotal: number;
  status: SablonStatusCode;
  deadline: string;
  note?: string;
}

export interface SalesOrder {
  id: string;
  orderNo: string;
  invoiceNo: string;
  suratJalanNo: string;
  date: string;
  customerName: string;
  customerPhone: string;
  memberId?: string;
  deliveryType: DeliveryType;
  shippingAddress?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: 'Lunas' | 'Diproses' | 'Tempo';
  items: CartItem[];
  subtotal: number;
  memberDiscountPct: number;
  memberDiscountAmount: number;
  voucherCode?: string;
  voucherDiscountAmount: number;
  taxRate: number;
  taxAmount: number;
  grandTotal: number;
  estimatedReady: string;
  note?: string;
  source: 'Web' | 'Kiosk' | 'POS';
}

export interface Employee {
  id: string;
  nik: string;
  name: string;
  role: string;
  division: string;
  contractType: 'PKWTT' | 'PKWT' | 'PHL' | 'PKB' | 'PKL' | 'FRL';
  phone: string;
  baseSalary: number;
  allowance: number;
  status: 'Aktif' | 'Cuti';
  joinedAt: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  nik: string;
  name: string;
  clockIn: string;
  clockOut?: string;
  status: 'Hadir' | 'Terlambat' | 'Izin' | 'Alpha';
}

export interface PricelistTier {
  t50: number;
  t100: number;
  t1000: number;
  t10000: number;
  t100000: number;
}

export interface GlobalSettings {
  companyName: string;
  brandName: string;
  tagline: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  npwpStatus: string;
  ppnRate: number;
  ppnInclusive: boolean;
  onlineMarkupPct: number;
  roundingStep: number;
  invPrefix: string;
  sjPrefix: string;
  poPrefix: string;
  rfcPrefix: string;
  sablonPrefix: string;
  memberRules: Record<MemberLevel, { discountPct: number; minSpent: number }>;
  sablonTiers: PricelistTier;
  operatingHours: string;
  holidayInfo: string;
}

export interface FactoryComparisonRow {
  no: number;
  produk: string;
  gsm: number;
  ukuran: string;
  hargaJS: number;
  hargaWC: number;
  cheaper: 'JS' | 'WC';
  diff: number;
}

export interface SpecialPriceRow {
  no: number;
  jenisBarang: string;
  ukuran: string;
  harga: number;
  satuan: 'kodi' | 'lusin';
  qtyPerKoli: string;
}

export interface CodePriceRow {
  kode: string;
  group: 'Oval' | 'LS' | 'BXD' | 'BOX K' | 'TLB';
  hargaPcs: number;
  hargaPack: number;
  satuan: 'kd' | 'ls';
}

export interface ContactMessage {
  id: string;
  date: string;
  name: string;
  contact: string;
  subject: string;
  message: string;
}

export interface VoucherItem {
  code: string;
  title: string;
  subtitle: string;
  discountPct?: number;
  discountAmount?: number;
  minSpend: number;
  claimed?: boolean;
}
