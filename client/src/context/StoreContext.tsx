import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { SEED_CMS_STATE } from '../data/seedData';
import { normalizeStoreInfo } from '../utils/storefrontDefaults';
import type {
  Appointment,
  AppointmentStatus,
  Article,
  BrandCategory,
  CMSState,
  CartItem,
  HeroConfig,
  Order,
  OrderStatus,
  PolicyItem,
  Product,
  ProductCategory,
  StoreInfo,
  VideoShowcaseConfig,
} from '../types/cms';
import {
  addItemToCart,
  calculateCartTotals,
  createOrderFromCart,
  getProductStock,
  removeCartItem,
  updateCartItemQuantity,
  type CartTotals,
  type CheckoutInput,
} from '../utils/storeLogic';
import {
  apiGetPublicStorefront,
  apiSaveOrder,
  apiSaveAppointment,
} from '../api';

const CART_STORAGE_KEY = 'vphone_cart_v1';

export type AppRoute = 'storefront' | 'admin';

function readRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'storefront';
  return window.location.pathname.startsWith('/admin')
    ? 'admin'
    : 'storefront';
}

function loadCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

interface StoreContextValue {
  route: AppRoute;
  navigate: (to: AppRoute) => void;
  cmsState: CMSState;
  cart: CartItem[];
  cartTotals: CartTotals;
  activeCategory: ProductCategory | 'all';
  setActiveCategory: (category: ProductCategory | 'all') => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isBookingOpen: boolean;
  setIsBookingOpen: (open: boolean) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  selectedArticle: Article | null;
  setSelectedArticle: (article: Article | null) => void;
  activePolicy: PolicyItem | null;
  setActivePolicy: (policy: PolicyItem | null) => void;
  isAnyModalOpen: boolean;
  // Cart operations
  cartNotice: string | null;
  setCartNotice: (msg: string | null) => void;
  getAvailableStock: (productId: string) => number;
  addToCart: (
    item: Omit<CartItem, 'quantity'>,
    openDrawer?: boolean,
    quantity?: number,
  ) => { ok: boolean; error?: string };
  updateCartQty: (key: string, delta: number) => { ok: boolean; error?: string };
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  placeOrder: (input: CheckoutInput) => Promise<Order>;
  bookAppointment: (
    input: Omit<Appointment, 'id' | 'status' | 'createdAt'>,
  ) => Appointment;
  refreshStorefront: () => Promise<void>;
  // CMS CRUD operations
  updateHero: (hero: HeroConfig) => void;
  updateVideoShowcase: (video: VideoShowcaseConfig) => void;
  upsertBrand: (brand: BrandCategory) => void;
  deleteBrand: (id: string) => void;
  toggleBrandVisibility: (id: string) => void;
  upsertProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  toggleProductVisibility: (id: string) => void;
  upsertArticle: (article: Article) => void;
  deleteArticle: (id: string) => void;
  toggleArticleVisibility: (id: string) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  deleteOrder: (orderId: string) => void;
  updateAppointmentStatus: (
    appointmentId: string,
    status: AppointmentStatus,
  ) => void;
  updateStoreInfo: (storeInfo: StoreInfo) => void;
  resetToSeedData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(readRouteFromLocation);
  const [cmsState, setCmsState] = useState<CMSState>(SEED_CMS_STATE);
  const [cart, setCart] = useState<CartItem[]>(loadCart);
  const [activeCategory, setActiveCategory] = useState<ProductCategory | 'all'>(
    'all',
  );

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [activePolicy, setActivePolicy] = useState<PolicyItem | null>(null);

  useEffect(() => {
    const handlePop = () => setRoute(readRouteFromLocation());
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === CART_STORAGE_KEY && e.newValue) {
        setCart(loadCart());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const navigate = useCallback((to: AppRoute) => {
    const targetPath = to === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const cartTotals = useMemo(() => calculateCartTotals(cart), [cart]);

  const [cartNotice, setCartNotice] = useState<string | null>(null);

  const isAnyModalOpen =
    isCartOpen ||
    isSearchOpen ||
    isBookingOpen ||
    Boolean(selectedProduct) ||
    Boolean(selectedArticle) ||
    Boolean(activePolicy);

  const getAvailableStock = useCallback(
    (productId: string) => {
      const prod = cmsState.products.find((p) => p.id === productId);
      return getProductStock(prod);
    },
    [cmsState.products],
  );

  const addToCart = useCallback(
    (
      item: Omit<CartItem, 'quantity'>,
      openDrawer = true,
      quantity = 1,
    ): { ok: boolean; error?: string } => {
      const safeQty = Math.max(1, Math.floor(quantity));
      const prod = cmsState.products.find((p) => p.id === item.productId);
      if (prod) {
        const stock = getProductStock(prod);
        const currentQtyForProduct = cart
          .filter((c) => c.productId === item.productId)
          .reduce((sum, c) => sum + c.quantity, 0);
        if (stock <= 0) {
          const msg = `Sản phẩm "${item.name}" hiện đã hết hàng.`;
          setCartNotice(msg);
          return { ok: false, error: msg };
        }
        if (currentQtyForProduct + safeQty > stock) {
          const msg = `Số lượng không được vượt quá số lượng tồn kho (còn ${stock} sản phẩm).`;
          setCartNotice(msg);
          return { ok: false, error: msg };
        }
      }
      setCartNotice(null);
      setCart((prev) => addItemToCart(prev, item, safeQty));
      if (openDrawer) {
        setIsCartOpen(true);
      }
      return { ok: true };
    },
    [cart, cmsState.products],
  );

  const updateCartQty = useCallback(
    (key: string, delta: number): { ok: boolean; error?: string } => {
      if (delta > 0) {
        const target = cart.find((c) => c.key === key);
        if (target) {
          const prod = cmsState.products.find((p) => p.id === target.productId);
          if (prod) {
            const stock = getProductStock(prod);
            const currentQtyForProduct = cart
              .filter((c) => c.productId === target.productId)
              .reduce((sum, c) => sum + c.quantity, 0);
            if (currentQtyForProduct + delta > stock) {
              const msg = `Số lượng không được vượt quá số lượng tồn kho (còn ${stock} sản phẩm).`;
              setCartNotice(msg);
              return { ok: false, error: msg };
            }
          }
        }
      }
      setCartNotice(null);
      setCart((prev) => updateCartItemQuantity(prev, key, delta));
      return { ok: true };
    },
    [cart, cmsState.products],
  );

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => removeCartItem(prev, key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const refreshStorefront = useCallback(async () => {
    try {
      const data = await apiGetPublicStorefront();
      if (data) {
        setCmsState((prev) => ({
          ...prev,
          hero: data.hero || prev.hero,
          videoShowcase: data.videoShowcase || prev.videoShowcase,
          storeInfo:
            data.storeInfo && Object.keys(data.storeInfo).length > 0
              ? normalizeStoreInfo(data.storeInfo)
              : prev.storeInfo,
          brands: data.brands ?? [],
          products: data.products ?? [],
          articles: data.articles ?? [],
        }));
      }
    } catch (err) {
      console.error('Failed to fetch public storefront:', err);
    }
  }, []);

  useEffect(() => {
    refreshStorefront();
  }, [refreshStorefront]);

  const placeOrder = useCallback(
    async (input: CheckoutInput): Promise<Order> => {
      const order = createOrderFromCart(cart, input, cmsState.orders.length);
      const res = await apiSaveOrder(order);
      if (!res.success || !res.data) {
        throw new Error(res.error || 'Không thể lưu đơn hàng lên hệ thống.');
      }
      const savedOrder = res.data;
      setCmsState((prev) => ({
        ...prev,
        orders: [savedOrder, ...prev.orders],
      }));
      setCart([]);
      refreshStorefront().catch(() => {});
      return savedOrder;
    },
    [cart, cmsState.orders.length, refreshStorefront],
  );

  const bookAppointment = useCallback(
    (input: Omit<Appointment, 'id' | 'status' | 'createdAt'>): Appointment => {
      const created: Appointment = {
        ...input,
        id: `apt-${Date.now()}`,
        status: 'Chờ xác nhận',
        createdAt: new Date().toISOString(),
      };
      setCmsState((prev) => ({
        ...prev,
        appointments: [created, ...prev.appointments],
      }));
      apiSaveAppointment(created).catch(() => {});
      return created;
    },
    [],
  );

  const updateHero = useCallback((hero: HeroConfig) => {
    setCmsState((prev) => ({ ...prev, hero }));
  }, []);

  const updateVideoShowcase = useCallback((videoShowcase: VideoShowcaseConfig) => {
    setCmsState((prev) => ({ ...prev, videoShowcase }));
  }, []);

  const upsertBrand = useCallback((brand: BrandCategory) => {
    setCmsState((prev) => {
      const exists = prev.brands.some((b) => b.id === brand.id);
      return {
        ...prev,
        brands: exists
          ? prev.brands.map((b) => (b.id === brand.id ? brand : b))
          : [...prev.brands, brand],
      };
    });
  }, []);

  const deleteBrand = useCallback((id: string) => {
    setCmsState((prev) => ({
      ...prev,
      brands: prev.brands.filter((b) => b.id !== id),
    }));
  }, []);

  const toggleBrandVisibility = useCallback((id: string) => {
    setCmsState((prev) => ({
      ...prev,
      brands: prev.brands.map((b) =>
        b.id === id ? { ...b, isVisible: !b.isVisible } : b,
      ),
    }));
  }, []);

  const upsertProduct = useCallback((product: Product) => {
    setCmsState((prev) => {
      const exists = prev.products.some((p) => p.id === product.id);
      return {
        ...prev,
        products: exists
          ? prev.products.map((p) => (p.id === product.id ? product : p))
          : [product, ...prev.products],
      };
    });
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setCmsState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
  }, []);

  const toggleProductVisibility = useCallback((id: string) => {
    setCmsState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id ? { ...p, isVisible: !p.isVisible } : p,
      ),
    }));
  }, []);

  const upsertArticle = useCallback((article: Article) => {
    setCmsState((prev) => {
      const exists = prev.articles.some((a) => a.id === article.id);
      return {
        ...prev,
        articles: exists
          ? prev.articles.map((a) => (a.id === article.id ? article : a))
          : [article, ...prev.articles],
      };
    });
  }, []);

  const deleteArticle = useCallback((id: string) => {
    setCmsState((prev) => ({
      ...prev,
      articles: prev.articles.filter((a) => a.id !== id),
    }));
  }, []);

  const toggleArticleVisibility = useCallback((id: string) => {
    setCmsState((prev) => ({
      ...prev,
      articles: prev.articles.map((a) =>
        a.id === id ? { ...a, isVisible: !a.isVisible } : a,
      ),
    }));
  }, []);

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setCmsState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, status } : o,
      ),
    }));
  }, []);

  const deleteOrder = useCallback((orderId: string) => {
    setCmsState((prev) => ({
      ...prev,
      orders: prev.orders.filter((o) => o.id !== orderId),
    }));
  }, []);

  const updateAppointmentStatus = useCallback(
    (appointmentId: string, status: AppointmentStatus) => {
      setCmsState((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === appointmentId ? { ...a, status } : a,
        ),
      }));
    },
    [],
  );

  const updateStoreInfo = useCallback((storeInfo: StoreInfo) => {
    setCmsState((prev) => ({ ...prev, storeInfo }));
  }, []);

  const resetToSeedData = useCallback(() => {
    setCmsState(SEED_CMS_STATE);
    setCart([]);
    setActiveCategory('all');
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      route,
      navigate,
      cmsState,
      cart,
      cartTotals,
      activeCategory,
      setActiveCategory,
      isCartOpen,
      setIsCartOpen,
      isSearchOpen,
      setIsSearchOpen,
      isBookingOpen,
      setIsBookingOpen,
      selectedProduct,
      setSelectedProduct,
      selectedArticle,
      setSelectedArticle,
      activePolicy,
      setActivePolicy,
      isAnyModalOpen,
      cartNotice,
      setCartNotice,
      getAvailableStock,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      placeOrder,
      bookAppointment,
      refreshStorefront,
      updateHero,
      updateVideoShowcase,
      upsertBrand,
      deleteBrand,
      toggleBrandVisibility,
      upsertProduct,
      deleteProduct,
      toggleProductVisibility,
      upsertArticle,
      deleteArticle,
      toggleArticleVisibility,
      updateOrderStatus,
      deleteOrder,
      updateAppointmentStatus,
      updateStoreInfo,
      resetToSeedData,
    }),
    [
      route,
      navigate,
      cmsState,
      cart,
      cartTotals,
      activeCategory,
      isCartOpen,
      isSearchOpen,
      isBookingOpen,
      selectedProduct,
      selectedArticle,
      activePolicy,
      isAnyModalOpen,
      cartNotice,
      getAvailableStock,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      placeOrder,
      bookAppointment,
      refreshStorefront,
      updateHero,
      updateVideoShowcase,
      upsertBrand,
      deleteBrand,
      toggleBrandVisibility,
      upsertProduct,
      deleteProduct,
      toggleProductVisibility,
      upsertArticle,
      deleteArticle,
      toggleArticleVisibility,
      updateOrderStatus,
      deleteOrder,
      updateAppointmentStatus,
      updateStoreInfo,
      resetToSeedData,
    ],
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within StoreProvider');
  }
  return ctx;
}
