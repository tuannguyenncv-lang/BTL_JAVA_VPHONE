import type {
  CMSState,
  CartItem,
  Order,
  PaymentMethod,
  Product,
  ProductCategory,
} from '../types/cms';

export function formatVND(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `${safeAmount.toLocaleString('vi-VN')}đ`;
}

export function getProductStock(product?: Pick<Product, 'inStock' | 'stockQuantity'> | null): number {
  if (!product) return 0;
  if (!product.inStock) return 0;
  if (typeof product.stockQuantity === 'number') {
    return Math.max(0, Math.floor(product.stockQuantity));
  }
  return product.inStock ? 10 : 0;
}

const STORAGE_RANK: Record<string, number> = {
  '64GB': 0,
  '128GB': 1,
  '256GB': 2,
  '512GB': 3,
  '1TB': 4,
  '2TB': 5,
};

export function computeVariantPrice(
  basePrice: number,
  selectedStorage: string,
  storages: string[],
): number {
  if (!storages || storages.length <= 1) return basePrice;
  const baseStorage = storages[0];
  const baseIndex = STORAGE_RANK[baseStorage] ?? 0;
  const selectedIndex = STORAGE_RANK[selectedStorage];

  if (selectedIndex !== undefined && STORAGE_RANK[baseStorage] !== undefined) {
    const stepDiff = selectedIndex - baseIndex;
    if (stepDiff <= 0) return basePrice;
    return basePrice + stepDiff * 3_500_000;
  }

  const pos = storages.indexOf(selectedStorage);
  if (pos <= 0) return basePrice;
  return basePrice + pos * 3_500_000;
}

export function makeCartItemKey(
  productId: string,
  storage: string,
  colorName: string,
): string {
  return `${productId}__${storage}__${colorName}`;
}

export interface ProductFilterOptions {
  category?: ProductCategory | 'all';
  query?: string;
  onlyVisible?: boolean;
  sortBy?: 'default' | 'price-asc' | 'price-desc';
}

export function filterAndSortProducts(
  products: Product[],
  options: ProductFilterOptions = {},
): Product[] {
  const {
    category = 'all',
    query = '',
    onlyVisible = true,
    sortBy = 'default',
  } = options;

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (onlyVisible && !product.isVisible) return false;
    if (category !== 'all' && product.category !== category) return false;

    if (normalizedQuery.length > 0) {
      const searchable = [
        product.name,
        product.brand,
        product.description,
        ...product.storages,
        formatVND(product.price),
        String(product.price),
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(normalizedQuery)) return false;
    }

    return true;
  });

  if (sortBy === 'price-asc') {
    return [...filtered].sort((a, b) => a.price - b.price);
  }
  if (sortBy === 'price-desc') {
    return [...filtered].sort((a, b) => b.price - a.price);
  }
  return filtered;
}

export function addItemToCart(
  cart: CartItem[],
  item: Omit<CartItem, 'quantity'>,
  quantity = 1,
): CartItem[] {
  const safeQty = Math.max(1, Math.floor(quantity));
  const existing = cart.find((entry) => entry.key === item.key);
  if (existing) {
    return cart.map((entry) =>
      entry.key === item.key
        ? { ...entry, quantity: entry.quantity + safeQty }
        : entry,
    );
  }
  return [...cart, { ...item, quantity: safeQty }];
}

export function updateCartItemQuantity(
  cart: CartItem[],
  key: string,
  delta: number,
): CartItem[] {
  return cart
    .map((entry) =>
      entry.key === key
        ? { ...entry, quantity: entry.quantity + delta }
        : entry,
    )
    .filter((entry) => entry.quantity > 0);
}

export function removeCartItem(cart: CartItem[], key: string): CartItem[] {
  return cart.filter((entry) => entry.key !== key);
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  qualifiesFreeExpress: boolean;
}

export const FREE_EXPRESS_THRESHOLD = 2_000_000;
export const EXPRESS_SHIPPING_FEE = 50_000;

export function calculateCartTotals(cart: CartItem[]): CartTotals {
  const itemCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce(
    (acc, item) => acc + item.unitPrice * item.quantity,
    0,
  );
  const qualifiesFreeExpress = subtotal === 0 || subtotal >= FREE_EXPRESS_THRESHOLD;
  const shippingFee = qualifiesFreeExpress ? 0 : EXPRESS_SHIPPING_FEE;
  return {
    itemCount,
    subtotal,
    shippingFee,
    total: subtotal + shippingFee,
    qualifiesFreeExpress,
  };
}

export interface CheckoutInput {
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  paymentMethod: PaymentMethod;
  shippingMethod?: string;
  note?: string;
}

export function validateCheckoutForm(input: CheckoutInput): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  if (!input.customerName.trim() || input.customerName.trim().length < 2) {
    errors.customerName = 'Vui lòng nhập họ và tên người nhận.';
  }
  const phoneDigits = input.customerPhone.replace(/\D/g, '');
  if (phoneDigits.length < 9 || phoneDigits.length > 12) {
    errors.customerPhone = 'Số điện thoại hợp lệ cần 9–12 chữ số.';
  }
  if (!input.customerAddress.trim() || input.customerAddress.trim().length < 6) {
    errors.customerAddress = 'Vui lòng nhập địa chỉ giao hàng chi tiết.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createOrderFromCart(
  cart: CartItem[],
  input: CheckoutInput,
  existingOrdersCount: number,
  nowIso = new Date().toISOString(),
): Order {
  const totals = calculateCartTotals(cart);
  const isPickup = input.shippingMethod === 'Nhận tại showroom';
  const shippingFee = isPickup ? 0 : totals.shippingFee;
  const totalAmount = totals.subtotal + shippingFee;
  const nowMs = Date.now();
  const uniqueSuffix = `${String(nowMs).slice(-6)}${Math.floor(10 + Math.random() * 90)}`;
  const id = `ord-${nowMs}-${uniqueSuffix}`;
  return {
    id,
    orderCode: `VP-${uniqueSuffix}`,
    ...(input.customerId ? { customerId: input.customerId } : {}),
    customerName: input.customerName.trim(),
    customerPhone: input.customerPhone.trim(),
    customerAddress: input.customerAddress.trim(),
    paymentMethod: input.paymentMethod,
    shippingMethod: input.shippingMethod || 'Giao hỏa tốc 2H',
    paymentStatus: 'UNPAID',
    note: input.note?.trim() || undefined,
    items: cart.map((item) => ({ ...item })),
    subtotal: totals.subtotal,
    shippingFee,
    totalAmount,
    status: 'Chờ xác nhận',
    createdAt: nowIso,
  };
}

export interface DashboardStats {
  totalRevenue: number;
  pendingOrdersCount: number;
  totalOrdersCount: number;
  visibleProductsCount: number;
  totalProductsCount: number;
  visibleArticlesCount: number;
  pendingAppointmentsCount: number;
}

export function calculateDashboardStats(state: CMSState): DashboardStats {
  const activeOrders = state.orders.filter((o) => o.status !== 'Đã hủy');
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrdersCount = state.orders.filter(
    (o) => o.status === 'Chờ xác nhận' || o.status === 'Đã xác nhận',
  ).length;
  const visibleProductsCount = state.products.filter((p) => p.isVisible).length;
  const visibleArticlesCount = state.articles.filter((a) => a.isVisible).length;
  const pendingAppointmentsCount = state.appointments.filter(
    (a) => a.status === 'Chờ xác nhận',
  ).length;

  return {
    totalRevenue,
    pendingOrdersCount,
    totalOrdersCount: state.orders.length,
    visibleProductsCount,
    totalProductsCount: state.products.length,
    visibleArticlesCount,
    pendingAppointmentsCount,
  };
}

export function parseEmbedVideoUrl(rawUrl: string): {
  kind: 'youtube' | 'vimeo' | 'direct' | 'none';
  embedUrl: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { kind: 'none', embedUrl: '' };

  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/,
  );
  if (ytMatch?.[1]) {
    return {
      kind: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`,
    };
  }

  const vimeoMatch = trimmed.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch?.[1]) {
    return {
      kind: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`,
    };
  }

  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed)) {
    return { kind: 'direct', embedUrl: trimmed };
  }

  return { kind: 'none', embedUrl: '' };
}
