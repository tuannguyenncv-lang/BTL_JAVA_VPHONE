import React, { useState } from 'react';
import {
  BarChart3,
  PieChart,
  Layers,
  CreditCard,
  Award,
  Activity,
  Tag,
} from 'lucide-react';
import {
  Appointment,
  Article,
  BrandCategory,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
} from '../../types/cms';
import { formatVND } from '../../utils/storeLogic';
import { SmartImage } from '../SmartImage';

export type TimeRangeKey = '7d' | '30d' | '90d' | 'year' | 'all';

function formatCompactVND(value: number): string {
  if (value === 0) return '0đ';
  if (value >= 1_000_000_000) {
    const ty = value / 1_000_000_000;
    return `${ty % 1 === 0 ? ty.toFixed(0) : ty.toFixed(1)}tỷ`;
  }
  if (value >= 1_000_000) {
    const tr = value / 1_000_000;
    return `${tr % 1 === 0 ? tr.toFixed(0) : tr.toFixed(1)}tr`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  return `${value}đ`;
}

/* ============================================================================
 * 1. REVENUE & ORDERS OVER TIME (Interactive SVG Area + Line Chart)
 * ========================================================================== */
interface RevenuePoint {
  label: string;
  fullLabel: string;
  revenue: number;
  orderCount: number;
}

function buildRevenueSeries(orders: Order[], range: TimeRangeKey): RevenuePoint[] {
  const validOrders = orders.filter((o) => o.status === 'Hoàn tất' && o.paymentStatus === 'PAID');
  const now = new Date();

  if (range === 'year' || range === 'all') {
    const year = now.getFullYear();
    const points: RevenuePoint[] = [];
    for (let m = 0; m < 12; m++) {
      let revenue = 0;
      let orderCount = 0;
      validOrders.forEach((o) => {
        const d = new Date(o.createdAt);
        if (isNaN(d.getTime())) return;
        if (range === 'year' && d.getFullYear() !== year) return;
        if (d.getMonth() === m) {
          revenue += o.totalAmount || 0;
          orderCount += 1;
        }
      });
      points.push({
        label: `T${m + 1}`,
        fullLabel: range === 'year' ? `Tháng ${m + 1}/${year}` : `Tháng ${m + 1}`,
        revenue,
        orderCount,
      });
    }
    return points;
  }

  const days = range === '7d' ? 7 : range === '30d' ? 10 : 12;
  const totalDays = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const stepDays = Math.max(1, Math.floor(totalDays / days));

  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const buckets: RevenuePoint[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const bucketEnd = new Date(endOfToday.getTime() - i * stepDays * 86_400_000);
    const bucketStart = new Date(bucketEnd.getTime() - stepDays * 86_400_000 + 1);

    let revenue = 0;
    let orderCount = 0;
    validOrders.forEach((o) => {
      const d = new Date(o.createdAt);
      if (isNaN(d.getTime())) return;
      if (d >= bucketStart && d <= bucketEnd) {
        revenue += o.totalAmount || 0;
        orderCount += 1;
      }
    });

    const dd = String(bucketEnd.getDate()).padStart(2, '0');
    const mm = String(bucketEnd.getMonth() + 1).padStart(2, '0');
    const startDd = String(bucketStart.getDate()).padStart(2, '0');
    const startMm = String(bucketStart.getMonth() + 1).padStart(2, '0');

    buckets.push({
      label: `${dd}/${mm}`,
      fullLabel:
        stepDays === 1
          ? `Ngày ${dd}/${mm}/${bucketEnd.getFullYear()}`
          : `${startDd}/${startMm} – ${dd}/${mm}`,
      revenue,
      orderCount,
    });
  }

  return buckets;
}

export function RevenueTimelineChart({
  orders,
  range,
  onRangeChange,
}: {
  orders: Order[];
  range: TimeRangeKey;
  onRangeChange: (r: TimeRangeKey) => void;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const series = buildRevenueSeries(orders, range);

  const maxRaw = Math.max(...series.map((p) => p.revenue), 10_000_000);
  const niceStep = Math.ceil(maxRaw / 4 / 5_000_000) * 5_000_000;
  const yMax = niceStep * 4;

  const width = 720;
  const height = 240;
  const padLeft = 56;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const getX = (idx: number) =>
    series.length <= 1
      ? padLeft + innerW / 2
      : padLeft + (idx / (series.length - 1)) * innerW;
  const getY = (val: number) => padTop + innerH - (val / yMax) * innerH;

  const linePath = series
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(pt.revenue).toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${getX(series.length - 1).toFixed(1)} ${(
    padTop + innerH
  ).toFixed(1)} L ${getX(0).toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

  const rangeTabs: { key: TimeRangeKey; label: string }[] = [
    { key: '7d', label: '7 ngày' },
    { key: '30d', label: '30 ngày' },
    { key: '90d', label: '90 ngày' },
    { key: 'year', label: 'Năm nay' },
  ];

  const activePoint = hoverIdx !== null ? series[hoverIdx] : null;

  return (
    <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden flex flex-col h-full">
      <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#9E1B1E]" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
            Doanh thu theo thời gian
          </h3>
        </div>
        <div className="inline-flex bg-white border border-[#E5E2DC] p-0.5 rounded-sm">
          {rangeTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => onRangeChange(tab.key)}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-sm transition-colors cursor-pointer ${
                range === tab.key
                  ? 'bg-[#9E1B1E] text-white'
                  : 'text-[#666560] hover:text-[#1A1A18]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between relative">
        {activePoint && (
          <div className="mb-2 flex items-center justify-between text-xs bg-[#F9F8F6] border border-[#E5E2DC] px-3 py-1.5 rounded-sm">
            <span className="font-semibold text-[#1A1A18]">{activePoint.fullLabel}</span>
            <span className="font-bold text-[#9E1B1E] tabular-nums">
              {formatVND(activePoint.revenue)} ({activePoint.orderCount} đơn)
            </span>
          </div>
        )}

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-56 select-none overflow-visible"
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9E1B1E" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#9E1B1E" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0, 1, 2, 3, 4].map((step) => {
              const val = niceStep * step;
              const y = getY(val);
              return (
                <g key={step}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#E5E2DC"
                    strokeDasharray={step === 0 ? undefined : '3 3'}
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#666560] text-[11px] font-medium"
                  >
                    {formatCompactVND(val)}
                  </text>
                </g>
              );
            })}

            {/* Area & Line */}
            <path d={areaPath} fill="url(#revAreaGrad)" />
            <path
              d={linePath}
              fill="none"
              stroke="#9E1B1E"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Hover vertical guide */}
            {hoverIdx !== null && (
              <line
                x1={getX(hoverIdx)}
                y1={padTop}
                x2={getX(hoverIdx)}
                y2={padTop + innerH}
                stroke="#9E1B1E"
                strokeOpacity="0.4"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
            )}

            {/* Data points & X labels */}
            {series.map((pt, idx) => {
              const cx = getX(idx);
              const cy = getY(pt.revenue);
              const isHovered = hoverIdx === idx;
              return (
                <g
                  key={pt.label + idx}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(idx)}
                >
                  <rect
                    x={cx - innerW / (series.length * 2)}
                    y={padTop}
                    width={innerW / series.length}
                    height={innerH + 24}
                    fill="transparent"
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 6 : 4}
                    fill={isHovered ? '#7A1215' : '#9E1B1E'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={cx}
                    y={height - 8}
                    textAnchor="middle"
                    className={`text-[11px] ${
                      isHovered ? 'fill-[#9E1B1E] font-bold' : 'fill-[#666560] font-medium'
                    }`}
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. ORDER STATUS RATIO (Interactive SVG Donut Chart)
 * ========================================================================== */
const ORDER_STATUS_CONFIG: { status: OrderStatus; label: string; color: string }[] = [
  { status: 'Hoàn tất', label: 'Hoàn tất', color: '#1F7A53' },
  { status: 'Đã xác nhận', label: 'Đã xác nhận', color: '#1A1A18' },
  { status: 'Đang giao 2H', label: 'Đang giao 2H', color: '#9E1B1E' },
  { status: 'Chờ xác nhận', label: 'Chờ xác nhận', color: '#D97706' },
  { status: 'Đã hủy', label: 'Đã hủy', color: '#A8A29E' },
];

export function OrderStatusDonutChart({ orders }: { orders: Order[] }) {
  const [hoveredStatus, setHoveredStatus] = useState<string | null>(null);
  const total = orders.length;

  const slices = ORDER_STATUS_CONFIG.map((cfg) => {
    const count = orders.filter((o) => o.status === cfg.status).length;
    const pct = total > 0 ? (count / total) * 100 : 0;
    return { ...cfg, count, pct };
  });

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  return (
    <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden flex flex-col h-full">
      <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-5 py-3.5 flex items-center gap-2">
        <PieChart className="w-4 h-4 text-[#9E1B1E]" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
          Tỷ lệ đơn hàng theo trạng thái
        </h3>
      </div>

      <div className="p-5 flex-1 flex flex-col sm:flex-row items-center justify-center gap-6">
        <div className="relative w-40 h-40 shrink-0">
          <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="#F2EFE9"
              strokeWidth="20"
            />
            {total > 0 &&
              slices.map((s) => {
                if (s.count === 0) return null;
                const dash = (s.pct / 100) * circumference;
                const offset = -(cumulativePct / 100) * circumference;
                cumulativePct += s.pct;
                const isHovered = hoveredStatus === s.status;
                return (
                  <circle
                    key={s.status}
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={isHovered ? 24 : 20}
                    strokeDasharray={`${dash} ${circumference - dash}`}
                    strokeDashoffset={offset}
                    className="transition-all duration-200 cursor-pointer"
                    onMouseEnter={() => setHoveredStatus(s.status)}
                    onMouseLeave={() => setHoveredStatus(null)}
                  />
                );
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-extrabold text-[#1A1A18] tabular-nums">
              {hoveredStatus
                ? slices.find((s) => s.status === hoveredStatus)?.count ?? total
                : total}
            </span>
            <span className="text-[11px] font-medium text-[#666560]">
              {hoveredStatus || 'Đơn hàng'}
            </span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2.5">
          {slices.map((s) => (
            <div
              key={s.status}
              onMouseEnter={() => setHoveredStatus(s.status)}
              onMouseLeave={() => setHoveredStatus(null)}
              className={`flex items-center justify-between text-xs px-2 py-1 rounded-sm cursor-pointer transition-colors ${
                hoveredStatus === s.status ? 'bg-[#F2EFE9]' : 'hover:bg-[#F9F8F6]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-[#1A1A18] font-medium truncate">{s.label}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0 tabular-nums">
                <span className="font-bold text-[#1A1A18]">{s.count}</span>
                <span className="text-[#666560] w-10 text-right">
                  {Math.round(s.pct)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. CATEGORY PERFORMANCE (Revenue + SKU Share Horizontal Bar Chart)
 * ========================================================================== */
const CATEGORY_META: Record<ProductCategory, { label: string; color: string }> = {
  iphone: { label: 'iPhone Flagship', color: '#9E1B1E' },
  samsung: { label: 'Samsung Galaxy', color: '#1A1A18' },
  android: { label: 'Android Cao cấp', color: '#1F7A53' },
  accessories: { label: 'Phụ kiện Công nghệ', color: '#B45309' },
};

export function CategoryBreakdownChart({
  products,
  orders,
}: {
  products: Product[];
  orders: Order[];
}) {
  const productMap = new Map<string, Product>();
  products.forEach((p) => productMap.set(p.id, p));

  const catRevenue: Record<ProductCategory, number> = {
    iphone: 0,
    samsung: 0,
    android: 0,
    accessories: 0,
  };

  orders
    .filter((o) => o.status === 'Hoàn tất' && o.paymentStatus === 'PAID')
    .forEach((o) => {
      (o.items || []).forEach((item) => {
        const prod = productMap.get(item.productId);
        const cat: ProductCategory = prod?.category || 'accessories';
        catRevenue[cat] += (item.unitPrice || 0) * (item.quantity || 1);
      });
    });

  const rows = (Object.keys(CATEGORY_META) as ProductCategory[]).map((cat) => {
    const skuCount = products.filter((p) => p.category === cat).length;
    const catalogValue = products
      .filter((p) => p.category === cat)
      .reduce((sum, p) => sum + (p.price || 0), 0);
    return {
      cat,
      ...CATEGORY_META[cat],
      skuCount,
      revenue: catRevenue[cat],
      catalogValue,
    };
  });

  const totalSku = Math.max(products.length, 1);
  const maxRevOrSku = Math.max(...rows.map((r) => r.skuCount), 1);

  return (
    <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden flex flex-col h-full">
      <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#9E1B1E]" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
            Cơ cấu theo Danh mục
          </h3>
        </div>
        <span className="text-[11px] font-semibold text-[#666560]">{products.length} SKU</span>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        {rows.map((r) => {
          const widthPct = Math.max((r.skuCount / maxRevOrSku) * 100, r.skuCount > 0 ? 12 : 0);
          const sharePct = Math.round((r.skuCount / totalSku) * 100);
          return (
            <div key={r.cat} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#1A1A18]">{r.label}</span>
                <span className="text-[#666560] tabular-nums">
                  <strong className="text-[#1A1A18]">{r.skuCount}</strong> SP ({sharePct}%)
                </span>
              </div>
              <div className="h-2 w-full bg-[#F2EFE9] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${widthPct}%`, backgroundColor: r.color }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#666560] tabular-nums">
                <span>Doanh thu đặt: {formatCompactVND(r.revenue)}</span>
                <span>Tổng niêm yết: {formatCompactVND(r.catalogValue)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. PRICE TIER DISTRIBUTION (Vertical Column Bar Chart)
 * ========================================================================== */
export function PriceTierColumnChart({ products }: { products: Product[] }) {
  const [hoverTier, setHoverTier] = useState<number | null>(null);

  const tiers = [
    { label: '< 5tr', min: 0, max: 5_000_000, color: '#78716C' },
    { label: '5–15tr', min: 5_000_000, max: 15_000_000, color: '#1F7A53' },
    { label: '15–25tr', min: 15_000_000, max: 25_000_000, color: '#B45309' },
    { label: '25–35tr', min: 25_000_000, max: 35_000_000, color: '#1A1A18' },
    { label: '> 35tr', min: 35_000_000, max: Infinity, color: '#9E1B1E' },
  ].map((t) => {
    const matched = products.filter((p) => p.price >= t.min && p.price < t.max);
    return { ...t, count: matched.length, items: matched };
  });

  const maxCount = Math.max(...tiers.map((t) => t.count), 1);

  return (
    <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden flex flex-col h-full">
      <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-[#9E1B1E]" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
            Phân khúc giá sản phẩm
          </h3>
        </div>
        <span className="text-[11px] font-semibold text-[#666560]">Theo giá bán</span>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div className="h-44 flex items-end justify-between gap-3 pt-6 pb-2 border-b border-[#E5E2DC]">
          {tiers.map((t, idx) => {
            const heightPct = (t.count / maxCount) * 100;
            const isHovered = hoverTier === idx;
            return (
              <div
                key={t.label}
                onMouseEnter={() => setHoverTier(idx)}
                onMouseLeave={() => setHoverTier(null)}
                className="flex-1 flex flex-col items-center justify-end h-full cursor-pointer group"
              >
                <span className="text-xs font-bold text-[#1A1A18] mb-1.5 tabular-nums">
                  {t.count}
                </span>
                <div className="w-full max-w-[38px] bg-[#F2EFE9] rounded-t-sm flex items-end h-full overflow-hidden">
                  <div
                    className="w-full rounded-t-sm transition-all duration-300"
                    style={{
                      height: `${Math.max(heightPct, t.count > 0 ? 14 : 3)}%`,
                      backgroundColor: t.color,
                      opacity: isHovered ? 1 : 0.88,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 pt-2.5">
          {tiers.map((t, idx) => (
            <div
              key={t.label}
              className={`flex-1 text-center text-[11px] font-semibold ${
                hoverTier === idx ? 'text-[#9E1B1E]' : 'text-[#666560]'
              }`}
            >
              {t.label}
            </div>
          ))}
        </div>

        <div className="mt-3 text-[11px] text-[#666560] bg-[#F9F8F6] border border-[#E5E2DC] px-3 py-2 rounded-sm truncate">
          {hoverTier !== null && tiers[hoverTier].items.length > 0 ? (
            <span>
              <strong className="text-[#1A1A18]">{tiers[hoverTier].label}:</strong>{' '}
              {tiers[hoverTier].items.map((i) => i.name).join(', ')}
            </span>
          ) : (
            <span>Di chuột vào cột để xem danh sách sản phẩm từng tầm giá</span>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. PAYMENT METHODS & COLLECTION STATUS (Stacked Breakdown + Gauge)
 * ========================================================================== */
export function PaymentMethodChart({ orders }: { orders: Order[] }) {
  const methods: { key: PaymentMethod; label: string; color: string }[] = [
    { key: 'Chuyển khoản', label: 'Chuyển khoản QR', color: '#9E1B1E' },
    { key: 'COD', label: 'Thanh toán khi nhận (COD)', color: '#1A1A18' },
    { key: 'Trả góp 0%', label: 'Trả góp 0% lãi suất', color: '#B45309' },
  ];

  const totalAmount = Math.max(
    orders.reduce((s, o) => s + (o.totalAmount || 0), 0),
    1
  );

  const methodStats = methods.map((m) => {
    const matched = orders.filter((o) => o.paymentMethod === m.key);
    const amount = matched.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const pct = orders.length > 0 ? (matched.length / orders.length) * 100 : 0;
    return { ...m, count: matched.length, amount, pct };
  });

  const paidOrders = orders.filter((o) => o.status === 'Hoàn tất' && o.paymentStatus === 'PAID');
  const paidAmount = paidOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
  const paidPct = orders.length > 0 ? Math.round((paidAmount / totalAmount) * 100) : 0;

  return (
    <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden flex flex-col h-full">
      <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-5 py-3.5 flex items-center gap-2">
        <CreditCard className="w-4 h-4 text-[#9E1B1E]" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
          Phương thức thanh toán
        </h3>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#666560] font-medium">Tỷ trọng theo kênh thanh toán</span>
            <span className="font-bold text-[#1A1A18] tabular-nums">{orders.length} đơn</span>
          </div>
          <div className="h-3 w-full bg-[#F2EFE9] rounded-full overflow-hidden flex">
            {methodStats.map((m) =>
              m.count > 0 ? (
                <div
                  key={m.key}
                  style={{ width: `${m.pct}%`, backgroundColor: m.color }}
                  title={`${m.label}: ${m.count} đơn (${formatVND(m.amount)})`}
                />
              ) : null
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          {methodStats.map((m) => (
            <div key={m.key} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: m.color }}
                />
                <span className="text-[#1A1A18] font-medium truncate">{m.label}</span>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <span className="font-bold text-[#1A1A18]">{formatCompactVND(m.amount)}</span>
                <span className="text-[#666560] ml-1.5">({m.count} đơn)</span>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-[#E5E2DC] space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#666560]">Tiến độ đối soát thu tiền</span>
            <span className="font-bold text-[#1F7A53] tabular-nums">{paidPct}% đã thu</span>
          </div>
          <div className="h-2 w-full bg-[#F2EFE9] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1F7A53] rounded-full transition-all"
              style={{ width: `${paidPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. TOP PRODUCTS RANKING (Horizontal Revenue / Flagship Ranking Chart)
 * ========================================================================== */
export function TopProductsChart({
  products,
  orders,
}: {
  products: Product[];
  orders: Order[];
}) {
  const salesMap = new Map<string, { qty: number; revenue: number }>();

  orders
    .filter((o) => o.status === 'Hoàn tất' && o.paymentStatus === 'PAID')
    .forEach((o) => {
      (o.items || []).forEach((item) => {
        const prev = salesMap.get(item.productId) || { qty: 0, revenue: 0 };
        salesMap.set(item.productId, {
          qty: prev.qty + (item.quantity || 1),
          revenue: prev.revenue + (item.unitPrice || 0) * (item.quantity || 1),
        });
      });
    });

  const ranked = products
    .map((p) => {
      const sold = salesMap.get(p.id) || { qty: 0, revenue: 0 };
      return {
        product: p,
        qty: sold.qty,
        revenue: sold.revenue,
        metric: sold.revenue > 0 ? sold.revenue : p.price,
      };
    })
    .sort((a, b) => {
      if (b.revenue !== a.revenue) return b.revenue - a.revenue;
      return b.product.price - a.product.price;
    })
    .slice(0, 5);

  const maxMetric = Math.max(...ranked.map((r) => r.metric), 1);

  return (
    <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden flex flex-col h-full">
      <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-[#9E1B1E]" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
            Top 5 Sản phẩm Doanh thu & Chủ lực
          </h3>
        </div>
        <span className="text-[11px] font-semibold text-[#666560]">Xếp hạng thực tế</span>
      </div>

      <div className="p-5 flex-1 space-y-3.5">
        {ranked.map((item, idx) => {
          const barPct = Math.max((item.metric / maxMetric) * 100, 12);
          return (
            <div key={item.product.id} className="flex items-center gap-3">
              <span
                className={`w-6 h-6 rounded-sm text-[11px] font-bold flex items-center justify-center shrink-0 ${
                  idx === 0
                    ? 'bg-[#9E1B1E] text-white'
                    : idx === 1
                    ? 'bg-[#1A1A18] text-white'
                    : 'bg-[#F2EFE9] text-[#1A1A18]'
                }`}
              >
                {idx + 1}
              </span>
              <div className="w-10 h-10 rounded-sm border border-[#E5E2DC] overflow-hidden shrink-0 bg-[#F9F8F6]">
                <SmartImage
                  src={item.product.image}
                  alt={item.product.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1A1A18] truncate">
                    {item.product.name}
                  </span>
                  <span className="font-bold text-[#9E1B1E] shrink-0 tabular-nums">
                    {item.revenue > 0
                      ? formatVND(item.revenue)
                      : formatVND(item.product.price)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-[#F2EFE9] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: item.revenue > 0 ? '#9E1B1E' : '#78716C',
                      }}
                    />
                  </div>
                  <span className="text-[11px] text-[#666560] w-20 text-right shrink-0 tabular-nums">
                    {item.qty > 0 ? `Đã bán: ${item.qty}` : 'Niêm yết'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. SYSTEM & INVENTORY HEALTH (Multi-Metric Progress Bars)
 * ========================================================================== */
export function OperationalHealthChart({
  products,
  brands,
  articles,
  appointments,
}: {
  products: Product[];
  brands: BrandCategory[];
  articles: Article[];
  appointments: Appointment[];
}) {
  const inStockCount = products.filter((p) => p.inStock).length;
  const visibleProducts = products.filter((p) => p.isVisible).length;
  const visibleBrands = brands.filter((b) => b.isVisible).length;
  const visibleArticles = articles.filter((a) => a.isVisible).length;
  const confirmedAppts = appointments.filter((a) => a.status !== 'Chờ xác nhận').length;

  const metrics = [
    {
      label: 'Tỷ lệ sản phẩm sẵn hàng (In-stock)',
      current: inStockCount,
      total: products.length,
      color: '#1F7A53',
    },
    {
      label: 'Sản phẩm đang hiển thị Storefront',
      current: visibleProducts,
      total: products.length,
      color: '#9E1B1E',
    },
    {
      label: 'Danh mục thương hiệu kích hoạt',
      current: visibleBrands,
      total: brands.length,
      color: '#1A1A18',
    },
    {
      label: 'Bài viết Tạp chí xuất bản công khai',
      current: visibleArticles,
      total: articles.length,
      color: '#B45309',
    },
    {
      label: 'Lịch hẹn trải nghiệm đã xử lý',
      current: confirmedAppts,
      total: appointments.length,
      color: '#78716C',
    },
  ];

  return (
    <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden flex flex-col h-full">
      <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-5 py-3.5 flex items-center gap-2">
        <Activity className="w-4 h-4 text-[#9E1B1E]" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
          Chỉ số Vận hành Kho & CMS
        </h3>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between space-y-3.5">
        {metrics.map((m) => {
          const pct = m.total > 0 ? Math.round((m.current / m.total) * 100) : 100;
          return (
            <div key={m.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#1A1A18] font-medium">{m.label}</span>
                <span className="font-bold text-[#1A1A18] tabular-nums">
                  {m.current}/{m.total}{' '}
                  <span className="text-[#666560] font-normal">
                    ({m.total > 0 ? `${pct}%` : '0%'})
                  </span>
                </span>
              </div>
              <div className="h-2 w-full bg-[#F2EFE9] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${m.total > 0 ? pct : 0}%`,
                    backgroundColor: m.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
