import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  INITIAL_ATTENDANCE,
  INITIAL_EMPLOYEES,
  INITIAL_MEMBERS,
  INITIAL_MOVEMENTS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SABLON_ORDERS,
  INITIAL_SUPPLIERS,
  INITIAL_VOUCHERS,
} from '../data/seed';
import {
  AttendanceRecord,
  CartItem,
  ContactMessage,
  Employee,
  GlobalSettings,
  Member,
  Product,
  SablonOrder,
  SablonStatusCode,
  SalesOrder,
  StockMovement,
  Supplier,
  VoucherItem,
} from '../types/hade';

const STORAGE_KEYS = {
  products: 'hade_v1_products',
  cart: 'hade_v1_cart',
  wishlist: 'hade_v1_wishlist',
  members: 'memberList',
  activeMember: 'hade_v1_active_member',
  suppliers: 'suppliers',
  orders: 'offline_orders',
  sablonOrders: 'pesanan_sablon_list',
  employees: 'karyawan',
  attendance: 'hade_v1_attendance',
  movements: 'hade_v1_movements',
  settings: 'pengaturan',
  vouchers: 'hade_v1_vouchers',
  messages: 'hade_v1_messages',
} as const;

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'info' | 'error';
}

interface HadeContextValue {
  products: Product[];
  cart: CartItem[];
  wishlist: string[];
  members: Member[];
  activeMember: Member | null;
  suppliers: Supplier[];
  orders: SalesOrder[];
  sablonOrders: SablonOrder[];
  employees: Employee[];
  attendance: AttendanceRecord[];
  movements: StockMovement[];
  settings: GlobalSettings;
  vouchers: VoucherItem[];
  messages: ContactMessage[];
  toasts: ToastMessage[];
  showToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  addToCart: (item: CartItem) => void;
  updateCartQty: (id: string, qty: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  setActiveMember: (member: Member | null) => void;
  addMember: (member: Omit<Member, 'id' | 'code' | 'joinedAt' | 'points' | 'totalSpent'>) => Member;
  addOrder: (order: SalesOrder) => void;
  updateOrderStatus: (orderId: string, status: SalesOrder['paymentStatus']) => void;
  addSablonOrder: (order: SablonOrder) => void;
  updateSablonStatus: (orderId: string, status: SablonStatusCode) => void;
  adjustStock: (
    productId: string,
    gudangDelta: number,
    etalaseDelta: number,
    type: StockMovement['type'],
    note: string,
    actor?: string
  ) => void;
  addSupplier: (supplier: Omit<Supplier, 'id' | 'code'>) => void;
  addEmployee: (emp: Omit<Employee, 'id' | 'nik' | 'joinedAt'>) => void;
  clockInEmployee: (nik: string) => { ok: boolean; msg: string };
  updateSettings: (partial: Partial<GlobalSettings>) => void;
  claimVoucher: (code: string) => void;
  addContactMessage: (msg: Omit<ContactMessage, 'id' | 'date'>) => void;
  resetAllData: () => void;
}

const HadeContext = createContext<HadeContextValue | null>(null);

export function HadeProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>(() => loadJson(STORAGE_KEYS.products, INITIAL_PRODUCTS));
  const [cart, setCart] = useState<CartItem[]>(() => loadJson(STORAGE_KEYS.cart, []));
  const [wishlist, setWishlist] = useState<string[]>(() => loadJson(STORAGE_KEYS.wishlist, []));
  const [members, setMembers] = useState<Member[]>(() => {
    const loaded = loadJson<Member[]>(STORAGE_KEYS.members, INITIAL_MEMBERS);
    return Array.isArray(loaded) && loaded.length > 0 && loaded[0].level ? loaded : INITIAL_MEMBERS;
  });
  const [activeMember, setActiveMemberState] = useState<Member | null>(() =>
    loadJson<Member | null>(STORAGE_KEYS.activeMember, INITIAL_MEMBERS[0])
  );
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    const loaded = loadJson<Supplier[]>(STORAGE_KEYS.suppliers, INITIAL_SUPPLIERS);
    return Array.isArray(loaded) && loaded.length > 0 && loaded[0].code ? loaded : INITIAL_SUPPLIERS;
  });
  const [orders, setOrders] = useState<SalesOrder[]>(() => {
    const loaded = loadJson<SalesOrder[]>(STORAGE_KEYS.orders, INITIAL_ORDERS);
    return Array.isArray(loaded) && loaded.length > 0 && loaded[0].orderNo ? loaded : INITIAL_ORDERS;
  });
  const [sablonOrders, setSablonOrders] = useState<SablonOrder[]>(() => {
    const loaded = loadJson<SablonOrder[]>(STORAGE_KEYS.sablonOrders, INITIAL_SABLON_ORDERS);
    return Array.isArray(loaded) && loaded.length > 0 && loaded[0].sablonSku ? loaded : INITIAL_SABLON_ORDERS;
  });
  const [employees, setEmployees] = useState<Employee[]>(() => {
    const loaded = loadJson<Employee[]>(STORAGE_KEYS.employees, INITIAL_EMPLOYEES);
    return Array.isArray(loaded) && loaded.length > 0 && loaded[0].nik ? loaded : INITIAL_EMPLOYEES;
  });
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() =>
    loadJson(STORAGE_KEYS.attendance, INITIAL_ATTENDANCE)
  );
  const [movements, setMovements] = useState<StockMovement[]>(() =>
    loadJson(STORAGE_KEYS.movements, INITIAL_MOVEMENTS)
  );
  const [settings, setSettings] = useState<GlobalSettings>(() => {
    const loaded = loadJson<Partial<GlobalSettings>>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
    return { ...DEFAULT_SETTINGS, ...loaded };
  });
  const [vouchers, setVouchers] = useState<VoucherItem[]>(() =>
    loadJson(STORAGE_KEYS.vouchers, INITIAL_VOUCHERS)
  );
  const [messages, setMessages] = useState<ContactMessage[]>(() =>
    loadJson(STORAGE_KEYS.messages, [])
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => saveJson(STORAGE_KEYS.products, products), [products]);
  useEffect(() => saveJson(STORAGE_KEYS.cart, cart), [cart]);
  useEffect(() => saveJson(STORAGE_KEYS.wishlist, wishlist), [wishlist]);
  useEffect(() => saveJson(STORAGE_KEYS.members, members), [members]);
  useEffect(() => saveJson(STORAGE_KEYS.activeMember, activeMember), [activeMember]);
  useEffect(() => saveJson(STORAGE_KEYS.suppliers, suppliers), [suppliers]);
  useEffect(() => saveJson(STORAGE_KEYS.orders, orders), [orders]);
  useEffect(() => saveJson(STORAGE_KEYS.sablonOrders, sablonOrders), [sablonOrders]);
  useEffect(() => saveJson(STORAGE_KEYS.employees, employees), [employees]);
  useEffect(() => saveJson(STORAGE_KEYS.attendance, attendance), [attendance]);
  useEffect(() => saveJson(STORAGE_KEYS.movements, movements), [movements]);
  useEffect(() => saveJson(STORAGE_KEYS.settings, settings), [settings]);
  useEffect(() => saveJson(STORAGE_KEYS.vouchers, vouchers), [vouchers]);
  useEffect(() => saveJson(STORAGE_KEYS.messages, messages), [messages]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const addToCart = useCallback(
    (item: CartItem) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) =>
            i.productId === item.productId &&
            i.color === item.color &&
            i.size === item.size &&
            i.orderType === item.orderType &&
            i.sablonSku === item.sablonSku
        );
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = { ...updated[idx], qty: updated[idx].qty + item.qty };
          return updated;
        }
        return [...prev, item];
      });
      showToast(`${item.name} (${item.qty} pcs) ditambahkan ke keranjang`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((id: string, qty: number) => {
    setCart((prev) =>
      qty <= 0 ? prev.filter((i) => i.id !== id) : prev.map((i) => (i.id === id ? { ...i, qty } : i))
    );
  }, []);

  const removeFromCart = useCallback((id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        showToast(exists ? 'Dihapus dari favorit' : 'Disimpan ke favorit', 'info');
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [showToast]
  );

  const setActiveMember = useCallback((member: Member | null) => {
    setActiveMemberState(member);
  }, []);

  const addMember = useCallback(
    (data: Omit<Member, 'id' | 'code' | 'joinedAt' | 'points' | 'totalSpent'>) => {
      const seq = String(members.length + 1).padStart(3, '0');
      const created: Member = {
        ...data,
        id: `mem-${Date.now()}`,
        code: `MBR-2026-${seq}`,
        totalSpent: 0,
        points: 0,
        joinedAt: new Date().toISOString().slice(0, 10),
      };
      setMembers((prev) => [created, ...prev]);
      showToast(`Member ${created.name} berhasil didaftarkan!`);
      return created;
    },
    [members.length, showToast]
  );

  const addOrder = useCallback((order: SalesOrder) => {
    setOrders((prev) => [order, ...prev]);
    // Deduct stock from etalase/gudang gracefully
    setProducts((prev) =>
      prev.map((prod) => {
        const matched = order.items.filter((i) => i.productId === prod.id);
        if (matched.length === 0) return prod;
        const totalQty = matched.reduce((acc, i) => acc + i.qty, 0);
        const takeEtalase = Math.min(prod.stockEtalase, totalQty);
        const remain = totalQty - takeEtalase;
        return {
          ...prod,
          stockEtalase: Math.max(0, prod.stockEtalase - takeEtalase),
          stockGudang: Math.max(0, prod.stockGudang - remain),
          soldCount: prod.soldCount + totalQty,
        };
      })
    );
    const first = order.items[0];
    if (first) {
      setMovements((prev) => [
        {
          id: `mov-${Date.now()}`,
          date: new Date().toISOString().replace('T', ' ').slice(0, 16),
          sku: first.sku,
          productName: first.name,
          type: 'PENJUALAN',
          qtyDelta: -order.items.reduce((a, b) => a + b.qty, 0),
          note: `${order.orderNo} (${order.source})`,
          actor: order.customerName,
        },
        ...prev,
      ]);
    }
  }, []);

  const updateOrderStatus = useCallback(
    (orderId: string, status: SalesOrder['paymentStatus']) => {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, paymentStatus: status } : o)));
      showToast(`Status pesanan diubah menjadi ${status}`);
    },
    [showToast]
  );

  const addSablonOrder = useCallback(
    (order: SablonOrder) => {
      setSablonOrders((prev) => [order, ...prev]);
      showToast(`SPK Sablon ${order.orderNo} berhasil dibuat!`);
    },
    [showToast]
  );

  const updateSablonStatus = useCallback(
    (orderId: string, status: SablonStatusCode) => {
      setSablonOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      showToast(`Status sablon diperbarui ke ${status}`);
    },
    [showToast]
  );

  const adjustStock = useCallback(
    (
      productId: string,
      gudangDelta: number,
      etalaseDelta: number,
      type: StockMovement['type'],
      note: string,
      actor = 'Admin HADE'
    ) => {
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== productId) return p;
          const nextGudang = Math.max(0, p.stockGudang + gudangDelta);
          const nextEtalase = Math.max(0, p.stockEtalase + etalaseDelta);
          setMovements((mPrev) => [
            {
              id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              date: new Date().toISOString().replace('T', ' ').slice(0, 16),
              sku: p.sku,
              productName: `${p.name} ${p.color}`,
              type,
              qtyDelta: gudangDelta + etalaseDelta,
              note,
              actor,
            },
            ...mPrev,
          ]);
          return { ...p, stockGudang: nextGudang, stockEtalase: nextEtalase };
        })
      );
      showToast('Stok berhasil diperbarui');
    },
    [showToast]
  );

  const addSupplier = useCallback(
    (data: Omit<Supplier, 'id' | 'code'>) => {
      const seq = String(suppliers.length + 1).padStart(3, '0');
      setSuppliers((prev) => [{ ...data, id: `sup-${Date.now()}`, code: `SUP-NEW-${seq}` }, ...prev]);
      showToast(`Suplier ${data.name} ditambahkan`);
    },
    [suppliers.length, showToast]
  );

  const addEmployee = useCallback(
    (data: Omit<Employee, 'id' | 'nik' | 'joinedAt'>) => {
      const seq = String(employees.length + 1).padStart(3, '0');
      setEmployees((prev) => [
        {
          ...data,
          id: `emp-${Date.now()}`,
          nik: `KHI-2026-${seq}`,
          joinedAt: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
      showToast(`Karyawan ${data.name} ditambahkan`);
    },
    [employees.length, showToast]
  );

  const clockInEmployee = useCallback(
    (nik: string) => {
      const emp = employees.find((e) => e.nik.toUpperCase() === nik.trim().toUpperCase());
      if (!emp) {
        return { ok: false, msg: `NIK "${nik}" tidak ditemukan.` };
      }
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const isLate = now.getHours() > 8 || (now.getHours() === 8 && now.getMinutes() > 15);
      const record: AttendanceRecord = {
        id: `att-${Date.now()}`,
        date: now.toISOString().slice(0, 10),
        nik: emp.nik,
        name: emp.name,
        clockIn: timeStr,
        status: isLate ? 'Terlambat' : 'Hadir',
      };
      setAttendance((prev) => [record, ...prev]);
      showToast(`Absen masuk berhasil: ${emp.name} (${timeStr})`);
      return { ok: true, msg: `${emp.name} tercatat ${record.status} pukul ${timeStr}` };
    },
    [employees, showToast]
  );

  const updateSettings = useCallback(
    (partial: Partial<GlobalSettings>) => {
      setSettings((prev) => ({ ...prev, ...partial }));
      showToast('Pengaturan global berhasil disimpan');
    },
    [showToast]
  );

  const claimVoucher = useCallback(
    (code: string) => {
      setVouchers((prev) => prev.map((v) => (v.code === code ? { ...v, claimed: true } : v)));
      showToast(`Voucher ${code} berhasil diklaim!`);
    },
    [showToast]
  );

  const addContactMessage = useCallback(
    (data: Omit<ContactMessage, 'id' | 'date'>) => {
      setMessages((prev) => [
        { ...data, id: `msg-${Date.now()}`, date: new Date().toISOString().slice(0, 16).replace('T', ' ') },
        ...prev,
      ]);
      showToast('Pesan Anda telah dikirim ke tim HADE INDONESIA!');
    },
    [showToast]
  );

  const resetAllData = useCallback(() => {
    setProducts(INITIAL_PRODUCTS);
    setCart([]);
    setWishlist([]);
    setMembers(INITIAL_MEMBERS);
    setActiveMemberState(INITIAL_MEMBERS[0]);
    setSuppliers(INITIAL_SUPPLIERS);
    setOrders(INITIAL_ORDERS);
    setSablonOrders(INITIAL_SABLON_ORDERS);
    setEmployees(INITIAL_EMPLOYEES);
    setAttendance(INITIAL_ATTENDANCE);
    setMovements(INITIAL_MOVEMENTS);
    setSettings(DEFAULT_SETTINGS);
    setVouchers(INITIAL_VOUCHERS);
    setMessages([]);
    Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
    showToast('Semua data telah direset ke standar awal HADE', 'info');
  }, [showToast]);

  return (
    <HadeContext.Provider
      value={{
        products,
        cart,
        wishlist,
        members,
        activeMember,
        suppliers,
        orders,
        sablonOrders,
        employees,
        attendance,
        movements,
        settings,
        vouchers,
        messages,
        toasts,
        showToast,
        dismissToast,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toggleWishlist,
        setActiveMember,
        addMember,
        addOrder,
        updateOrderStatus,
        addSablonOrder,
        updateSablonStatus,
        adjustStock,
        addSupplier,
        addEmployee,
        clockInEmployee,
        updateSettings,
        claimVoucher,
        addContactMessage,
        resetAllData,
      }}
    >
      {children}
    </HadeContext.Provider>
  );
}

export function useHadeStore() {
  const ctx = useContext(HadeContext);
  if (!ctx) throw new Error('useHadeStore must be used inside HadeProvider');
  return ctx;
}
