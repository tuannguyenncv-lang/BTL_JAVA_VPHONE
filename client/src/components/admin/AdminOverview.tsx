import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ListOrdered,
  Package,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  apiGetAppointments,
  apiGetArticles,
  apiGetBrands,
  apiGetOrders,
  apiGetOverview,
  apiGetProducts,
  OverviewStats,
} from '../../api';
import {
  Appointment,
  Article,
  BrandCategory,
  Order,
  Product,
} from '../../types/cms';
import { formatVND } from '../../utils/storeLogic';
import {
  CategoryBreakdownChart,
  OperationalHealthChart,
  OrderStatusDonutChart,
  PaymentMethodChart,
  PriceTierColumnChart,
  RevenueTimelineChart,
  TimeRangeKey,
  TopProductsChart,
} from './DashboardCharts';

function filterOrdersByRange(orders: Order[], range: TimeRangeKey): Order[] {
  if (range === 'all') return orders;
  const now = new Date();
  if (range === 'year') {
    const y = now.getFullYear();
    return orders.filter((o) => {
      const d = new Date(o.createdAt);
      return !isNaN(d.getTime()) && d.getFullYear() === y;
    });
  }
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const cutoff = new Date(now.getTime() - days * 86_400_000);
  return orders.filter((o) => {
    const d = new Date(o.createdAt);
    return !isNaN(d.getTime()) && d >= cutoff;
  });
}

export function AdminOverview() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<BrandCategory[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [range, setRange] = useState<TimeRangeKey>('30d');
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, ordersRes, productsRes, brandsRes, articlesRes, apptsRes] =
        await Promise.all([
          apiGetOverview(),
          apiGetOrders({ sortBy: 'createdAt', sortDir: 'desc' }),
          apiGetProducts(),
          apiGetBrands(),
          apiGetArticles(),
          apiGetAppointments(),
        ]);

      if (statsRes.success && statsRes.data) setStats(statsRes.data);
      if (ordersRes.success && ordersRes.data) setOrders(ordersRes.data);
      if (productsRes.success && productsRes.data) setProducts(productsRes.data);
      if (brandsRes.success && brandsRes.data) setBrands(brandsRes.data);
      if (articlesRes.success && articlesRes.data) setArticles(articlesRes.data);
      if (apptsRes.success && apptsRes.data) setAppointments(apptsRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredOrders = useMemo(
    () => filterOrdersByRange(orders, range),
    [orders, range]
  );

  const validRevenue = useMemo(
    () =>
      filteredOrders
        .filter((o) => o.status === 'Hoàn tất' && o.paymentStatus === 'PAID')
        .reduce((sum, o) => sum + (o.totalAmount || 0), 0),
    [filteredOrders]
  );

  const uniqueCustomers = useMemo(() => {
    const set = new Set<string>();
    orders.forEach((o) => {
      if (o.customerPhone) set.add(o.customerPhone.trim());
      else if (o.customerName) set.add(o.customerName.trim());
    });
    appointments.forEach((a) => {
      if (a.customerPhone) set.add(a.customerPhone.trim());
    });
    return set.size;
  }, [orders, appointments]);

  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);
  const inStockCount = useMemo(
    () => products.filter((p) => p.inStock).length,
    [products]
  );

  return (
    <div className="space-y-6 w-full">
      {/* Top Page Header + Global Time Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9E1B1E]">
            Báo cáo & Phân tích
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1A1A18] tracking-tight mt-0.5">
            Tổng quan hệ thống
          </h1>
          <p className="text-xs sm:text-sm text-[#666560] mt-0.5">
            Thống kê tổng thể hoạt động kinh doanh, đơn hàng và danh mục sản phẩm
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <div className="relative inline-flex items-center bg-white border border-[#E5E2DC] hover:border-[#1A1A18] transition-colors rounded-sm px-3 h-9">
            <Calendar className="w-3.5 h-3.5 text-[#9E1B1E] mr-2 shrink-0" />
            <select
              aria-label="Kỳ thống kê"
              value={range}
              onChange={(e) => setRange(e.target.value as TimeRangeKey)}
              className="text-xs font-semibold text-[#1A1A18] bg-transparent focus:outline-none cursor-pointer pr-2"
            >
              <option value="7d">7 ngày gần nhất</option>
              <option value="30d">30 ngày gần nhất</option>
              <option value="90d">90 ngày gần nhất</option>
              <option value="year">Trong năm nay</option>
              <option value="all">Toàn thời gian</option>
            </select>
          </div>

          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards with Mini Sparklines — Editorial Storefront Palette */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 w-full">
        {/* KPI 1: Revenue */}
        <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm flex items-center justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-sm bg-[#FDF2F2] border border-[#F5D5D6] text-[#9E1B1E] flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
                Doanh thu
              </p>
              <p className="text-lg sm:text-xl font-bold text-[#9E1B1E] tabular-nums truncate mt-0.5">
                {formatVND(range === 'all' && stats ? stats.totalRevenue : validRevenue)}
              </p>
              <p className="text-[11px] font-medium text-[#666560] mt-1 tabular-nums">
                TB đơn:{' '}
                {filteredOrders.length > 0
                  ? formatVND(Math.round(validRevenue / filteredOrders.length))
                  : '0 ₫'}
              </p>
            </div>
          </div>
          <svg viewBox="0 0 80 40" className="w-20 h-10 shrink-0 hidden sm:block">
            <defs>
              <linearGradient id="kpiRev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9E1B1E" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#9E1B1E" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M2 34 L16 28 L30 30 L44 20 L60 15 L78 6 L78 38 L2 38 Z"
              fill="url(#kpiRev)"
            />
            <path
              d="M2 34 L16 28 L30 30 L44 20 L60 15 L78 6"
              fill="none"
              stroke="#9E1B1E"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* KPI 2: Orders */}
        <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm flex items-center justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-sm bg-[#F2EFE9] border border-[#E5E2DC] text-[#1A1A18] flex items-center justify-center shrink-0">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
                Đơn hàng
              </p>
              <p className="text-lg sm:text-xl font-bold text-[#1A1A18] tabular-nums mt-0.5">
                {filteredOrders.length}
              </p>
              <p className="text-[11px] font-semibold text-[#B45309] mt-1">
                {stats?.pendingOrderCount || 0} đơn chờ xác nhận
              </p>
            </div>
          </div>
          <svg viewBox="0 0 64 36" className="w-16 h-9 shrink-0 hidden sm:block">
            {[14, 20, 16, 26, 22, 32, 28].map((h, i) => (
              <rect
                key={i}
                x={i * 9 + 2}
                y={36 - h}
                width="5"
                height={h}
                rx="1"
                fill={i >= 5 ? '#1A1A18' : '#D6D3CD'}
              />
            ))}
          </svg>
        </div>

        {/* KPI 3: Customers & Interactions */}
        <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm flex items-center justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-sm bg-[#ECFDF5] border border-[#D1FAE5] text-[#1F7A53] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
                Khách hàng & Hẹn
              </p>
              <p className="text-lg sm:text-xl font-bold text-[#1A1A18] tabular-nums mt-0.5">
                {uniqueCustomers}{' '}
                <span className="text-xs font-medium text-[#666560]">
                  ({appointments.length} hẹn)
                </span>
              </p>
              <p className="text-[11px] font-medium text-[#1F7A53] mt-1">
                {articles.length} bài Tạp chí Công nghệ
              </p>
            </div>
          </div>
          <svg viewBox="0 0 64 36" className="w-16 h-9 shrink-0 hidden sm:block">
            {[12, 18, 24, 19, 28, 25, 33].map((h, i) => (
              <rect
                key={i}
                x={i * 9 + 2}
                y={36 - h}
                width="5"
                height={h}
                rx="1"
                fill={i >= 4 ? '#1F7A53' : '#BBF7D0'}
              />
            ))}
          </svg>
        </div>

        {/* KPI 4: Products & Brands */}
        <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm flex items-center justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-sm bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
                Sản phẩm
              </p>
              <p className="text-lg sm:text-xl font-bold text-[#1A1A18] tabular-nums mt-0.5">
                {products.length || stats?.productCount || 0}
              </p>
              <p className="text-[11px] font-medium text-[#666560] mt-1">
                {inStockCount}/{products.length} sẵn hàng · {brands.length} hãng
              </p>
            </div>
          </div>
          <svg viewBox="0 0 64 36" className="w-16 h-9 shrink-0 hidden sm:block">
            {[18, 24, 20, 28, 30, 26, 34].map((h, i) => (
              <rect
                key={i}
                x={i * 9 + 2}
                y={36 - h}
                width="5"
                height={h}
                rx="1"
                fill={i >= 4 ? '#B45309' : '#FDE68A'}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* CHART ROW 1: Revenue Timeline (8 cols) + Order Status Donut (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 w-full">
        <div className="xl:col-span-8">
          <RevenueTimelineChart
            orders={orders}
            range={range}
            onRangeChange={setRange}
          />
        </div>
        <div className="xl:col-span-4">
          <OrderStatusDonutChart orders={filteredOrders} />
        </div>
      </div>

      {/* CHART ROW 2: Category Share + Price Tiers + Payment Methods (3 equal cols) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 w-full">
        <CategoryBreakdownChart products={products} orders={filteredOrders} />
        <PriceTierColumnChart products={products} />
        <PaymentMethodChart orders={filteredOrders} />
      </div>

      {/* CHART ROW 3: Top 5 Products (7 cols) + Operational & CMS Health (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 w-full">
        <div className="xl:col-span-7">
          <TopProductsChart products={products} orders={filteredOrders} />
        </div>
        <div className="xl:col-span-5">
          <OperationalHealthChart
            products={products}
            brands={brands}
            articles={articles}
            appointments={appointments}
          />
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white border border-[#E5E2DC] rounded-sm overflow-hidden w-full">
        <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ListOrdered className="w-4 h-4 text-[#9E1B1E]" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
              Đơn hàng gần đây
            </h2>
          </div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E1B1E] hover:text-[#7A1215] cursor-pointer"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-[#666560]">Đang tải dữ liệu...</div>
        ) : recentOrders.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#666560]">
            Chưa có đơn hàng nào được ghi nhận.
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E2DC] text-[11px] font-semibold uppercase tracking-wider text-[#666560] bg-[#F9F8F6]">
                  <th className="py-3 px-4">Mã đơn</th>
                  <th className="py-3 px-4">Khách hàng</th>
                  <th className="py-3 px-4">Sản phẩm</th>
                  <th className="py-3 px-4">Tổng tiền</th>
                  <th className="py-3 px-4">Hình thức</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC] text-xs">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#FAF9F7] transition-colors">
                    <td className="py-3 px-4 font-bold text-[#1A1A18] tabular-nums">
                      {order.orderCode}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#1A1A18]">{order.customerName}</p>
                      <p className="text-[#666560] tabular-nums">{order.customerPhone}</p>
                    </td>
                    <td className="py-3 px-4 max-w-xs truncate text-[#666560]">
                      {order.items.map((i) => `${i.name} (x${i.quantity})`).join(', ')}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#9E1B1E] tabular-nums">
                      {formatVND(order.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-[#666560]">{order.paymentMethod}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-sm ${
                          order.status === 'Chờ xác nhận'
                            ? 'bg-amber-100 text-amber-800'
                            : order.status === 'Đã xác nhận'
                            ? 'bg-stone-200 text-stone-800'
                            : order.status === 'Đang giao 2H'
                            ? 'bg-[#FDF2F2] text-[#9E1B1E]'
                            : order.status === 'Hoàn tất'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#666560] tabular-nums">
                      {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
