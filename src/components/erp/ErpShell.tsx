import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Boxes,
  Building2,
  Calculator,
  CalendarCheck2,
  ClipboardCheck,
  CreditCard,
  FileCode2,
  FileSignature,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  GitCompare,
  IdCard,
  LayoutDashboard,
  Menu,
  Moon,
  PackageCheck,
  PackagePlus,
  Printer,
  Receipt,
  RotateCcw,
  Settings,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Store,
  Sun,
  Tag,
  Truck,
  Upload,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ERP_GROUPS, ERP_MODULES, getErpModule } from '../../data/erpRegistry';
import { lsGetRaw, lsSetRaw } from '../../lib/erpStorage';
import { formatIndonesianClock } from '../../lib/engines';
import { OriginalHtmlModal } from './OriginalHtmlModal';
import { HaDeDashboardView } from './modules/HaDeDashboardView';
import { ErpComparisonJsWcView } from './ErpInventoryAndPrice';
import {
  InvoiceView,
  KasirPosView,
  PreOrderView,
  PurchaseOrderView,
  RfcView,
  Struk58View,
  SuratJalanView,
} from './modules/KasirSuite';
import {
  DaftarProdukView,
  FinancePembelianView,
  PreviewImportView,
  SablonPesananView,
  StockEtalaseView,
  StockOpnameView,
  StokGudangView,
  TerimaGudangView,
} from './modules/SablonAndStockSuite';
import { PricelistSuiteView } from './modules/PricelistSuite';
import {
  AbsensiView,
  AnalisaKaryawanView,
  BpjsView,
  DataKaryawanView,
  DataSuplierView,
  HutangDagangView,
  IdCardView,
  KasbonPotonganView,
  KontrakView,
  MemberErpView,
  PengaturanKaryawanView,
  PengaturanUmumView,
  RekapGajiView,
  RekapHutangView,
  RoadmapView,
  SlipGajiView,
  StrukturPerusahaanView,
  TunjanganThrView,
  VariabelGajiView,
} from './modules/HrAndFinanceSuite';

interface ErpShellProps {
  onGoStorefront: () => void;
  onGoKiosk: () => void;
}

const MODULE_ICONS: Record<string, React.ElementType> = {
  dashboard: LayoutDashboard,
  kasir: ShoppingCart,
  invoice: FileText,
  struk: Receipt,
  surat_jalan: Truck,
  pre_order: ShoppingBag,
  purchase_order: ClipboardCheck,
  rfc: RotateCcw,
  sablon_pesanan: Printer,
  stok_gudang: PackagePlus,
  stock_masuk_gudang: PackageCheck,
  stock_masuk_finance: Calculator,
  stock_etalase: ArrowLeftRight,
  stock_opname: ClipboardCheck,
  produk: Boxes,
  preview_import: Upload,
  pricelist_offline: Tag,
  pricelist_online: Tag,
  pricelist_member: Tag,
  pricelist_sablon: Printer,
  pricelist_banding: GitCompare,
  member: UserCheck,
  data_suplier: Building2,
  hutang_dagang: CreditCard,
  rekap_hutang: FileSpreadsheet,
  daftar_karyawan: Users,
  analisa_karyawan: BarChart3,
  struktur_perusahaan: FolderKanban,
  absensi: CalendarCheck2,
  id_card: IdCard,
  pengaturan_karyawan: SlidersHorizontal,
  tunjangan: Wallet,
  bpjs: CreditCard,
  variabel_gaji: Calculator,
  kasbon_potongan: Wallet,
  rekap_gaji: FileSpreadsheet,
  slip_gaji: Receipt,
  kontrak: FileSignature,
  pengaturan_umum: Settings,
  roadmap: BookOpen,
};

export function ErpShell({ onGoStorefront, onGoKiosk }: ErpShellProps) {
  const [activeId, setActiveId] = useState<string>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [htmlModalOpen, setHtmlModalOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => lsGetRaw('hadeTheme', 'light') === 'dark');
  const [clockText, setClockText] = useState<string>(() => formatIndonesianClock(new Date()));

  useEffect(() => {
    const timer = window.setInterval(() => setClockText(formatIndonesianClock(new Date())), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    lsSetRaw('hadeTheme', darkMode ? 'dark' : 'light');
    return () => {
      root.classList.remove('dark');
    };
  }, [darkMode]);

  const activeMod = getErpModule(activeId);

  const navigate = (id: string) => {
    setActiveId(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderContent = () => {
    switch (activeId) {
      case 'dashboard':
        return <HaDeDashboardView onNavigate={navigate} />;
      // Kasir & Dokumen
      case 'kasir':
        return <KasirPosView onOpenDoc={navigate} />;
      case 'invoice':
        return <InvoiceView onBackKasir={() => navigate('kasir')} />;
      case 'struk':
        return <Struk58View onBackKasir={() => navigate('kasir')} />;
      case 'surat_jalan':
        return <SuratJalanView onBackKasir={() => navigate('kasir')} />;
      case 'pre_order':
        return <PreOrderView onBackKasir={() => navigate('kasir')} />;
      case 'purchase_order':
        return <PurchaseOrderView />;
      case 'rfc':
        return <RfcView />;
      // Sablon
      case 'sablon_pesanan':
        return <SablonPesananView />;
      // Gudang & Produk
      case 'stok_gudang':
        return <StokGudangView />;
      case 'stock_masuk_gudang':
        return <TerimaGudangView />;
      case 'stock_masuk_finance':
        return <FinancePembelianView />;
      case 'stock_etalase':
        return <StockEtalaseView />;
      case 'stock_opname':
        return <StockOpnameView />;
      case 'produk':
        return <DaftarProdukView />;
      case 'preview_import':
        return <PreviewImportView />;
      // Pricelist
      case 'pricelist_offline':
        return <PricelistSuiteView channel="offline" />;
      case 'pricelist_online':
        return <PricelistSuiteView channel="online" />;
      case 'pricelist_member':
        return <PricelistSuiteView channel="member" />;
      case 'pricelist_sablon':
        return <PricelistSuiteView channel="sablon" />;
      case 'pricelist_banding':
        return (
          <div className="space-y-6">
            <ErpComparisonJsWcView />
            <PricelistSuiteView channel="istimewa_kode" />
          </div>
        );
      // Member, Suplier & AP
      case 'member':
        return <MemberErpView />;
      case 'data_suplier':
        return <DataSuplierView />;
      case 'hutang_dagang':
        return <HutangDagangView />;
      case 'rekap_hutang':
        return <RekapHutangView />;
      // HR
      case 'daftar_karyawan':
        return <DataKaryawanView />;
      case 'analisa_karyawan':
        return <AnalisaKaryawanView />;
      case 'struktur_perusahaan':
        return <StrukturPerusahaanView />;
      case 'absensi':
        return <AbsensiView />;
      case 'id_card':
        return <IdCardView />;
      case 'pengaturan_karyawan':
        return <PengaturanKaryawanView />;
      // Payroll
      case 'tunjangan':
        return <TunjanganThrView />;
      case 'bpjs':
        return <BpjsView />;
      case 'variabel_gaji':
        return <VariabelGajiView />;
      case 'kasbon_potongan':
        return <KasbonPotonganView />;
      case 'rekap_gaji':
        return <RekapGajiView onOpenSlip={() => navigate('slip_gaji')} />;
      case 'slip_gaji':
        return <SlipGajiView onBackRekap={() => navigate('rekap_gaji')} />;
      // Kontrak
      case 'kontrak':
        return <KontrakView />;
      // Sistem
      case 'pengaturan_umum':
        return <PengaturanUmumView />;
      case 'roadmap':
        return <RoadmapView />;
      default:
        return <HaDeDashboardView onNavigate={navigate} />;
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand Header matching dashboard_d7ad4db4.html */}
      <div className="flex items-center justify-between gap-2 px-2 py-2 border-b border-slate-200 dark:border-slate-800 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-slate-950 grid grid-cols-2 grid-rows-2 items-center justify-items-center font-black text-xs leading-none p-0.5 shrink-0 shadow">
            <span className="text-red-500">H</span>
            <span className="text-yellow-400">a</span>
            <span className="text-green-500">D</span>
            <span className="text-blue-500">e</span>
          </div>
          <div className="leading-tight">
            <div className="text-sm font-extrabold text-slate-900 dark:text-white">HaDe Panel</div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">ERP · 67 HTML Asli</div>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 overflow-y-auto space-y-3 pr-1">
        {ERP_GROUPS.map((group) => {
          const mods = ERP_MODULES.filter((m) => m.group === group.id);
          return (
            <div key={group.id}>
              <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-2.5 mb-1">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {mods.map((mod) => {
                  const Icon = MODULE_ICONS[mod.id] || LayoutDashboard;
                  const active = activeId === mod.id;
                  return (
                    <button
                      key={mod.id}
                      onClick={() => navigate(mod.id)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                        active
                          ? 'hade-panel-nav-active'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-indigo-500/10 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{mod.shortLabel || mod.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom Storefront / Kiosk Switchers */}
      <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
        <button
          onClick={onGoStorefront}
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-[11px] font-bold cursor-pointer"
        >
          <Store className="w-3.5 h-3.5" /> Toko Online (Hijau)
        </button>
        <button
          onClick={onGoKiosk}
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-bold cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Mode Kiosk
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen hade-panel-bg flex">
      {/* Desktop Sidebar (220px exact width from dashboard_d7ad4db4.html) */}
      <aside className="hidden lg:flex w-[225px] shrink-0 flex-col bg-white/95 dark:bg-[#020817] border-r border-indigo-200/40 dark:border-slate-800 p-2.5 sticky top-0 h-screen no-print shadow-sm">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 w-[250px] max-w-[85vw] bg-white dark:bg-[#020817] p-3 h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-20 px-4 py-2.5 border-b border-indigo-200/40 dark:border-slate-800 bg-white/85 dark:bg-[#020817]/90 backdrop-blur flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                {activeMod.label}
              </h1>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                {activeMod.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeMod.htmlRefs.length > 0 && (
              <button
                onClick={() => setHtmlModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-sm cursor-pointer"
                title="Buka file .html asli secara read-only"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Lihat HTML Asli</span>
                <span className="sm:hidden">HTML</span>
              </button>
            )}

            <div className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold border border-indigo-200/70 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 tabular-nums">
              {clockText}
            </div>

            <button
              onClick={() => setDarkMode((v) => !v)}
              className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-amber-300 flex items-center justify-center shadow-sm hover:scale-105 transition cursor-pointer"
              title={darkMode ? 'Mode Terang' : 'Mode Gelap'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Active Module Workspace */}
        <main className="flex-1 p-3 sm:p-4 lg:p-5 max-w-[1600px] w-full mx-auto">
          {renderContent()}
        </main>
      </div>

      {/* Original HTML Read-Only Preview Modal */}
      <OriginalHtmlModal
        open={htmlModalOpen}
        title={activeMod.label}
        htmlRefs={activeMod.htmlRefs}
        onClose={() => setHtmlModalOpen(false)}
      />
    </div>
  );
}
