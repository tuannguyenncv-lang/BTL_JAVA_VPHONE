import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Eye, Trash2, X, Phone, MapPin, CreditCard, Clock, Calendar, FileSpreadsheet } from 'lucide-react';
import {
  apiGetOrders,
  apiSaveOrder,
  apiDeleteOrder,
  apiGetAppointments,
  apiSaveAppointment,
  apiDeleteAppointment,
} from '../../api';
import type { Appointment, AppointmentStatus, Order, OrderStatus, SortDirection } from '../../types/cms';
import { formatVND } from '../../utils/storeLogic';
import { DataTable, DataTableColumn } from '../common/DataTable';
import { Pagination } from '../common/Pagination';
import { SearchFilterBar } from '../common/SearchFilterBar';
import { ExcelExportModal } from '../common/ExcelExportModal';
import type { ExcelFieldDef } from '../../utils/excelExport';

const ORDER_STATUSES: OrderStatus[] = [
  'Chờ xác nhận',
  'Đã xác nhận',
  'Đang giao 2H',
  'Hoàn tất',
  'Đã hủy',
];

const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'Chờ xác nhận',
  'Đã đặt lịch',
  'Hoàn tất',
];

export function AdminOrders() {
  const [subTab, setSubTab] = useState<'orders' | 'appointments'>('orders');

  // Orders state
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersTotal, setOrdersTotal] = useState(0);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('createdAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  // Appointments state
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [apptPage, setApptPage] = useState(1);
  const [apptPageSize, setApptPageSize] = useState(20);

  // Modals state
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [deletingOrder, setDeletingOrder] = useState<Order | null>(null);
  const [deletingAppointment, setDeletingAppointment] = useState<Appointment | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const orderExportFields = useMemo<ExcelFieldDef<Order>[]>(
    () => [
      { key: 'stt', label: 'STT', type: 'number', width: 55, getValue: (_, i) => i + 1 },
      { key: 'orderCode', label: 'Mã đơn hàng', width: 115, getValue: (o) => o.orderCode },
      { key: 'customerName', label: 'Khách hàng', width: 165, getValue: (o) => o.customerName },
      { key: 'customerPhone', label: 'Số điện thoại', width: 120, getValue: (o) => o.customerPhone },
      { key: 'customerAddress', label: 'Địa chỉ giao hàng', width: 260, getValue: (o) => o.customerAddress },
      {
        key: 'items',
        label: 'Sản phẩm đặt mua',
        width: 300,
        getValue: (o) =>
          (o.items || [])
            .map((i) => `${i.name} (${i.storage} - ${i.colorName}) x${i.quantity}`)
            .join('; '),
      },
      {
        key: 'itemCount',
        label: 'Tổng SL',
        type: 'number',
        width: 80,
        getValue: (o) => (o.items || []).reduce((s, i) => s + (i.quantity || 1), 0),
      },
      { key: 'subtotal', label: 'Tạm tính', type: 'currency', width: 135, defaultSelected: false, getValue: (o) => o.subtotal },
      { key: 'shippingFee', label: 'Phí giao hàng', type: 'currency', width: 120, defaultSelected: false, getValue: (o) => o.shippingFee },
      { key: 'totalAmount', label: 'Tổng thanh toán', type: 'currency', width: 145, getValue: (o) => o.totalAmount },
      { key: 'paymentMethod', label: 'Phương thức TT', width: 130, getValue: (o) => o.paymentMethod },
      {
        key: 'paymentStatus',
        label: 'TT Thanh toán',
        width: 130,
        getValue: (o) => (o.paymentStatus === 'PAID' ? 'Đã thanh toán' : 'Chưa thanh toán'),
      },
      { key: 'status', label: 'Trạng thái đơn', width: 130, getValue: (o) => o.status },
      {
        key: 'createdAt',
        label: 'Thời gian đặt',
        width: 145,
        getValue: (o) => new Date(o.createdAt).toLocaleString('vi-VN'),
      },
      { key: 'note', label: 'Ghi chú khách', width: 200, defaultSelected: false, getValue: (o) => o.note || '' },
    ],
    []
  );

  const appointmentExportFields = useMemo<ExcelFieldDef<Appointment>[]>(
    () => [
      { key: 'stt', label: 'STT', type: 'number', width: 55, getValue: (_, i) => i + 1 },
      { key: 'customerName', label: 'Khách hàng', width: 170, getValue: (a) => a.customerName },
      { key: 'customerPhone', label: 'Số điện thoại', width: 125, getValue: (a) => a.customerPhone },
      { key: 'showroom', label: 'Showroom hẹn', width: 220, getValue: (a) => a.showroom },
      { key: 'productInterest', label: 'Sản phẩm quan tâm', width: 220, getValue: (a) => a.productInterest },
      { key: 'date', label: 'Ngày hẹn', width: 115, getValue: (a) => a.date },
      { key: 'timeSlot', label: 'Khung giờ', width: 120, getValue: (a) => a.timeSlot },
      { key: 'status', label: 'Trạng thái', width: 130, getValue: (a) => a.status },
      { key: 'note', label: 'Ghi chú', width: 220, defaultSelected: false, getValue: (a) => a.note || '' },
    ],
    []
  );

  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const res = await apiGetOrders({
        q: searchQuery.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        sortBy,
        sortDir,
      });
      if (res.success && res.data) {
        setOrders(res.data);
        setOrdersTotal(res.total ?? res.data.length);
      }
    } finally {
      setOrdersLoading(false);
    }
  }, [searchQuery, statusFilter, sortBy, sortDir]);

  const fetchAppointments = useCallback(async () => {
    setAppointmentsLoading(true);
    try {
      const res = await apiGetAppointments();
      if (res.success && res.data) {
        setAppointments(res.data);
      }
    } finally {
      setAppointmentsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (subTab === 'orders') {
      fetchOrders();
    } else {
      fetchAppointments();
    }
  }, [subTab, fetchOrders, fetchAppointments]);

  const handleSort = (columnKey: string) => {
    if (sortBy === columnKey) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(columnKey);
      setSortDir('asc');
    }
  };

  const handleUpdateOrderStatus = async (order: Order, newStatus: OrderStatus) => {
    const updated = { ...order, status: newStatus };
    await apiSaveOrder(updated);
    if (viewingOrder && viewingOrder.id === order.id) {
      setViewingOrder(updated);
    }
    await fetchOrders();
  };

  const handleDeleteOrder = async () => {
    if (!deletingOrder) return;
    await apiDeleteOrder(deletingOrder.id);
    setDeletingOrder(null);
    if (viewingOrder && viewingOrder.id === deletingOrder.id) {
      setViewingOrder(null);
    }
    await fetchOrders();
  };

  const handleUpdateAppointmentStatus = async (apt: Appointment, newStatus: AppointmentStatus) => {
    const updated = { ...apt, status: newStatus };
    await apiSaveAppointment(updated);
    await fetchAppointments();
  };

  const handleDeleteAppointment = async () => {
    if (!deletingAppointment) return;
    await apiDeleteAppointment(deletingAppointment.id);
    setDeletingAppointment(null);
    await fetchAppointments();
  };

  const orderColumns: DataTableColumn<Order>[] = [
    {
      key: 'orderCode',
      label: 'Mã đơn',
      render: (o) => (
        <span className="font-bold text-[#1A1A18] tabular-nums text-xs">
          {o.orderCode}
        </span>
      ),
    },
    {
      key: 'customerName',
      label: 'Khách hàng',
      render: (o) => (
        <div>
          <p className="font-semibold text-[#1A1A18] text-xs">{o.customerName}</p>
          <p className="text-[11px] text-[#666560] tabular-nums">{o.customerPhone}</p>
        </div>
      ),
    },
    {
      key: 'items',
      label: 'Sản phẩm đặt mua',
      render: (o) => (
        <div className="max-w-xs text-xs text-[#666560] line-clamp-2">
          {o.items.map((i) => `${i.name} (x${i.quantity})`).join(', ')}
        </div>
      ),
    },
    {
      key: 'totalAmount',
      label: 'Tổng tiền',
      sortable: true,
      render: (o) => (
        <span className="font-bold text-[#9E1B1E] tabular-nums text-xs">
          {formatVND(o.totalAmount)}
        </span>
      ),
    },
    {
      key: 'paymentMethod',
      label: 'Thanh toán',
      render: (o) => (
        <div className="flex flex-col gap-1">
          <span className="inline-block px-2 py-0.5 text-[11px] bg-[#F2EFE9] text-[#1A1A18] rounded-sm w-fit">
            {o.paymentMethod}
          </span>
          <span
            className={`inline-block px-2 py-0.5 text-[10px] font-semibold rounded-sm w-fit ${
              o.paymentStatus === 'PAID'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
          >
            {o.paymentStatus === 'PAID' ? 'Đã thanh toán' : 'Chưa thanh toán'}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái xử lý',
      render: (o) => (
        <select
          value={o.status}
          onChange={(e) => handleUpdateOrderStatus(o, e.target.value as OrderStatus)}
          className={`text-xs font-semibold px-2 py-1 border rounded-sm focus:outline-none cursor-pointer ${
            o.status === 'Chờ xác nhận'
              ? 'bg-amber-50 text-amber-800 border-amber-300'
              : o.status === 'Đã xác nhận'
              ? 'bg-blue-50 text-blue-800 border-blue-300'
              : o.status === 'Đang giao 2H'
              ? 'bg-purple-50 text-purple-800 border-purple-300'
              : o.status === 'Hoàn tất'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : 'bg-red-50 text-red-800 border-red-300'
          }`}
        >
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'createdAt',
      label: 'Thời gian',
      sortable: true,
      render: (o) => (
        <span className="text-[11px] text-[#666560] tabular-nums">
          {new Date(o.createdAt).toLocaleString('vi-VN')}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Thao tác',
      align: 'right',
      render: (o) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => setViewingOrder(o)}
            title="Xem chi tiết đơn hàng"
            className="p-1.5 text-[#666560] hover:text-[#9E1B1E] hover:bg-[#F2EFE9] rounded-sm transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeletingOrder(o)}
            title="Xóa đơn hàng"
            className="p-1.5 text-[#666560] hover:text-red-600 hover:bg-red-50 rounded-sm transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4 text-red-500" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4 w-full">
      {/* Subtab navigation */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 border border-[#E5E2DC] rounded-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('orders')}
            className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border rounded-sm cursor-pointer transition-colors ${
              subTab === 'orders'
                ? 'bg-[#9E1B1E] text-white border-[#9E1B1E]'
                : 'bg-[#F9F8F6] text-[#1A1A18] border-[#E5E2DC] hover:bg-[#F2EFE9]'
            }`}
          >
            Đơn hàng giao tận nơi ({ordersTotal})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('appointments')}
            className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border rounded-sm cursor-pointer transition-colors ${
              subTab === 'appointments'
                ? 'bg-[#9E1B1E] text-white border-[#9E1B1E]'
                : 'bg-[#F9F8F6] text-[#1A1A18] border-[#E5E2DC] hover:bg-[#F2EFE9]'
            }`}
          >
            Lịch hẹn trải nghiệm ({appointments.length})
          </button>
        </div>
        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-white border border-[#E5E2DC] hover:border-[#1A1A18] text-[#1A1A18] text-xs font-semibold rounded-sm cursor-pointer whitespace-nowrap transition-colors"
        >
          <FileSpreadsheet className="w-4 h-4 text-[#1F7A53]" />
          <span>
            {subTab === 'orders' ? 'Kết xuất Excel Đơn hàng' : 'Kết xuất Excel Lịch hẹn'}
          </span>
        </button>
      </div>

      {subTab === 'orders' ? (
        <>
          {/* Full-width Search Filter Bar */}
          <SearchFilterBar
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            placeholder="Tìm theo mã đơn hàng, tên khách hàng, số điện thoại..."
            totalLabel={`Tổng cộng: ${ordersTotal} đơn hàng`}
            filters={
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 px-3 text-xs font-medium border border-[#E2DFD8] rounded-lg bg-white focus:outline-none focus:border-[#9E1B1E]"
              >
                <option value="all">Tất cả trạng thái</option>
                {ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            }
          />

          {/* Full-width DataTable */}
          <div className="w-full bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
            <DataTable
              columns={orderColumns}
              data={orders}
              rowKey={(o) => o.id}
              sortBy={sortBy}
              sortDir={sortDir}
              onSort={handleSort}
              isLoading={ordersLoading}
              emptyMessage="Không có đơn hàng nào phù hợp với bộ lọc."
            />
          </div>
        </>
      ) : (
        /* Showroom appointments */
        <div className="w-full bg-white border border-[#E5E2DC] rounded-sm p-4 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E2DC]">
            <h3 className="font-bold text-sm uppercase tracking-wider text-[#1A1A18]">
              Danh sách lịch hẹn trải nghiệm tại Showroom
            </h3>
            <span className="text-xs text-[#666560]">Tổng: {appointments.length} lịch</span>
          </div>

          {appointmentsLoading ? (
            <div className="p-8 text-center text-xs text-[#666560]">Đang tải dữ liệu...</div>
          ) : appointments.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#666560]">
              Chưa có khách hàng nào đặt lịch hẹn tại showroom.
            </div>
          ) : (
            <div className="divide-y divide-[#E5E2DC]">
              {appointments
                .slice((apptPage - 1) * apptPageSize, apptPage * apptPageSize)
                .map((apt) => (
                <div key={apt.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <p className="font-bold text-sm text-[#1A1A18]">{apt.customerName}</p>
                      <span className="text-xs text-[#666560] flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" />
                        <span className="tabular-nums font-medium">{apt.customerPhone}</span>
                      </span>
                    </div>
                    <p className="text-xs text-[#1A1A18]">
                      Showroom: <strong>{apt.showroom}</strong> · Sản phẩm quan tâm: <span className="text-[#9E1B1E] font-medium">{apt.productInterest}</span>
                    </p>
                    <p className="text-[11px] text-[#666560] flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> {apt.date}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {apt.timeSlot}
                      </span>
                    </p>
                    {apt.note && (
                      <p className="text-xs italic text-[#666560] bg-[#F9F8F6] p-2 rounded-sm mt-1">
                        Ghi chú: {apt.note}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <select
                      value={apt.status}
                      onChange={(e) => handleUpdateAppointmentStatus(apt, e.target.value as AppointmentStatus)}
                      className="text-xs font-semibold px-2.5 py-1.5 border border-[#E5E2DC] rounded-sm bg-white focus:outline-none focus:border-[#9E1B1E]"
                    >
                      {APPOINTMENT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setDeletingAppointment(apt)}
                      className="p-1.5 text-[#666560] hover:text-red-600 hover:bg-red-50 rounded-sm cursor-pointer"
                      title="Xóa lịch hẹn"
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {appointments.length > 0 && (
            <Pagination
              page={apptPage}
              pageSize={apptPageSize}
              totalItems={appointments.length}
              onPageChange={setApptPage}
              onPageSizeChange={(next) => {
                setApptPageSize(next);
                setApptPage(1);
              }}
            />
          )}
        </div>
      )}

      {/* Order Detail Modal */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E2DC] rounded-lg w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5E2DC] flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm uppercase tracking-wider text-[#1A1A18]">
                  Chi tiết đơn hàng #{viewingOrder.orderCode}
                </h3>
                <p className="text-xs text-[#666560]">
                  Đặt lúc: {new Date(viewingOrder.createdAt).toLocaleString('vi-VN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                className="p-1 text-[#666560] hover:text-[#1A1A18]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              {/* Customer info */}
              <div className="bg-[#F9F8F6] p-4 rounded-sm border border-[#E5E2DC] space-y-1.5">
                <p className="font-bold text-sm text-[#1A1A18]">{viewingOrder.customerName}</p>
                <p className="flex items-center gap-1.5 text-[#1A1A18]">
                  <Phone className="w-3.5 h-3.5 text-[#666560]" />
                  <span className="tabular-nums font-semibold">{viewingOrder.customerPhone}</span>
                </p>
                <p className="flex items-start gap-1.5 text-[#1A1A18]">
                  <MapPin className="w-3.5 h-3.5 text-[#666560] shrink-0 mt-0.5" />
                  <span>{viewingOrder.customerAddress}</span>
                </p>
                <p className="flex items-center gap-1.5 text-[#1A1A18]">
                  <CreditCard className="w-3.5 h-3.5 text-[#666560]" />
                  <span>Thanh toán: <strong>{viewingOrder.paymentMethod}</strong></span>
                </p>
                {viewingOrder.note && (
                  <p className="text-[#666560] pt-1 border-t border-[#E5E2DC]">
                    Ghi chú khách: <em>{viewingOrder.note}</em>
                  </p>
                )}
              </div>

              {/* Items breakdown */}
              <div className="border border-[#E5E2DC] rounded-sm divide-y divide-[#E5E2DC]">
                <div className="p-2.5 bg-[#F2EFE9] font-bold uppercase tracking-wider text-[11px] text-[#1A1A18]">
                  Danh sách sản phẩm ({viewingOrder.items.length})
                </div>
                {viewingOrder.items.map((item, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-[#1A1A18]">{item.name}</p>
                      <p className="text-[#666560] text-[11px]">
                        Hãng: {item.brand} {item.storage ? `· ${item.storage}` : ''} {item.colorName ? `· ${item.colorName}` : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-[#1A1A18] tabular-nums">
                        {formatVND(item.unitPrice * item.quantity)}
                      </p>
                      <p className="text-[11px] text-[#666560] tabular-nums">
                        {formatVND(item.unitPrice)} x {item.quantity}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total calculations */}
              <div className="space-y-1.5 pt-2 border-t border-[#E5E2DC]">
                <div className="flex justify-between text-[#666560]">
                  <span>Tạm tính hàng hóa:</span>
                  <span className="tabular-nums font-semibold">{formatVND(viewingOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#666560]">
                  <span>Phí giao hỏa tốc 2H:</span>
                  <span className="tabular-nums font-semibold">
                    {viewingOrder.shippingFee === 0 ? 'Miễn phí VIP' : formatVND(viewingOrder.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#1A1A18] pt-2 border-t border-[#E5E2DC]">
                  <span>Tổng tiền thanh toán:</span>
                  <span className="text-[#9E1B1E] tabular-nums">{formatVND(viewingOrder.totalAmount)}</span>
                </div>
              </div>

              {/* Status updater */}
              <div className="pt-3 border-t border-[#E5E2DC] flex items-center justify-between">
                <span className="font-semibold text-[#1A1A18]">Trạng thái đơn hàng:</span>
                <select
                  value={viewingOrder.status}
                  onChange={(e) => handleUpdateOrderStatus(viewingOrder, e.target.value as OrderStatus)}
                  className="px-3 py-1.5 text-xs font-semibold border border-[#E5E2DC] rounded-sm bg-white focus:outline-none focus:border-[#9E1B1E]"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#F9F8F6] border-t border-[#E5E2DC] flex justify-end">
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                className="px-4 py-2 text-xs font-semibold bg-[#1A1A18] text-white rounded-sm hover:bg-neutral-800"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Order Confirmation Modal */}
      {deletingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E2DC] rounded-lg w-full max-w-md p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-base text-[#1A1A18]">Xác nhận xóa đơn hàng</h3>
            <p className="text-xs text-[#666560]">
              Bạn có chắc chắn muốn xóa đơn hàng{' '}
              <strong className="text-[#1A1A18]">#{deletingOrder.orderCode}</strong> của khách hàng{' '}
              <strong className="text-[#1A1A18]">{deletingOrder.customerName}</strong>? Thao tác này không thể hoàn tác.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingOrder(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] text-[#1A1A18] rounded-sm hover:bg-[#F2EFE9]"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleDeleteOrder}
                className="px-4 py-2 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-sm"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Appointment Confirmation Modal */}
      {deletingAppointment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E2DC] rounded-lg w-full max-w-md p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-base text-[#1A1A18]">Xác nhận xóa lịch hẹn</h3>
            <p className="text-xs text-[#666560]">
              Bạn có chắc chắn muốn xóa lịch hẹn của khách hàng{' '}
              <strong className="text-[#1A1A18]">{deletingAppointment.customerName}</strong>?
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingAppointment(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] text-[#1A1A18] rounded-sm hover:bg-[#F2EFE9]"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleDeleteAppointment}
                className="px-4 py-2 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-sm"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'orders' ? (
        <ExcelExportModal
          isOpen={exportOpen}
          onClose={() => setExportOpen(false)}
          title="Kết xuất Danh sách Đơn đặt hàng"
          sheetName="DonHang"
          fileNamePrefix="VPhone_Don_Hang"
          data={orders}
          fields={orderExportFields}
        />
      ) : (
        <ExcelExportModal
          isOpen={exportOpen}
          onClose={() => setExportOpen(false)}
          title="Kết xuất Danh sách Lịch hẹn Showroom"
          sheetName="LichHen"
          fileNamePrefix="VPhone_Lich_Hen"
          data={appointments}
          fields={appointmentExportFields}
        />
      )}
    </div>
  );
}
