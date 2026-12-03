import React, { useEffect, useState } from 'react';
import { ArrowRight, Package, ShoppingCart, Layers, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiGetOverview, apiGetOrders, OverviewStats } from '../../services/api';
import { Order } from '../../types/cms';
import { formatVND } from '../../utils/storeLogic';

export function AdminOverview() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, ordersRes] = await Promise.all([
        apiGetOverview(),
        apiGetOrders({ sortBy: 'createdAt', sortDir: 'desc' }),
      ]);
      if (statsRes.success && statsRes.data) {
        setStats(statsRes.data);
      }
      if (ordersRes.success && ordersRes.data) {
        setRecentOrders(ordersRes.data.slice(0, 5));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="space-y-8 w-full">
      {/* 4 KPI Blocks — single-elevation hairline borders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 w-full">
        <div className="bg-white border border-[#E5E2DC] p-5 rounded-sm space-y-2">
          <div className="flex items-center justify-between text-[#666560]">
            <p className="text-xs font-semibold uppercase tracking-wider">
              Doanh thu ghi nhận
            </p>
            <TrendingUp className="w-4 h-4 text-[#9E1B1E]" />
          </div>
          <p className="text-2xl font-bold text-[#9E1B1E] tabular-nums">
            {stats ? formatVND(stats.totalRevenue) : '0 ₫'}
          </p>
          <p className="text-xs text-[#666560] tabular-nums">
            Từ {stats?.orderCount || 0} đơn hàng hệ thống
          </p>
        </div>

        <div className="bg-white border border-[#E5E2DC] p-5 rounded-sm space-y-2">
          <div className="flex items-center justify-between text-[#666560]">
            <p className="text-xs font-semibold uppercase tracking-wider">
              Đơn hàng chờ xử lý
            </p>
            <ShoppingCart className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-[#1A1A18] tabular-nums">
            {stats?.pendingOrderCount || 0}
          </p>
          <p className="text-xs text-[#666560]">
            Cần gọi xác nhận & điều phối giao 2H
          </p>
        </div>

        <div className="bg-white border border-[#E5E2DC] p-5 rounded-sm space-y-2">
          <div className="flex items-center justify-between text-[#666560]">
            <p className="text-xs font-semibold uppercase tracking-wider">
              Sản phẩm & Phụ kiện
            </p>
            <Package className="w-4 h-4 text-[#1A1A18]" />
          </div>
          <p className="text-2xl font-bold text-[#1A1A18] tabular-nums">
            {stats?.productCount || 0}
          </p>
          <p className="text-xs text-[#666560]">
            Đang quản lý trên toàn bộ danh mục
          </p>
        </div>

        <div className="bg-white border border-[#E5E2DC] p-5 rounded-sm space-y-2">
          <div className="flex items-center justify-between text-[#666560]">
            <p className="text-xs font-semibold uppercase tracking-wider">
              Thương hiệu & Lịch hẹn
            </p>
            <Layers className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-[#1A1A18] tabular-nums">
            {stats?.brandCount || 0} hãng · {stats?.appointmentCount || 0} hẹn
          </p>
          <p className="text-xs text-[#666560]">
            {stats?.articleCount || 0} bài viết tạp chí công nghệ
          </p>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white border border-[#E5E2DC] rounded-sm w-full">
        <div className="px-6 py-4 border-b border-[#E5E2DC] flex items-center justify-between gap-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#1A1A18]">
            Đơn hàng gần đây
          </h2>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E1B1E] hover:text-[#7A1215] cursor-pointer"
          >
            <span>Quản lý tất cả đơn hàng</span>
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
                            ? 'bg-blue-100 text-blue-800'
                            : order.status === 'Đang giao 2H'
                            ? 'bg-purple-100 text-purple-800'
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
