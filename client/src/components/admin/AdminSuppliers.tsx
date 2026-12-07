import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  FileSpreadsheet,
  PackagePlus,
  Pencil,
  Phone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  apiDeleteSupplier,
  apiGetSuppliers,
  apiSaveSupplier,
} from '../../api';
import type { SortDirection, Supplier, SupplierStatus } from '../../types/cms';
import { formatVND } from '../../utils/storeLogic';
import { DataTable, DataTableColumn } from '../common/DataTable';
import { SearchFilterBar } from '../common/SearchFilterBar';
import { ExcelExportModal } from '../common/ExcelExportModal';
import type { ExcelFieldDef } from '../../utils/excelExport';

const EMPTY_SUPPLIER: Supplier = {
  id: '',
  code: '',
  name: '',
  contactPerson: '',
  phone: '',
  email: '',
  address: '',
  taxCode: '',
  bankAccount: '',
  note: '',
  status: 'Đang hợp tác',
};

export function AdminSuppliers() {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('createdAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const [editing, setEditing] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState<Supplier | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [exportOpen, setExportOpen] = useState(false);

  const fetchSuppliers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiGetSuppliers({
        q: query.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        sortBy,
        sortDir,
      });
      if (res.success && res.data) {
        setSuppliers(res.data);
      }
    } finally {
      setIsLoading(false);
    }
  }, [query, statusFilter, sortBy, sortDir]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  const handleSort = (col: string) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim()) {
      setFormError('Vui lòng nhập tên nhà cung cấp.');
      return;
    }
    setIsSaving(true);
    setFormError('');
    try {
      const res = await apiSaveSupplier(editing);
      if (!res.success) {
        setFormError(res.error || 'Không thể lưu nhà cung cấp.');
        return;
      }
      setEditing(null);
      await fetchSuppliers();
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    await apiDeleteSupplier(deleting.id);
    setDeleting(null);
    await fetchSuppliers();
  };

  const activeCount = useMemo(
    () => suppliers.filter((s) => s.status === 'Đang hợp tác').length,
    [suppliers]
  );
  const totalImportValue = useMemo(
    () =>
      suppliers.reduce((sum, s) => sum + (s.totalImportedAmount || 0), 0),
    [suppliers]
  );

  const exportFields = useMemo<ExcelFieldDef<Supplier>[]>(
    () => [
      { key: 'stt', label: 'STT', type: 'number', width: 55, getValue: (_, i) => i + 1 },
      { key: 'code', label: 'Mã NCC', width: 100, getValue: (s) => s.code },
      { key: 'name', label: 'Tên Nhà cung cấp', width: 240, getValue: (s) => s.name },
      { key: 'contactPerson', label: 'Người liên hệ', width: 150, getValue: (s) => s.contactPerson },
      { key: 'phone', label: 'Số điện thoại', width: 120, getValue: (s) => s.phone },
      { key: 'email', label: 'Email', width: 180, getValue: (s) => s.email },
      { key: 'taxCode', label: 'Mã số thuế', width: 120, getValue: (s) => s.taxCode },
      { key: 'bankAccount', label: 'Tài khoản ngân hàng', width: 200, getValue: (s) => s.bankAccount, defaultSelected: false },
      { key: 'address', label: 'Địa chỉ', width: 260, getValue: (s) => s.address },
      { key: 'importCount', label: 'Số phiếu nhập', type: 'number', width: 100, getValue: (s) => s.importCount || 0 },
      { key: 'totalImportedAmount', label: 'Tổng giá trị nhập', type: 'currency', width: 150, getValue: (s) => s.totalImportedAmount || 0 },
      { key: 'status', label: 'Trạng thái hợp tác', width: 130, getValue: (s) => s.status },
      { key: 'note', label: 'Ghi chú', width: 220, getValue: (s) => s.note, defaultSelected: false },
      {
        key: 'createdAt',
        label: 'Ngày tạo',
        width: 130,
        defaultSelected: false,
        getValue: (s) =>
          s.createdAt ? new Date(s.createdAt).toLocaleDateString('vi-VN') : '',
      },
    ],
    []
  );

  const columns: DataTableColumn<Supplier>[] = [
    {
      key: 'code',
      label: 'Mã NCC',
      sortable: true,
      render: (s) => (
        <span className="font-bold text-[#9E1B1E] text-xs tabular-nums">
          {s.code}
        </span>
      ),
    },
    {
      key: 'name',
      label: 'Nhà cung cấp',
      sortable: true,
      render: (s) => (
        <div className="space-y-0.5 max-w-xs">
          <p className="font-bold text-[#1A1A18] text-xs">{s.name}</p>
          {s.address && (
            <p className="text-[11px] text-[#666560] truncate">{s.address}</p>
          )}
        </div>
      ),
    },
    {
      key: 'contact',
      label: 'Liên hệ',
      render: (s) => (
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-[#1A1A18]">
            {s.contactPerson || '—'}
          </p>
          <p className="text-[11px] text-[#666560] flex items-center gap-1 tabular-nums">
            <Phone className="w-3 h-3 text-[#9E1B1E]" />
            <span>{s.phone || '—'}</span>
          </p>
        </div>
      ),
    },
    {
      key: 'tax',
      label: 'MST & Ngân hàng',
      render: (s) => (
        <div className="space-y-0.5 text-xs">
          <p className="text-[#1A1A18] tabular-nums">
            MST: <strong>{s.taxCode || '—'}</strong>
          </p>
          <p className="text-[11px] text-[#666560] max-w-[180px] truncate">
            {s.bankAccount || 'Chưa cập nhật TK'}
          </p>
        </div>
      ),
    },
    {
      key: 'imports',
      label: ' Thống kê nhập',
      render: (s) => (
        <div className="space-y-0.5 text-xs tabular-nums">
          <p className="font-bold text-[#1A1A18]">
            {formatVND(s.totalImportedAmount || 0)}
          </p>
          <p className="text-[11px] text-[#666560]">
            {s.importCount || 0} phiếu nhập kho
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái',
      sortable: true,
      render: (s) => (
        <span
          className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-sm ${
            s.status === 'Đang hợp tác'
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-stone-200 text-stone-700'
          }`}
        >
          {s.status}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Thao tác',
      align: 'right',
      render: (s) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => navigate(`/admin/imports?supplierId=${encodeURIComponent(s.id)}`)}
            title="Lập phiếu nhập hàng từ Nhà cung cấp này"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-[#FDF2F2] text-[#9E1B1E] border border-[#F5D5D6] hover:bg-[#9E1B1E] hover:text-white rounded-sm transition-colors cursor-pointer"
          >
            <PackagePlus className="w-3.5 h-3.5" />
            <span>Nhập hàng</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setEditing({ ...s });
            }}
            title="Chỉnh sửa nhà cung cấp"
            className="p-1.5 text-[#666560] hover:text-[#1A1A18] hover:bg-[#F2EFE9] rounded-sm cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleting(s)}
            title="Xóa nhà cung cấp"
            className="p-1.5 text-red-500 hover:bg-red-50 rounded-sm cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 w-full">
      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-sm bg-[#FDF2F2] text-[#9E1B1E] flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
              Tổng Nhà cung cấp
            </p>
            <p className="text-xl font-bold text-[#1A1A18] tabular-nums">
              {suppliers.length}
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-sm bg-[#ECFDF5] text-[#1F7A53] flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
              Đang hợp tác cung ứng
            </p>
            <p className="text-xl font-bold text-[#1F7A53] tabular-nums">
              {activeCount} đối tác
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-sm bg-[#F2EFE9] text-[#1A1A18] flex items-center justify-center shrink-0">
            <PackagePlus className="w-5 h-5 text-[#9E1B1E]" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
              Tổng kim ngạch đã nhập
            </p>
            <p className="text-xl font-bold text-[#9E1B1E] tabular-nums">
              {formatVND(totalImportValue)}
            </p>
          </div>
        </div>
      </div>

      {/* Filter & Actions Toolbar */}
      <SearchFilterBar
        searchValue={query}
        onSearchChange={setQuery}
        placeholder="Tìm theo mã NCC, tên công ty, người liên hệ, SĐT hoặc mã số thuế..."
        totalLabel={`${suppliers.length} nhà cung cấp`}
        filters={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium bg-[#F9F8F6] border border-[#E5E2DC] rounded-lg focus:outline-none focus:border-[#9E1B1E]"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="Đang hợp tác">Đang hợp tác</option>
            <option value="Ngừng hợp tác">Ngừng hợp tác</option>
          </select>
        }
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold border border-[#E5E2DC] bg-white hover:border-[#1A1A18] text-[#1A1A18] rounded-sm cursor-pointer transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#1F7A53]" />
              <span>Kết xuất Excel</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setEditing({ ...EMPTY_SUPPLIER });
              }}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold uppercase tracking-wider bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm Nhà cung cấp</span>
            </button>
          </div>
        }
      />

      {/* Suppliers Table */}
      <DataTable
        columns={columns}
        data={suppliers}
        rowKey={(s) => s.id}
        isLoading={isLoading}
        sortBy={sortBy}
        sortDir={sortDir}
        onSort={handleSort}
        emptyMessage="Chưa có nhà cung cấp nào. Hãy thêm nhà cung cấp để bắt đầu lập phiếu nhập hàng vào kho."
      />

      {/* Create / Edit Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setEditing(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E2DC] rounded-sm shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-4 flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#1A1A18]">
                {editing.id ? `Cập nhật Nhà cung cấp (${editing.code})` : 'Thêm Nhà cung cấp mới'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-sm">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Mã NCC (Tự sinh nếu để trống)
                  </label>
                  <input
                    type="text"
                    value={editing.code}
                    onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                    placeholder="VD: NCC-004"
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Tên công ty / Nhà phân phối *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="VD: Công ty TNHH Phân phối Thiết bị..."
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Người đại diện / Liên hệ
                  </label>
                  <input
                    type="text"
                    value={editing.contactPerson}
                    onChange={(e) =>
                      setEditing({ ...editing, contactPerson: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="text"
                    value={editing.phone}
                    onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Email giao dịch
                  </label>
                  <input
                    type="email"
                    value={editing.email}
                    onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Mã số thuế
                  </label>
                  <input
                    type="text"
                    value={editing.taxCode}
                    onChange={(e) => setEditing({ ...editing, taxCode: e.target.value })}
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Tài khoản ngân hàng
                  </label>
                  <input
                    type="text"
                    value={editing.bankAccount}
                    onChange={(e) =>
                      setEditing({ ...editing, bankAccount: e.target.value })
                    }
                    placeholder="Ngân hàng - Số tài khoản"
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Trạng thái hợp tác
                  </label>
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        status: e.target.value as SupplierStatus,
                      })
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  >
                    <option value="Đang hợp tác">Đang hợp tác</option>
                    <option value="Ngừng hợp tác">Ngừng hợp tác</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Địa chỉ trụ sở / kho giao nhận
                </label>
                <input
                  type="text"
                  value={editing.address}
                  onChange={(e) => setEditing({ ...editing, address: e.target.value })}
                  className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Ghi chú hợp đồng / chiết khấu
                </label>
                <textarea
                  rows={2}
                  value={editing.note}
                  onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                  className="w-full p-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E5E2DC]">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] rounded-sm cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2 text-xs font-semibold uppercase tracking-wider bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? 'Đang lưu...' : 'Lưu Nhà cung cấp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleting && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setDeleting(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E2DC] rounded-sm p-6 max-w-md w-full space-y-4"
          >
            <h3 className="text-base font-bold text-[#1A1A18]">
              Xác nhận xóa Nhà cung cấp?
            </h3>
            <p className="text-xs text-[#666560] leading-relaxed">
              Bạn sắp xóa đối tác <strong>{deleting.name}</strong> ({deleting.code}). Các phiếu nhập cũ vẫn được lưu lịch sử.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] rounded-sm cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-semibold bg-red-600 text-white rounded-sm cursor-pointer hover:bg-red-700"
              >
                Xóa vĩnh viễn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Excel Export Modal */}
      <ExcelExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Kết xuất Danh sách Nhà cung cấp"
        sheetName="NhaCungCap"
        fileNamePrefix="VPhone_Nha_Cung_Cap"
        data={suppliers}
        fields={exportFields}
      />
    </div>
  );
}
