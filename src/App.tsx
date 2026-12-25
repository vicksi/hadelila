import React, { useState } from 'react';
import {
  LayoutGrid,
  Menu,
  MonitorSmartphone,
  Search,
  ShoppingCart,
  Store,
  User,
  X,
} from 'lucide-react';
import { HadeProvider, useHadeStore } from './store/useHadeStore';
import { AppMode, BagModelCode, Product, StorefrontPage } from './types/hade';
import { HaDeLogo } from './components/HaDeLogo';
import { BerandaView } from './components/storefront/BerandaView';
import { KatalogView } from './components/storefront/KatalogView';
import { ProductDetailView } from './components/storefront/ProductDetailView';
import { PromoView } from './components/storefront/PromoView';
import { TentangView } from './components/storefront/TentangView';
import { KontakView } from './components/storefront/KontakView';
import { OfficialStoreView } from './components/storefront/OfficialStoreView';
import { KioskView } from './components/kiosk/KioskView';
import { OrderWizardView } from './components/kiosk/OrderWizardView';
import { ErpShell } from './components/erp/ErpShell';
import {
  CartDrawer,
  MemberModal,
  OrderTrackerModal,
  QrMemberModal,
  SizeGuideModal,
} from './components/Overlays';
import { ToastContainer } from './components/Toast';

interface WizardPreset {
  model?: BagModelCode;
  size?: string;
  color?: string;
  qty?: number;
  customSablon?: boolean;
}

function HadeAppContent() {
  const { products, cart, activeMember, settings } = useHadeStore();
  const [mode, setMode] = useState<AppMode>('storefront');
  const [page, setPage] = useState<StorefrontPage>('beranda');
  const [catalogModel, setCatalogModel] = useState<BagModelCode | 'ALL'>('ALL');
  const [selectedProduct, setSelectedProduct] = useState<Product>(products[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [wizardPreset, setWizardPreset] = useState<WizardPreset>({});

  // Modals & Drawers
  const [cartOpen, setCartOpen] = useState(false);
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [qrMemberOpen, setQrMemberOpen] = useState(false);

  const cartCount = cart.reduce((a, b) => a + b.qty, 0);

  const openCatalog = (model: BagModelCode | 'ALL' = 'ALL') => {
    setCatalogModel(model);
    setMode('storefront');
    setPage('produk');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDetail = (product: Product) => {
    setSelectedProduct(product);
    setMode('storefront');
    setPage('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startWizard = (preset: WizardPreset = {}) => {
    setWizardPreset(preset);
    setMode('wizard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goStorefrontPage = (target: StorefrontPage) => {
    setMode('storefront');
    setPage(target);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderMain = () => {
    if (mode === 'kiosk') {
      return (
        <KioskView
          onGoStorefront={() => goStorefrontPage('beranda')}
          onStartWizard={startWizard}
          onOpenCatalog={() => openCatalog('ALL')}
          onOpenPromo={() => goStorefrontPage('promo')}
          onOpenAbout={() => goStorefrontPage('tentang')}
          onOpenContact={() => goStorefrontPage('kontak')}
          onOpenOrderTracker={() => setTrackerOpen(true)}
          onOpenQrMember={() => setQrMemberOpen(true)}
          onOpenSizeGuide={() => setSizeGuideOpen(true)}
        />
      );
    }

    if (mode === 'wizard') {
      return (
        <OrderWizardView
          initialModel={wizardPreset.model}
          initialSize={wizardPreset.size}
          initialColor={wizardPreset.color}
          initialQty={wizardPreset.qty}
          initialCustomSablon={wizardPreset.customSablon}
          onExit={() => goStorefrontPage('beranda')}
          onOpenCart={() => setCartOpen(true)}
          onOpenMemberPicker={() => setMemberModalOpen(true)}
          onOpenSizeGuide={() => setSizeGuideOpen(true)}
          onOpenOrderTracker={() => setTrackerOpen(true)}
          onOpenCatalog={() => openCatalog('ALL')}
        />
      );
    }

    if (mode === 'official') {
      return (
        <OfficialStoreView
          onBack={() => goStorefrontPage('beranda')}
          onOpenCart={() => setCartOpen(true)}
          onOpenDetail={openDetail}
        />
      );
    }

    if (mode === 'erp') {
      return (
        <ErpShell
          onGoStorefront={() => goStorefrontPage('beranda')}
          onGoKiosk={() => setMode('kiosk')}
        />
      );
    }

    // STOREFRONT MODE
    return (
      <div className="min-h-screen hade-eco-bg flex flex-col">
        {/* Top Utility Mode Switcher Strip */}
        <div className="bg-hade-900 text-emerald-50 text-[11px] no-print">
          <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold hidden sm:inline">
              {settings.companyName} · {settings.operatingHours}
            </span>
            <div className="flex items-center gap-1.5 ml-auto">
              <button
                onClick={() => setMode('kiosk')}
                className="px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <MonitorSmartphone className="w-3 h-3" /> Mode Kiosk
              </button>
              <button
                onClick={() => startWizard()}
                className="px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 font-bold cursor-pointer"
              >
                Hitung & Pesan
              </button>
              <button
                onClick={() => setMode('official')}
                className="px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Store className="w-3 h-3" /> Official Store
              </button>
              <button
                onClick={() => setMode('erp')}
                className="px-2.5 py-0.5 rounded-full bg-amber-400 text-neutral-950 hover:bg-amber-300 font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <LayoutGrid className="w-3 h-3" /> ERP Backoffice
              </button>
            </div>
          </div>
        </div>

        {/* Sticky Main Navbar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-emerald-100 shadow-sm no-print">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <button onClick={() => goStorefrontPage('beranda')} className="cursor-pointer shrink-0">
              <HaDeLogo size="md" />
            </button>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-1">
              {(
                [
                  ['beranda', 'Beranda'],
                  ['produk', 'Produk'],
                  ['custom', 'Custom & Sablon'],
                  ['promo', 'Promo'],
                  ['tentang', 'Tentang'],
                  ['kontak', 'Kontak'],
                ] as const
              ).map(([id, label]) => {
                const active = id === 'custom' ? false : page === id || (id === 'produk' && page === 'detail');
                return (
                  <button
                    key={id}
                    onClick={() =>
                      id === 'custom'
                        ? startWizard({ customSablon: true })
                        : id === 'produk'
                        ? openCatalog('ALL')
                        : goStorefrontPage(id)
                    }
                    className={`px-4 py-2 rounded-full text-sm font-bold transition cursor-pointer ${
                      active
                        ? 'bg-hade-700 text-white shadow-sm'
                        : 'text-neutral-800 hover:bg-emerald-50 hover:text-hade-800'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            {/* Search + Icons */}
            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center bg-emerald-50/70 border border-emerald-200 rounded-full px-3 py-1.5 w-48 xl:w-56">
                <Search className="w-4 h-4 text-hade-700 shrink-0" />
                <input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (page !== 'produk') setPage('produk');
                  }}
                  placeholder="Cari produk..."
                  className="bg-transparent text-xs font-medium px-2 w-full focus:outline-none"
                />
              </div>

              <button
                onClick={() => setMemberModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-hade-700 text-white hover:bg-hade-800 text-xs font-bold cursor-pointer"
                title="Member HADE"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline">{activeMember ? activeMember.level : 'Member'}</span>
              </button>

              <button
                onClick={() => setCartOpen(true)}
                className="relative w-10 h-10 rounded-full bg-hade-800 text-white hover:bg-hade-900 flex items-center justify-center cursor-pointer"
                aria-label="Keranjang Belanja"
              >
                <ShoppingCart className="w-4.5 h-4.5" />
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-red-600 text-[10px] font-extrabold flex items-center justify-center px-1">
                  {cartCount}
                </span>
              </button>

              <button
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden p-2 rounded-xl bg-emerald-50 text-hade-800 cursor-pointer"
                aria-label="Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-emerald-100 bg-white px-4 py-3 space-y-2">
              <div className="flex items-center bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                <Search className="w-4 h-4 text-hade-700" />
                <input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage('produk');
                  }}
                  placeholder="Cari produk, ukuran, atau warna..."
                  className="bg-transparent text-xs px-2 w-full focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => goStorefrontPage('beranda')} className="py-2 rounded-xl bg-emerald-50 text-xs font-bold text-hade-900">Beranda</button>
                <button onClick={() => openCatalog('ALL')} className="py-2 rounded-xl bg-emerald-50 text-xs font-bold text-hade-900">Semua Produk</button>
                <button onClick={() => startWizard({ customSablon: true })} className="py-2 rounded-xl bg-emerald-50 text-xs font-bold text-hade-900">Custom & Sablon</button>
                <button onClick={() => goStorefrontPage('promo')} className="py-2 rounded-xl bg-emerald-50 text-xs font-bold text-hade-900">Promo Spesial</button>
                <button onClick={() => goStorefrontPage('tentang')} className="py-2 rounded-xl bg-emerald-50 text-xs font-bold text-hade-900">Tentang Kami</button>
                <button onClick={() => goStorefrontPage('kontak')} className="py-2 rounded-xl bg-emerald-50 text-xs font-bold text-hade-900">Kontak Kami</button>
              </div>
            </div>
          )}
        </header>

        {/* Main Content Area */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 pt-5">
          {page === 'beranda' && (
            <BerandaView
              onOpenCatalog={openCatalog}
              onOpenDetail={openDetail}
              onStartWizard={startWizard}
              onOpenPromo={() => goStorefrontPage('promo')}
            />
          )}
          {page === 'produk' && (
            <KatalogView
              initialModel={catalogModel}
              searchQuery={searchQuery}
              onOpenDetail={openDetail}
              onGoHome={() => goStorefrontPage('beranda')}
            />
          )}
          {page === 'detail' && (
            <ProductDetailView
              product={selectedProduct}
              onBackCatalog={() => openCatalog(selectedProduct.model)}
              onGoHome={() => goStorefrontPage('beranda')}
              onBuyNow={(preset) =>
                startWizard({
                  model: preset.product.model,
                  size: preset.size,
                  color: preset.color,
                  qty: preset.qty,
                  customSablon: preset.customSablon,
                })
              }
            />
          )}
          {page === 'promo' && (
            <PromoView
              onOpenDetail={openDetail}
              onStartSablon={() => startWizard({ customSablon: true })}
              onOpenMember={() => setMemberModalOpen(true)}
            />
          )}
          {page === 'tentang' && <TentangView onOpenContact={() => goStorefrontPage('kontak')} />}
          {page === 'kontak' && <KontakView />}
        </main>

        {/* Footer */}
        <footer className="hade-wave-footer border-t border-emerald-200/70 mt-8 no-print">
          <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-hade-950">
            <HaDeLogo size="sm" />
            <div className="text-center sm:text-right space-y-0.5">
              <div className="font-bold">{settings.companyName} · {settings.npwpStatus}</div>
              <div className="text-hade-900/80">{settings.address} · WA {settings.whatsapp}</div>
            </div>
          </div>
        </footer>
      </div>
    );
  };

  return (
    <>
      {renderMain()}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onCheckoutSuccess={() => setTrackerOpen(true)}
      />
      <MemberModal open={memberModalOpen} onClose={() => setMemberModalOpen(false)} />
      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
      <OrderTrackerModal open={trackerOpen} onClose={() => setTrackerOpen(false)} />
      <QrMemberModal open={qrMemberOpen} onClose={() => setQrMemberOpen(false)} />
      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <HadeProvider>
      <HadeAppContent />
    </HadeProvider>
  );
}
