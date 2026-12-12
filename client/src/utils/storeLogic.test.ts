import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addItemToCart,
  calculateCartTotals,
  calculateDashboardStats,
  computeVariantPrice,
  createOrderFromCart,
  EXPRESS_SHIPPING_FEE,
  filterAndSortProducts,
  formatVND,
  makeCartItemKey,
  parseEmbedVideoUrl,
  removeCartItem,
  updateCartItemQuantity,
  validateCheckoutForm,
} from './storeLogic';
import type { CMSState, Product } from '../types/cms';

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'p1',
    name: 'iPhone 17 Pro Max 256GB',
    brand: 'Apple',
    category: 'iphone',
    price: 34_990_000,
    originalPrice: 36_990_000,
    statusNote: 'Mới ra mắt',
    image: '/img/p1.jpg',
    storages: ['256GB', '512GB', '1TB'],
    colors: [{ name: 'Titan Sa Mạc', hex: '#C2A88B' }],
    description: 'Flagship Apple',
    specs: [],
    inStock: true,
    isVisible: true,
  },
  {
    id: 'p2',
    name: 'Bộ Sạc Nhanh GaN 65W',
    brand: 'VPhone Studio',
    category: 'accessories',
    price: 1_290_000,
    image: '/img/p2.jpg',
    storages: ['65W'],
    colors: [{ name: 'Đen Nhám', hex: '#1A1A18' }],
    description: 'Sạc nhanh chính hãng',
    specs: [],
    inStock: true,
    isVisible: true,
  },
  {
    id: 'p3',
    name: 'Hidden Prototype',
    brand: 'Samsung',
    category: 'samsung',
    price: 40_000_000,
    image: '/img/p3.jpg',
    storages: ['512GB'],
    colors: [{ name: 'Đen', hex: '#000000' }],
    description: 'Hidden item',
    specs: [],
    inStock: true,
    isVisible: false,
  },
];

test('formatVND formats Vietnamese currency with dot separators', () => {
  assert.equal(formatVND(34_990_000), '34.990.000đ');
  assert.equal(formatVND(0), '0đ');
  assert.equal(formatVND(-500), '0đ');
});

test('computeVariantPrice returns custom variant price when configured and falls back to basePrice', () => {
  const tiers = ['65W', '100W', '140W'];
  const customPrices = { '65W': 1_290_000, '100W': 1_690_000 };
  assert.equal(computeVariantPrice(1_290_000, '65W', tiers, customPrices), 1_290_000);
  assert.equal(computeVariantPrice(1_290_000, '100W', tiers, customPrices), 1_690_000);
  assert.equal(computeVariantPrice(1_290_000, '140W', tiers, customPrices), 1_290_000);
  assert.equal(computeVariantPrice(34_990_000, '512GB', ['256GB', '512GB']), 34_990_000);
});

test('filterAndSortProducts respects visibility, category, query, and sort order', () => {
  const visible = filterAndSortProducts(SAMPLE_PRODUCTS, { onlyVisible: true });
  assert.equal(visible.length, 2);

  const accessories = filterAndSortProducts(SAMPLE_PRODUCTS, {
    category: 'accessories',
  });
  assert.equal(accessories.length, 1);
  assert.equal(accessories[0].id, 'p2');

  const queryMatch = filterAndSortProducts(SAMPLE_PRODUCTS, { query: '17 pro' });
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].id, 'p1');

  const sortedAsc = filterAndSortProducts(SAMPLE_PRODUCTS, {
    onlyVisible: true,
    sortBy: 'price-asc',
  });
  assert.equal(sortedAsc[0].id, 'p2');
  assert.equal(sortedAsc[1].id, 'p1');
});

test('cart mutations and totals handle free express shipping threshold', () => {
  const key1 = makeCartItemKey('p2', '65W', 'Đen Nhám');
  let cart = addItemToCart([], {
    key: key1,
    productId: 'p2',
    name: 'Bộ Sạc Nhanh GaN 65W',
    brand: 'VPhone Studio',
    image: '/img/p2.jpg',
    storage: '65W',
    colorName: 'Đen Nhám',
    colorHex: '#1A1A18',
    unitPrice: 1_290_000,
  });

  let totals = calculateCartTotals(cart);
  assert.equal(totals.itemCount, 1);
  assert.equal(totals.subtotal, 1_290_000);
  assert.equal(totals.shippingFee, EXPRESS_SHIPPING_FEE);
  assert.equal(totals.qualifiesFreeExpress, false);

  cart = updateCartItemQuantity(cart, key1, 1);
  totals = calculateCartTotals(cart);
  assert.equal(totals.itemCount, 2);
  assert.equal(totals.subtotal, 2_580_000);
  assert.equal(totals.shippingFee, 0);
  assert.equal(totals.qualifiesFreeExpress, true);

  cart = removeCartItem(cart, key1);
  assert.equal(cart.length, 0);
});

test('validateCheckoutForm rejects empty fields and creates valid order', () => {
  const invalid = validateCheckoutForm({
    customerName: 'A',
    customerPhone: '123',
    customerAddress: 'HN',
    paymentMethod: 'COD',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.customerName);
  assert.ok(invalid.errors.customerPhone);
  assert.ok(invalid.errors.customerAddress);

  const valid = validateCheckoutForm({
    customerName: 'Nguyễn Minh Anh',
    customerPhone: '0901234567',
    customerAddress: '123 Đồng Khởi, Quận 1, TP.HCM',
    paymentMethod: 'COD',
  });
  assert.equal(valid.valid, true);

  const key = makeCartItemKey('p1', '256GB', 'Titan Sa Mạc');
  const order = createOrderFromCart(
    [
      {
        key,
        productId: 'p1',
        name: 'iPhone 17 Pro Max 256GB',
        brand: 'Apple',
        image: '/img/p1.jpg',
        storage: '256GB',
        colorName: 'Titan Sa Mạc',
        colorHex: '#C2A88B',
        unitPrice: 34_990_000,
        quantity: 1,
      },
    ],
    {
      customerName: 'Nguyễn Minh Anh',
      customerPhone: '0901234567',
      customerAddress: '123 Đồng Khởi, Quận 1, TP.HCM',
      paymentMethod: 'COD',
    },
    2,
    '2026-11-15T12:00:00.000Z',
  );

  assert.equal(order.orderCode, 'VP-1003');
  assert.equal(order.totalAmount, 34_990_000);
  assert.equal(order.status, 'Chờ xác nhận');
});

test('calculateDashboardStats excludes cancelled orders from revenue', () => {
  const mockState: CMSState = {
    hero: {
      eyebrow: '',
      title: '',
      subtitle: '',
      primaryCtaText: '',
      secondaryCtaText: '',
      image: '',
      highlights: [],
      isVisible: true,
    },
    videoShowcase: {
      sectionIndex: '01',
      title: '',
      subtitle: '',
      videoUrl: '',
      thumbnailImage: '',
      duration: '02:30',
      isVisible: true,
    },
    brands: [],
    products: SAMPLE_PRODUCTS,
    articles: [],
    orders: [
      {
        id: 'o1',
        orderCode: 'VP-1001',
        customerName: 'A',
        customerPhone: '0901234567',
        customerAddress: 'HCM',
        paymentMethod: 'COD',
        items: [],
        subtotal: 10_000_000,
        shippingFee: 0,
        totalAmount: 10_000_000,
        status: 'Hoàn tất',
        createdAt: '2026-11-14T10:00:00Z',
      },
      {
        id: 'o2',
        orderCode: 'VP-1002',
        customerName: 'B',
        customerPhone: '0907654321',
        customerAddress: 'HN',
        paymentMethod: 'COD',
        items: [],
        subtotal: 5_000_000,
        shippingFee: 0,
        totalAmount: 5_000_000,
        status: 'Đã hủy',
        createdAt: '2026-11-15T10:00:00Z',
      },
    ],
    appointments: [],
    storeInfo: {
      brandName: 'VPHONE',
      philosophy: '',
      showrooms: [],
      hours: '',
      hotline: '',
      zaloLabel: '',
      email: '',
      policies: [],
    },
  };

  const stats = calculateDashboardStats(mockState);
  assert.equal(stats.totalRevenue, 10_000_000);
  assert.equal(stats.visibleProductsCount, 2);
  assert.equal(stats.totalProductsCount, 3);
});

test('parseEmbedVideoUrl detects YouTube, Vimeo, and direct video files', () => {
  assert.deepEqual(
    parseEmbedVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
    {
      kind: 'youtube',
      embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0',
    },
  );
  assert.deepEqual(parseEmbedVideoUrl('https://vimeo.com/123456789'), {
    kind: 'vimeo',
    embedUrl: 'https://player.vimeo.com/video/123456789?autoplay=1',
  });
  assert.equal(parseEmbedVideoUrl('').kind, 'none');
});
