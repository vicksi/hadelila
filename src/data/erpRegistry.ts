export type ErpGroupId =
  | 'utama'
  | 'kasir_dok'
  | 'sablon'
  | 'gudang_produk'
  | 'pricelist'
  | 'mitra_ap'
  | 'hr_data'
  | 'payroll'
  | 'kontrak'
  | 'sistem';

export interface ErpHtmlRef {
  file: string;
  label: string;
  isPrimary?: boolean;
}

export interface ErpModuleDef {
  id: string;
  label: string;
  shortLabel?: string;
  group: ErpGroupId;
  description: string;
  htmlRefs: ErpHtmlRef[];
  storageKeys?: string[];
}

export const ERP_GROUPS: { id: ErpGroupId; label: string }[] = [
  { id: 'utama', label: 'Utama' },
  { id: 'kasir_dok', label: 'Kasir & Dokumen' },
  { id: 'sablon', label: 'Sablon & Produksi' },
  { id: 'gudang_produk', label: 'Gudang & Produk' },
  { id: 'pricelist', label: 'Pricelist & Banding' },
  { id: 'mitra_ap', label: 'Member, Suplier & AP' },
  { id: 'hr_data', label: 'HR & Karyawan' },
  { id: 'payroll', label: 'Payroll & Gaji' },
  { id: 'kontrak', label: 'Kontrak Kerja' },
  { id: 'sistem', label: 'Pengaturan & Roadmap' },
];

/**
 * Deduplicated registry mapping every consolidated ERP module to its exact
 * untouched original .html file(s) inside /public/assets/aistudio/
 * Total unique .html files mapped: 67/67.
 */
export const ERP_MODULES: ErpModuleDef[] = [
  {
    id: 'dashboard',
    label: 'Dashboard HaDe Panel',
    shortLabel: 'Dashboard',
    group: 'utama',
    description: 'Ringkasan kontrak, absensi hari ini, produksi sablon, dan pintasan ERP.',
    htmlRefs: [
      { file: 'dashboard_d7ad4db4.html', label: 'dashboard.html (HaDe Panel - Terbaru)', isPrimary: true },
      { file: 'dashboard_2164aec1.html', label: 'dashboard.html (Toko - Lama)' },
    ],
    storageKeys: ['hadeTheme', 'karyawan', 'data_absensi'],
  },
  // Kasir & Dokumen
  {
    id: 'kasir',
    label: 'Kasir (POS)',
    group: 'kasir_dok',
    description: 'Point of Sale lengkap dengan impor pricelist, batch sablon, member, voucher, draft & cetak.',
    htmlRefs: [{ file: 'kasir_a60ebf5c.html', label: 'kasir.html', isPrimary: true }],
    storageKeys: ['kasir_print_payload', 'pls_harga', 'pricelist_active_id', 'memberList', 'print_options'],
  },
  {
    id: 'invoice',
    label: 'Invoice A4',
    group: 'kasir_dok',
    description: 'Dokumen Invoice A4 siap cetak dengan terbilang otomatis & rincian pajak.',
    htmlRefs: [{ file: 'invoice_628d44a2.html', label: 'invoice.html', isPrimary: true }],
    storageKeys: ['kasir_print_payload', 'pengaturan'],
  },
  {
    id: 'struk',
    label: 'Struk 58mm',
    group: 'kasir_dok',
    description: 'Struk kasir thermal 58mm otomatis membaca transaksi terakhir.',
    htmlRefs: [{ file: 'struk_34f9c4e9.html', label: 'struk.html', isPrimary: true }],
    storageKeys: ['kasir_print_payload', 'kasir_auto_print_struk'],
  },
  {
    id: 'surat_jalan',
    label: 'Surat Jalan',
    group: 'kasir_dok',
    description: 'Surat jalan pengiriman barang tanpa harga untuk logistik & kurir.',
    htmlRefs: [{ file: 'surat_jalan_563dde72.html', label: 'surat_jalan.html', isPrimary: true }],
    storageKeys: ['kasir_print_payload', 'kasir_auto_print_sj'],
  },
  {
    id: 'pre_order',
    label: 'Pre-Order Customer',
    group: 'kasir_dok',
    description: 'Dokumen Pre-Order pelanggan beserta DP, jatuh tempo & estimasi selesai.',
    htmlRefs: [{ file: 'pre_order_8655840a.html', label: 'pre_order.html', isPrimary: true }],
    storageKeys: ['kasir_print_payload', 'preorder_prefs'],
  },
  {
    id: 'purchase_order',
    label: 'Purchase Order (PO)',
    group: 'kasir_dok',
    description: 'Form Purchase Order pembelian barang ke pabrik/suplier.',
    htmlRefs: [{ file: 'purchase_order_0b65ebd3.html', label: 'purchase_order.html', isPrimary: true }],
    storageKeys: ['po_data', 'po_prefs'],
  },
  {
    id: 'rfc',
    label: 'RFC Form & Surat Retur',
    shortLabel: 'RFC / Retur',
    group: 'kasir_dok',
    description: 'Form Return From Customer (RFC) & Surat Bukti Retur siap cetak.',
    htmlRefs: [
      { file: 'rfc_form_9cead32e.html', label: 'rfc_form.html', isPrimary: true },
      { file: 'rfc_surat_dbca7987.html', label: 'rfc_surat.html' },
      { file: 'Dok_484850a8.html', label: 'Dok.html' },
    ],
    storageKeys: ['kasir_print_payload'],
  },
  // Sablon
  {
    id: 'sablon_pesanan',
    label: 'Pesanan & Kartu Sablon',
    shortLabel: 'Pesanan & Kartu',
    group: 'sablon',
    description: 'Mode Tabel & Mode Kartu Cetak produksi sablon lengkap dengan filter, batch warna/sisi & status.',
    htmlRefs: [
      { file: 'sablon_pesanan_17c81b52.html', label: 'sablon_pesanan.html (Terbaru)', isPrimary: true },
      { file: 'sablon_kartu_bcb4bf4b.html', label: 'sablon_kartu.html' },
      { file: 'sablon_f6d3baae.html', label: 'sablon.html' },
    ],
    storageKeys: ['pesanan_sablon_list', 'pls_harga', 'sp_theme'],
  },
  // Gudang & Produk
  {
    id: 'stok_gudang',
    label: 'Stok Gudang',
    group: 'gudang_produk',
    description: 'Master model/ukuran, header pemasukan, batch input warna/GSM, dan data stok gudang.',
    htmlRefs: [{ file: 'stok_gudang_1a8d1668.html', label: 'stok_gudang.html', isPrimary: true }],
    storageKeys: ['stock', 'user_colors', 'user_models', 'user_sizes'],
  },
  {
    id: 'stock_masuk_gudang',
    label: 'Penerimaan Gudang (Tanpa Harga)',
    shortLabel: 'Terima Gudang',
    group: 'gudang_produk',
    description: 'Form terima barang masuk gudang fokus kuantitas fisik tanpa kolom nominal harga.',
    htmlRefs: [{ file: 'stock_masuk_gudang_456cb57e.html', label: 'stock_masuk_gudang.html', isPrimary: true }],
    storageKeys: ['stock_gudang'],
  },
  {
    id: 'stock_masuk_finance',
    label: 'Finance — Kontrol Stok & Pembelian',
    shortLabel: 'Finance Pembelian',
    group: 'gudang_produk',
    description: 'Tabel 19 kolom lengkap harga modal, PPN %, faktur pajak, dan jatuh tempo.',
    htmlRefs: [{ file: 'stock_masuk_finance_063c371b.html', label: 'stock_masuk_finance.html', isPrimary: true }],
    storageKeys: ['stock'],
  },
  {
    id: 'stock_etalase',
    label: 'Stock Etalase (2 Tabel)',
    shortLabel: 'Stock Etalase',
    group: 'gudang_produk',
    description: 'Transfer dua arah antara tabel Stok Gudang dan tabel Stok Etalase.',
    htmlRefs: [{ file: 'stock_etalase_ae7517a8.html', label: 'stock_etalase.html', isPrimary: true }],
    storageKeys: ['stock', 'stock_etalase'],
  },
  {
    id: 'stock_opname',
    label: 'Stock Opname Gudang',
    shortLabel: 'Stock Opname',
    group: 'gudang_produk',
    description: 'Picker SKU, input stok aktual fisik, selisih otomatis & catatan koreksi.',
    htmlRefs: [{ file: 'stock_opname_2395eed3.html', label: 'stock_opname.html', isPrimary: true }],
    storageKeys: ['stock', 'gudang_stock'],
  },
  {
    id: 'produk',
    label: 'Daftar Produk (ERP)',
    shortLabel: 'Daftar Produk',
    group: 'gudang_produk',
    description: 'Master katalog 15 kolom: Merek, Kategori, GSM, Model, Alias, Pack, SKU, Gambar.',
    htmlRefs: [
      { file: 'produk_aeef40cc.html', label: 'produk.html (Terbaru)', isPrimary: true },
      { file: 'daftar_produk_72be44f9.html', label: 'daftar_produk.html (Lama)' },
    ],
  },
  {
    id: 'preview_import',
    label: 'Preview & Mapping Import',
    shortLabel: 'Import CSV',
    group: 'gudang_produk',
    description: 'Unggah CSV dan petakan kolom otomatis ke struktur ERP produk & stok.',
    htmlRefs: [{ file: 'preview_import_a23869fb.html', label: 'preview_import.html', isPrimary: true }],
  },
  // Pricelist
  {
    id: 'pricelist_offline',
    label: 'Pricelist Normal (Offline)',
    shortLabel: 'PL Offline',
    group: 'pricelist',
    description: 'Lembar A4 siap cetak dengan header editable, 20 warna palet, QR, TTD & override sel.',
    htmlRefs: [{ file: 'Pricelist_offline_967e2207.html', label: 'Pricelist_offline.html', isPrimary: true }],
    storageKeys: ['pl_normal_sign_img', 'pl_normal_price_overrides', 'pricelist_active_id'],
  },
  {
    id: 'pricelist_online',
    label: 'Pricelist Online Marketplace',
    shortLabel: 'PL Online',
    group: 'pricelist',
    description: 'Lembar A4 markup otomatis marketplace (Shopee/Tokopedia/Lazada/TikTok/Blibli).',
    htmlRefs: [{ file: 'Pricelist_online_b70cf332.html', label: 'Pricelist_online.html', isPrimary: true }],
    storageKeys: ['pl_online_sign_img', 'pricelist_active_id'],
  },
  {
    id: 'pricelist_member',
    label: 'Pricelist Member (Level)',
    shortLabel: 'PL Member',
    group: 'pricelist',
    description: 'Lembar A4 diskon bertingkat Bronze/Silver/Gold/Diamond.',
    htmlRefs: [{ file: 'pricelist_member_0c1ad8a9.html', label: 'pricelist_member.html', isPrimary: true }],
    storageKeys: ['pl_member_sign_img'],
  },
  {
    id: 'pricelist_sablon',
    label: 'Pricelist Jasa Sablon',
    shortLabel: 'PL Sablon',
    group: 'pricelist',
    description: 'Tier 50–100.000 pcs, palet tinta, 5 sample design, QR, TTD berputar & layout 1/2/4.',
    htmlRefs: [{ file: 'pricelist_sablon_fda09018.html', label: 'pricelist_sablon.html', isPrimary: true }],
    storageKeys: ['pls_harga', 'pls_qr', 'pls_ttd_rot'],
  },
  {
    id: 'pricelist_banding',
    label: 'Banding JS vs WC & Istimewa',
    shortLabel: 'JS vs WC / Khusus',
    group: 'pricelist',
    description: 'Tabel Perbandingan Pabrik JS vs WC, Harga Istimewa 23 Okt 2026 & KODE/HARGA.',
    htmlRefs: [],
  },
  // Member, Suplier & AP
  {
    id: 'member',
    label: 'Manajemen Member',
    group: 'mitra_ap',
    description: 'Tabel 9 kolom member, total belanja, level otomatis, ekspor CSV & cetak.',
    htmlRefs: [{ file: 'member_524a990b.html', label: 'member.html', isPrimary: true }],
    storageKeys: ['memberList'],
  },
  {
    id: 'data_suplier',
    label: 'Data Suplier',
    group: 'mitra_ap',
    description: 'Tabel 11 kolom suplier (PKP, NPWP, Kontak, Termin, Status) + CRUD.',
    htmlRefs: [
      { file: 'data_suplier_f40ad1b9.html', label: 'data_suplier.html (Terbaru)', isPrimary: true },
      { file: 'suplier_b141b0fa.html', label: 'suplier.html (Lama)' },
    ],
    storageKeys: ['suppliers'],
  },
  {
    id: 'hutang_dagang',
    label: 'Hutang Dagang',
    group: 'mitra_ap',
    description: 'Buku pembantu hutang pembelian barang ke suplier dan pencatatan cicilan/pelunasan.',
    htmlRefs: [{ file: 'hutang_dagang_99b32176.html', label: 'hutang_dagang.html', isPrimary: true }],
  },
  {
    id: 'rekap_hutang',
    label: 'Rekap Hutang Supplier',
    group: 'mitra_ap',
    description: 'Ringkasan hutang per supplier & tabel detail nota faktur/overdue.',
    htmlRefs: [
      { file: 'rekap_a8214bc6.html', label: 'rekap.html (Terbaru)', isPrimary: true },
      { file: 'hutang_suplier_2c33eeee.html', label: 'hutang_suplier.html (Lama)' },
    ],
  },
  // HR & Karyawan
  {
    id: 'daftar_karyawan',
    label: 'Data Karyawan (24 Kolom)',
    shortLabel: 'Data Karyawan',
    group: 'hr_data',
    description: 'Database karyawan 24 kolom lengkap KTP, NPWP, BPJS, TMT, Masa Kerja & Kontrak s/d.',
    htmlRefs: [{ file: 'daftar_karyawan_e1a1e0bc.html', label: 'daftar_karyawan.html', isPrimary: true }],
    storageKeys: ['karyawan'],
  },
  {
    id: 'analisa_karyawan',
    label: 'Analisa Karyawan',
    group: 'hr_data',
    description: 'Statistik demografi, komposisi jenis kontrak, status aktif & sebaran divisi.',
    htmlRefs: [{ file: 'analisa_b65e6fdf.html', label: 'analisa.html', isPrimary: true }],
  },
  {
    id: 'struktur_perusahaan',
    label: 'Struktur Perusahaan',
    group: 'hr_data',
    description: 'Bagan hierarki organisasi PT. Kita Hade Indonesia per departemen.',
    htmlRefs: [{ file: 'struktur_perusahaan_13b02d09.html', label: 'struktur_perusahaan.html', isPrimary: true }],
  },
  {
    id: 'absensi',
    label: 'Absensi & Rekap Kehadiran',
    shortLabel: 'Absensi & Rekap',
    group: 'hr_data',
    description: 'Pencatatan absen masuk/pulang harian serta rekap keterlambatan & izin.',
    htmlRefs: [
      { file: 'absensi_ad1439fe.html', label: 'absensi.html (Terbaru)', isPrimary: true },
      { file: 'absensi_82d25caa.html', label: 'absensi.html (Lama)' },
    ],
    storageKeys: ['data_absensi'],
  },
  {
    id: 'id_card',
    label: 'ID Card Karyawan',
    group: 'hr_data',
    description: 'Pratinjau & cetak kartu identitas karyawan lengkap QR code NIK.',
    htmlRefs: [{ file: 'id_card_29b30804.html', label: 'id_card.html', isPrimary: true }],
  },
  {
    id: 'pengaturan_karyawan',
    label: 'Pengaturan Karyawan (HR)',
    shortLabel: 'Pengaturan HR',
    group: 'hr_data',
    description: 'Master jabatan, cabang, jam kerja, shift, toleransi telat & komponen payroll.',
    htmlRefs: [
      { file: 'pengaturan_c88e9695.html', label: 'pengaturan.html (Terbaru)', isPrimary: true },
      { file: 'pengaturan_3bd52b84.html', label: 'pengaturan.html (Lama)' },
      { file: 'karyawan_3bd52b84.html', label: 'karyawan.html (Lama)' },
    ],
    storageKeys: ['pengaturanKaryawan'],
  },
  // Payroll
  {
    id: 'tunjangan',
    label: 'Tunjangan & THR',
    group: 'payroll',
    description: 'Kelola Tunjangan Tetap, Tidak Tetap, Umum & THR (12 kolom lengkap).',
    htmlRefs: [
      { file: 'thr_7b8f0dda.html', label: 'thr.html (Terbaru)', isPrimary: true },
      { file: 'tunjangan_thr_e1c89cc0.html', label: 'tunjangan_thr.html (Lama)' },
      { file: 'tunjangan_238e57d5.html', label: 'tunjangan.html' },
      { file: 'tunjangan_tetap_0167dde2.html', label: 'tunjangan_tetap.html' },
      { file: 'tunjangan_tidak_tetap_3c5b1771.html', label: 'tunjangan_tidak_tetap.html' },
    ],
    storageKeys: ['tunjangan', 'thr'],
  },
  {
    id: 'bpjs',
    label: 'BPJS (16 Kolom)',
    shortLabel: 'BPJS',
    group: 'payroll',
    description: 'Perhitungan iuran BPJS Kesehatan & Ketenagakerjaan (porsi perusahaan & karyawan).',
    htmlRefs: [{ file: 'bpjs_9b203933.html', label: 'bpjs.html', isPrimary: true }],
    storageKeys: ['bpjs'],
  },
  {
    id: 'variabel_gaji',
    label: 'Lembur, Borongan & Komisi',
    shortLabel: 'Lembur/Borongan',
    group: 'payroll',
    description: 'Input jam lembur, output borongan pcs & komisi penjualan.',
    htmlRefs: [
      { file: 'lembur_37f1e3f4.html', label: 'lembur.html', isPrimary: true },
      { file: 'borongan_3b4acac9.html', label: 'borongan.html' },
      { file: 'komisi_b32d6cf4.html', label: 'komisi.html' },
    ],
    storageKeys: ['lembur', 'borongan', 'komisi'],
  },
  {
    id: 'kasbon_potongan',
    label: 'Kasbon, Potongan & PPh21',
    shortLabel: 'Kasbon & PPh21',
    group: 'payroll',
    description: 'Buku kasbon 8 kolom, potongan absensi/denda & simulasi pajak PPh21.',
    htmlRefs: [
      { file: 'kasbon_ed563da7.html', label: 'kasbon.html', isPrimary: true },
      { file: 'potongan_ded69ad8.html', label: 'potongan.html' },
      { file: 'pph_b4da8484.html', label: 'pph.html' },
    ],
    storageKeys: ['kasbon', 'potongan'],
  },
  {
    id: 'rekap_gaji',
    label: 'Rekap Gaji Otomatis',
    shortLabel: 'Rekap Gaji',
    group: 'payroll',
    description: 'Konsolidasi gaji pokok, tunjangan, lembur, borongan, komisi, BPJS, kasbon & THP.',
    htmlRefs: [
      { file: 'rekap_gaji_bd79e336.html', label: 'rekap_gaji.html (Terbaru)', isPrimary: true },
      { file: 'gaji_9d508235.html', label: 'gaji.html (Lama)' },
    ],
    storageKeys: ['slipContext'],
  },
  {
    id: 'slip_gaji',
    label: 'Slip Gaji — Kartu Cetak',
    shortLabel: 'Slip Gaji',
    group: 'payroll',
    description: 'Cetak slip gaji kartu otomatis membaca slipContext dari Rekap Gaji.',
    htmlRefs: [{ file: 'slip_gaji_4fe25527.html', label: 'slip_gaji.html', isPrimary: true }],
    storageKeys: ['slipContext', 'printMode'],
  },
  // Kontrak
  {
    id: 'kontrak',
    label: 'Kontrak & 6 Template Surat',
    shortLabel: 'Kontrak Kerja',
    group: 'kontrak',
    description: 'Manajemen kontrak kerja + generator cetak PKWTT, PKWT, PHL, PKB, PKL & FRL.',
    htmlRefs: [
      { file: 'kontrak_1f71b998.html', label: 'kontrak.html', isPrimary: true },
      { file: 'PKWTT_2d7b012b.html', label: 'PKWTT.html' },
      { file: 'PKWT_39565431.html', label: 'PKWT.html' },
      { file: 'PHL_93681537.html', label: 'PHL.html' },
      { file: 'PKB_9afe440e.html', label: 'PKB.html' },
      { file: 'PKL_4a079a39.html', label: 'PKL.html' },
      { file: 'FRL_e0aa4524.html', label: 'FRL.html' },
    ],
  },
  // Sistem
  {
    id: 'pengaturan_umum',
    label: 'Pengaturan Umum (Unified)',
    shortLabel: 'Pengaturan Umum',
    group: 'sistem',
    description: 'Identitas toko, NPWP, PPN, pembulatan, markup channel, prefix nomor dokumen & reset.',
    htmlRefs: [{ file: 'umum_53c33f90.html', label: 'umum.html', isPrimary: true }],
    storageKeys: ['pengaturan', 'karyawan'],
  },
  {
    id: 'roadmap',
    label: 'Roadmap Sistem (HR / Kasir / Logic)',
    shortLabel: 'Roadmap ERP',
    group: 'sistem',
    description: 'Dokumentasi alur sistem HR, Kasir POS, dan rumus logika HADE ERP.',
    htmlRefs: [
      { file: 'roadmap_logic_5e2f3825.html', label: 'roadmap_logic.html', isPrimary: true },
      { file: 'roadmap_kasir_5e4297ff.html', label: 'roadmap_kasir.html' },
      { file: 'roadmap_hr_12aa56c7.html', label: 'roadmap_hr.html' },
    ],
  },
];

export function getErpModule(id: string): ErpModuleDef {
  return ERP_MODULES.find((m) => m.id === id) || ERP_MODULES[0];
}
