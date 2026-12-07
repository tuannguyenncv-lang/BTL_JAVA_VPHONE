import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Building2,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileSpreadsheet,
  PackageCheck,
  PackagePlus,
  Plus,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import {
  apiDeleteImport,
  apiGetImports,
  apiGetProducts,
  apiGetSuppliers,
  apiSaveImport,
  apiSaveSupplier,
} from '../../api';
import { useStore } from '../../context/StoreContext';
import type {
  ImportPaymentStatus,
  ImportReceipt,
  ImportReceiptItem,
  ImportReceiptStatus,
  Product,
  ProductCategory,
  SortDirection,
  Supplier,
} from '../../types/cms';
import { formatVND } from '../../utils/storeLogic';
import { DataTable, DataTableColumn } from '../common/DataTable';
import { SearchFilterBar } from '../common/SearchFilterBar';
import { ExcelExportModal } from '../common/ExcelExportModal';
import { MediaPickerField } from '../common/MediaPickerField';
import type { ExcelFieldDef } from '../../utils/excelExport';

interface DraftReceipt {
  id: string;
  receiptCode: string;
  supplierId: string;
  supplierName: string;
  warehouse: string;
  status: ImportReceiptStatus;
  paymentStatus: ImportPaymentStatus;
  paidAmount: number;
  note: string;
  items: ImportReceiptItem[];
}

export function AdminImports() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { cmsState, refreshStorefront } = useStore();

  const [receipts, setReceipts] = useState<ImportReceipt[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [supplierFilter, setSupplierFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('createdAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const [draft, setDraft] = useState<DraftReceipt | null>(null);
  const [viewing, setViewing] = useState<ImportReceipt | null>(null);
  const [deleting, setDeleting] = useState<ImportReceipt | null>(null);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  // Inline Quick Add Supplier inside Create Receipt Modal
  const [quickSupplierOpen, setQuickSupplierOpen] = useState(false);
  const [quickSupplierName, setQuickSupplierName] = useState('');
  const [quickSupplierPhone, setQuickSupplierPhone] = useState('');
  const [quickSupplierContact, setQuickSupplierContact] = useState('');

  const warehouseOptions = useMemo(() => {
    const rooms = (cmsState.storeInfo.showrooms || []).map((r) => r.name);
    return ['Kho Tổng VPhone', ...rooms];
  }, [cmsState.storeInfo.showrooms]);

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const [impRes, supRes, prodRes] = await Promise.all([
        apiGetImports({
          q: query.trim() || undefined,
          supplierId: supplierFilter !== 'all' ? supplierFilter : undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          sortBy,
          sortDir,
        }),
        apiGetSuppliers(),
        apiGetProducts(),
      ]);
      if (impRes.success && impRes.data) setReceipts(impRes.data);
      if (supRes.success && supRes.data) setSuppliers(supRes.data);
      if (prodRes.success && prodRes.data) setProducts(prodRes.data);
    } finally {
      setIsLoading(false);
    }
  }, [query, supplierFilter, statusFilter, sortBy, sortDir]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openNewReceiptModal = useCallback(
    (preselectedSupplierId?: string) => {
      const activeSuppliers = suppliers.filter((s) => s.status === 'Đang hợp tác');
      const chosen =
        suppliers.find((s) => s.id === preselectedSupplierId) ||
        activeSuppliers[0] ||
        suppliers[0];

      const firstProd = products[0];
      const defaultImportPrice = firstProd
        ? firstProd.costPrice && firstProd.costPrice > 0
          ? firstProd.costPrice
          : Math.round(firstProd.price * 0.85)
        : 20_000_000;

      const initialItems: ImportReceiptItem[] = firstProd
        ? [
            {
              productId: firstProd.id,
              productName: firstProd.name,
              brand: firstProd.brand,
              category: firstProd.category,
              image: firstProd.image,
              quantity: 5,
              importPrice: defaultImportPrice,
              suggestedSellPrice: firstProd.price,
              updateSellPrice: false,
              isNewProduct: false,
              lineTotal: defaultImportPrice * 5,
            },
          ]
        : [];

      const totalAmt = initialItems.reduce((s, i) => s + i.lineTotal, 0);

      setFormError('');
      setQuickSupplierOpen(false);
      setDraft({
        id: '',
        receiptCode: '',
        supplierId: chosen?.id || '',
        supplierName: chosen?.name || '',
        warehouse: warehouseOptions[0] || 'Kho Tổng VPhone',
        status: 'Hoàn tất',
        paymentStatus: 'Đã thanh toán',
        paidAmount: totalAmt,
        note: '',
        items: initialItems,
      });
    },
    [suppliers, products, warehouseOptions]
  );

  // Auto-open receipt modal if navigated from AdminSuppliers with ?supplierId=...
  useEffect(() => {
    const preSupId = searchParams.get('supplierId');
    if (preSupId && suppliers.length > 0 && !draft) {
      openNewReceiptModal(preSupId);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, suppliers, draft, openNewReceiptModal, setSearchParams]);

  const handleSort = (col: string) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  /* --- Draft Item Helpers --- */
  const recalcDraft = (nextItems: ImportReceiptItem[], prev: DraftReceipt): DraftReceipt => {
    const total = nextItems.reduce((s, i) => s + i.quantity * i.importPrice, 0);
    const paid =
      prev.paymentStatus === 'Đã thanh toán'
        ? total
        : prev.paymentStatus === 'Chưa thanh toán'
        ? 0
        : Math.min(prev.paidAmount, total);
    return { ...prev, items: nextItems, paidAmount: paid };
  };

  const addExistingProductLine = () => {
    if (!draft) return;
    const p = products[0];
    const impPrice = p
      ? p.costPrice && p.costPrice > 0
        ? p.costPrice
        : Math.round(p.price * 0.85)
      : 10_000_000;
    const newItem: ImportReceiptItem = {
      productId: p?.id || '',
      productName: p?.name || '',
      brand: p?.brand || 'Apple',
      category: p?.category || 'iphone',
      image: p?.image || '/assets/images/product_iphone_titanium_1794800168385.jpg',
      quantity: 1,
      importPrice: impPrice,
      suggestedSellPrice: p?.price || Math.round(impPrice * 1.15),
      updateSellPrice: false,
      isNewProduct: false,
      lineTotal: impPrice,
    };
    setDraft(recalcDraft([...draft.items, newItem], draft));
  };

  const addNewProductLine = () => {
    if (!draft) return;
    const newItem: ImportReceiptItem = {
      productId: '',
      productName: '',
      brand: 'Apple',
      category: 'iphone',
      image: '/assets/images/product_iphone_titanium_1794800168385.jpg',
      quantity: 5,
      importPrice: 20_000_000,
      suggestedSellPrice: 23_990_000,
      updateSellPrice: true,
      isNewProduct: true,
      lineTotal: 100_000_000,
    };
    setDraft(recalcDraft([...draft.items, newItem], draft));
  };

  const updateLine = (idx: number, patch: Partial<ImportReceiptItem>) => {
    if (!draft) return;
    const next = draft.items.map((item, i) => {
      if (i !== idx) return item;
      const merged = { ...item, ...patch };
      merged.lineTotal = (merged.quantity || 0) * (merged.importPrice || 0);
      return merged;
    });
    setDraft(recalcDraft(next, draft));
  };

  const selectProductForLine = (idx: number, productId: string) => {
    const p = products.find((x) => x.id === productId);
    if (!p) return;
    const impPrice =
      p.costPrice && p.costPrice > 0 ? p.costPrice : Math.round(p.price * 0.85);
    updateLine(idx, {
      productId: p.id,
      productName: p.name,
      brand: p.brand,
      category: p.category,
      image: p.image,
      importPrice: impPrice,
      suggestedSellPrice: p.price,
      isNewProduct: false,
    });
  };

  const removeLine = (idx: number) => {
    if (!draft) return;
    const next = draft.items.filter((_, i) => i !== idx);
    setDraft(recalcDraft(next, draft));
  };

  const handleQuickCreateSupplier = async () => {
    if (!quickSupplierName.trim() || !draft) return;
    const res = await apiSaveSupplier({
      name: quickSupplierName.trim(),
      phone: quickSupplierPhone.trim(),
      contactPerson: quickSupplierContact.trim(),
      status: 'Đang hợp tác',
    });
    if (res.success && res.data) {
      const created = res.data;
      setSuppliers((prev) => [created, ...prev]);
      setDraft({
        ...draft,
        supplierId: created.id,
        supplierName: created.name,
      });
      setQuickSupplierName('');
      setQuickSupplierPhone('');
      setQuickSupplierContact('');
      setQuickSupplierOpen(false);
    }
  };

  const handleSaveReceipt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!draft.supplierId) {
      setFormError('Vui lòng chọn hoặc thêm mới Nhà cung cấp.');
      return;
    }
    if (draft.items.length === 0) {
      setFormError('Phiếu nhập cần có ít nhất 1 dòng sản phẩm.');
      return;
    }
    for (let i = 0; i < draft.items.length; i++) {
      const it = draft.items[i];
      if (!it.productName.trim()) {
        setFormError(`Dòng #${i + 1}: Vui lòng nhập hoặc chọn tên sản phẩm.`);
        return;
      }
      if (it.quantity <= 0) {
        setFormError(`Dòng #${i + 1}: Số lượng nhập phải lớn hơn 0.`);
        return;
      }
    }

    setIsSaving(true);
    setFormError('');
    try {
      const totalQuantity = draft.items.reduce((s, i) => s + i.quantity, 0);
      const totalAmount = draft.items.reduce(
        (s, i) => s + i.quantity * i.importPrice,
        0
      );
      const paidAmount =
        draft.paymentStatus === 'Đã thanh toán'
          ? totalAmount
          : draft.paymentStatus === 'Chưa thanh toán'
          ? 0
          : draft.paidAmount;

      const res = await apiSaveImport({
        id: draft.id || undefined,
        receiptCode: draft.receiptCode || undefined,
        supplierId: draft.supplierId,
        supplierName: draft.supplierName,
        warehouse: draft.warehouse,
        status: draft.status,
        paymentStatus: draft.paymentStatus,
        paidAmount,
        totalQuantity,
        totalAmount,
        note: draft.note,
        items: draft.items,
      });

      if (!res.success) {
        setFormError(res.error || 'Không thể lưu phiếu nhập kho.');
        return;
      }
      setDraft(null);
      await fetchAll();
      await refreshStorefront();
    } finally {
      setIsSaving(false);
    }
  };

  const handleTransitionStatus = async (
    receipt: ImportReceipt,
    nextStatus: ImportReceiptStatus
  ) => {
    await apiSaveImport({ id: receipt.id, status: nextStatus });
    setViewing(null);
    await fetchAll();
    await refreshStorefront();
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    await apiDeleteImport(deleting.id);
    setDeleting(null);
    await fetchAll();
    await refreshStorefront();
  };

  /* --- KPI Aggregates --- */
  const completedReceipts = useMemo(
    () => receipts.filter((r) => r.status === 'Hoàn tất'),
    [receipts]
  );
  const totalImportSpend = useMemo(
    () => completedReceipts.reduce((s, r) => s + (r.totalAmount || 0), 0),
    [completedReceipts]
  );
  const totalImportedUnits = useMemo(
    () => completedReceipts.reduce((s, r) => s + (r.totalQuantity || 0), 0),
    [completedReceipts]
  );
  const totalSupplierDebt = useMemo(
    () =>
      receipts
        .filter((r) => r.status !== 'Đã hủy')
        .reduce(
          (s, r) => s + Math.max(0, (r.totalAmount || 0) - (r.paidAmount || 0)),
          0
        ),
    [receipts]
  );

  const exportFields = useMemo<ExcelFieldDef<ImportReceipt>[]>(
    () => [
      { key: 'stt', label: 'STT', type: 'number', width: 55, getValue: (_, i) => i + 1 },
      { key: 'receiptCode', label: 'Mã phiếu nhập', width: 115, getValue: (r) => r.receiptCode },
      { key: 'supplierName', label: 'Nhà cung cấp', width: 220, getValue: (r) => r.supplierName },
      { key: 'warehouse', label: 'Kho nhận hàng', width: 180, getValue: (r) => r.warehouse },
      {
        key: 'itemsSummary',
        label: 'Danh sách mặt hàng nhập',
        width: 320,
        getValue: (r) =>
          (r.items || [])
            .map((i) => `${i.productName} (SL: ${i.quantity} × ${formatVND(i.importPrice)})`)
            .join('; '),
      },
      { key: 'totalQuantity', label: 'Tổng SL', type: 'number', width: 85, getValue: (r) => r.totalQuantity },
      { key: 'totalAmount', label: 'Tổng tiền nhập', type: 'currency', width: 145, getValue: (r) => r.totalAmount },
      { key: 'paidAmount', label: 'Đã thanh toán', type: 'currency', width: 145, getValue: (r) => r.paidAmount },
      {
        key: 'debtAmount',
        label: 'Còn nợ NCC',
        type: 'currency',
        width: 140,
        getValue: (r) => Math.max(0, (r.totalAmount || 0) - (r.paidAmount || 0)),
      },
      { key: 'paymentStatus', label: 'TT Thanh toán', width: 135, getValue: (r) => r.paymentStatus },
      { key: 'status', label: 'Trạng thái phiếu', width: 120, getValue: (r) => r.status },
      {
        key: 'createdAt',
        label: 'Thời gian lập',
        width: 145,
        getValue: (r) => new Date(r.createdAt).toLocaleString('vi-VN'),
      },
      { key: 'note', label: 'Ghi chú', width: 200, defaultSelected: false, getValue: (r) => r.note },
    ],
    []
  );

  const columns: DataTableColumn<ImportReceipt>[] = [
    {
      key: 'receiptCode',
      label: 'Mã phiếu',
      sortable: true,
      render: (r) => (
        <span className="font-bold text-[#9E1B1E] text-xs tabular-nums">
          {r.receiptCode}
        </span>
      ),
    },
    {
      key: 'supplierName',
      label: 'Nhà cung cấp & Kho',
      sortable: true,
      render: (r) => (
        <div className="space-y-0.5">
          <p className="font-bold text-[#1A1A18] text-xs">{r.supplierName}</p>
          <p className="text-[11px] text-[#666560]">{r.warehouse}</p>
        </div>
      ),
    },
    {
      key: 'items',
      label: 'Mặt hàng nhập',
      render: (r) => (
        <div className="max-w-xs space-y-0.5">
          <p className="text-xs text-[#1A1A18] truncate">
            {(r.items || []).map((i) => `${i.productName} (x${i.quantity})`).join(', ')}
          </p>
          <p className="text-[11px] text-[#666560] tabular-nums">
            {(r.items || []).length} mặt hàng · Tổng {r.totalQuantity} chiếc
          </p>
        </div>
      ),
    },
    {
      key: 'totalAmount',
      label: 'Giá trị nhập',
      sortable: true,
      render: (r) => {
        const debt = Math.max(0, (r.totalAmount || 0) - (r.paidAmount || 0));
        return (
          <div className="space-y-0.5 tabular-nums">
            <p className="font-bold text-[#9E1B1E] text-xs">
              {formatVND(r.totalAmount)}
            </p>
            <p className="text-[11px] text-[#666560]">
              {debt > 0 ? `Nợ NCC: ${formatVND(debt)}` : r.paymentStatus}
            </p>
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Trạng thái kho',
      sortable: true,
      render: (r) => (
        <span
          className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-sm ${
            r.status === 'Hoàn tất'
              ? 'bg-emerald-100 text-emerald-800'
              : r.status === 'Nháp'
              ? 'bg-amber-100 text-amber-800'
              : 'bg-stone-200 text-stone-700'
          }`}
        >
          {r.status === 'Hoàn tất' ? 'Đã nhập kho' : r.status}
        </span>
      ),
    },
    {
      key: 'createdAt',
      label: 'Ngày nhập',
      sortable: true,
      render: (r) => (
        <span className="text-[11px] text-[#666560] tabular-nums">
          {new Date(r.createdAt).toLocaleString('vi-VN')}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Thao tác',
      align: 'right',
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          {r.status === 'Nháp' && (
            <button
              type="button"
              onClick={() => handleTransitionStatus(r, 'Hoàn tất')}
              title="Duyệt & cộng tồn kho"
              className="px-2 py-1 text-[11px] font-semibold bg-emerald-600 text-white rounded-sm cursor-pointer hover:bg-emerald-700"
            >
              Nhập kho
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewing(r)}
            title="Xem chi tiết phiếu nhập"
            className="p-1.5 text-[#666560] hover:text-[#9E1B1E] hover:bg-[#F2EFE9] rounded-sm cursor-pointer"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleting(r)}
            title="Xóa phiếu nhập"
            className="p-1.5 text-red-500 hover:bg-red-50 rounded-sm cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const draftTotalAmount = draft
    ? draft.items.reduce((s, i) => s + i.quantity * i.importPrice, 0)
    : 0;
  const draftTotalQty = draft
    ? draft.items.reduce((s, i) => s + i.quantity, 0)
    : 0;

  return (
    <div className="space-y-6 w-full">
      {/* 4 KPI Blocks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-sm bg-[#FDF2F2] text-[#9E1B1E] flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
              Tổng phiếu nhập
            </p>
            <p className="text-xl font-bold text-[#1A1A18] tabular-nums">
              {receipts.length} phiếu
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-sm bg-[#ECFDF5] text-[#1F7A53] flex items-center justify-center shrink-0">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
              Sản lượng đã nhập kho
            </p>
            <p className="text-xl font-bold text-[#1F7A53] tabular-nums">
              {totalImportedUnits} sản phẩm
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-sm bg-[#F2EFE9] text-[#1A1A18] flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5 text-[#9E1B1E]" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
              Tổng vốn nhập hàng
            </p>
            <p className="text-xl font-bold text-[#9E1B1E] tabular-nums">
              {formatVND(totalImportSpend)}
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#E5E2DC] p-4 rounded-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-sm bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
              Công nợ phải trả NCC
            </p>
            <p className="text-xl font-bold text-[#B45309] tabular-nums">
              {formatVND(totalSupplierDebt)}
            </p>
          </div>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <SearchFilterBar
        searchValue={query}
        onSearchChange={setQuery}
        placeholder="Tìm theo mã phiếu PN-..., nhà cung cấp, kho nhận hoặc tên sản phẩm nhập..."
        totalLabel={`${receipts.length} phiếu nhập`}
        filters={
          <>
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="h-9 px-3 text-xs font-medium bg-[#F9F8F6] border border-[#E5E2DC] rounded-lg focus:outline-none focus:border-[#9E1B1E]"
            >
              <option value="all">Tất cả Nhà cung cấp</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 text-xs font-medium bg-[#F9F8F6] border border-[#E5E2DC] rounded-lg focus:outline-none focus:border-[#9E1B1E]"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="Hoàn tất">Đã nhập kho (Hoàn tất)</option>
              <option value="Nháp">Phiếu nháp</option>
              <option value="Đã hủy">Đã hủy</option>
            </select>
          </>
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
              onClick={() => openNewReceiptModal()}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold uppercase tracking-wider bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer transition-colors"
            >
              <PackagePlus className="w-4 h-4" />
              <span>Lập Phiếu Nhập Hàng</span>
            </button>
          </div>
        }
      />

      {/* Receipts DataTable */}
      <DataTable
        columns={columns}
        data={receipts}
        rowKey={(r) => r.id}
        isLoading={isLoading}
        sortBy={sortBy}
        sortDir={sortDir}
        onSort={handleSort}
        emptyMessage="Chưa có phiếu nhập kho nào. Nhấn 'Lập Phiếu Nhập Hàng' để nhập sản phẩm từ Nhà cung cấp và tự động cập nhật tồn kho."
      />

      {/* =====================================================================
          CREATE IMPORT RECEIPT MODAL (85% Viewport Width)
         ===================================================================== */}
      {draft && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-6"
          onClick={() => setDraft(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E2DC] rounded-sm shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-4 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#1A1A18]">
                  Lập Phiếu Nhập Kho Từ Nhà Cung Cấp
                </h2>
                <p className="text-xs text-[#666560] mt-0.5">
                  Chọn sản phẩm có sẵn để bổ sung tồn kho hoặc thêm mặt hàng mới trực tiếp từ Nhà cung cấp
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="p-1.5 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveReceipt}
              className="flex-1 overflow-y-auto p-6 space-y-6"
            >
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-sm">
                  {formError}
                </div>
              )}

              {/* Section 1: Supplier, Warehouse & Payment Info */}
              <div className="bg-[#F9F8F6] border border-[#E5E2DC] p-5 rounded-sm space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-5">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold uppercase tracking-wider text-[#1A1A18]">
                        Nhà cung cấp *
                      </label>
                      <button
                        type="button"
                        onClick={() => setQuickSupplierOpen((v) => !v)}
                        className="text-[11px] font-semibold text-[#9E1B1E] hover:underline cursor-pointer"
                      >
                        {quickSupplierOpen ? 'Đóng thêm nhanh' : '+ Thêm nhanh Nhà cung cấp'}
                      </button>
                    </div>
                    <select
                      value={draft.supplierId}
                      onChange={(e) => {
                        const sup = suppliers.find((s) => s.id === e.target.value);
                        setDraft({
                          ...draft,
                          supplierId: e.target.value,
                          supplierName: sup?.name || '',
                        });
                      }}
                      className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                    >
                      <option value="">-- Chọn Nhà cung cấp --</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-4">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1">
                      Kho / Showroom nhận hàng
                    </label>
                    <select
                      value={draft.warehouse}
                      onChange={(e) =>
                        setDraft({ ...draft, warehouse: e.target.value })
                      }
                      className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                    >
                      {warehouseOptions.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1">
                      Trạng thái nhập kho
                    </label>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          status: e.target.value as ImportReceiptStatus,
                        })
                      }
                      className="w-full h-10 px-3 text-sm font-semibold bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                    >
                      <option value="Hoàn tất">Hoàn tất (Cộng kho ngay)</option>
                      <option value="Nháp">Lưu nháp (Chưa cộng kho)</option>
                    </select>
                  </div>
                </div>

                {/* Inline Quick Create Supplier Box */}
                {quickSupplierOpen && (
                  <div className="p-4 bg-white border border-[#9E1B1E]/40 rounded-sm space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#9E1B1E]">
                      Tạo nhanh Nhà cung cấp mới
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                      <div className="md:col-span-2">
                        <label className="block text-[11px] font-semibold text-[#666560] mb-1">
                          Tên công ty / Nhà cung cấp *
                        </label>
                        <input
                          type="text"
                          value={quickSupplierName}
                          onChange={(e) => setQuickSupplierName(e.target.value)}
                          placeholder="VD: Công ty TNHH Synnex FPT"
                          className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#666560] mb-1">
                          Người liên hệ
                        </label>
                        <input
                          type="text"
                          value={quickSupplierContact}
                          onChange={(e) => setQuickSupplierContact(e.target.value)}
                          placeholder="Tên đại diện"
                          className="w-full h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={quickSupplierPhone}
                          onChange={(e) => setQuickSupplierPhone(e.target.value)}
                          placeholder="SĐT"
                          className="flex-1 h-9 px-3 text-xs border border-[#E5E2DC] rounded-sm"
                        />
                        <button
                          type="button"
                          onClick={handleQuickCreateSupplier}
                          className="h-9 px-3.5 text-xs font-semibold bg-[#9E1B1E] text-white rounded-sm cursor-pointer whitespace-nowrap"
                        >
                          Lưu & Chọn
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#E5E2DC]">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1">
                      Thanh toán cho NCC
                    </label>
                    <select
                      value={draft.paymentStatus}
                      onChange={(e) => {
                        const nextPay = e.target.value as ImportPaymentStatus;
                        const paid =
                          nextPay === 'Đã thanh toán'
                            ? draftTotalAmount
                            : nextPay === 'Chưa thanh toán'
                            ? 0
                            : draft.paidAmount;
                        setDraft({
                          ...draft,
                          paymentStatus: nextPay,
                          paidAmount: paid,
                        });
                      }}
                      className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] rounded-sm"
                    >
                      <option value="Đã thanh toán">Đã thanh toán đủ 100%</option>
                      <option value="Công nợ một phần">Thanh toán một phần (Công nợ)</option>
                      <option value="Chưa thanh toán">Chưa thanh toán (Ghi nợ 100%)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1">
                      Số tiền đã trả (VNĐ)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={draftTotalAmount}
                      disabled={draft.paymentStatus !== 'Công nợ một phần'}
                      value={
                        draft.paymentStatus === 'Đã thanh toán'
                          ? draftTotalAmount
                          : draft.paymentStatus === 'Chưa thanh toán'
                          ? 0
                          : draft.paidAmount
                      }
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          paidAmount: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full h-10 px-3 text-sm bg-white disabled:bg-slate-100 border border-[#E5E2DC] rounded-sm tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#1A1A18] mb-1">
                      Ghi chú hóa đơn / Số lô
                    </label>
                    <input
                      type="text"
                      value={draft.note}
                      onChange={(e) =>
                        setDraft({ ...draft, note: e.target.value })
                      }
                      placeholder="VD: Hóa đơn VAT #001258, nguyên seal..."
                      className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DC] rounded-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Line Items Table */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#1A1A18]">
                      Chi tiết Sản phẩm Nhập từ Nhà cung cấp ({draft.items.length} dòng)
                    </h3>
                    <p className="text-[11px] text-[#666560]">
                      Có thể chọn sản phẩm đang kinh doanh hoặc khởi tạo mặt hàng mới ngay trên phiếu nhập
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={addExistingProductLine}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#1A1A18] bg-white hover:bg-[#1A1A18] hover:text-white text-[#1A1A18] rounded-sm cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Chọn SP có sẵn</span>
                    </button>
                    <button
                      type="button"
                      onClick={addNewProductLine}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>+ Nhập SP Mới chưa có trong kho</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {draft.items.map((line, idx) => (
                    <div
                      key={idx}
                      className={`p-4 border rounded-sm space-y-3 ${
                        line.isNewProduct
                          ? 'bg-[#FDF2F2]/40 border-[#9E1B1E]/40'
                          : 'bg-white border-[#E5E2DC]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#1A1A18] flex items-center gap-2">
                          <span>Mặt hàng #{idx + 1}</span>
                          {line.isNewProduct ? (
                            <span className="px-2 py-0.5 text-[10px] bg-[#9E1B1E] text-white rounded-sm">
                              Tạo mới vào Danh mục SP
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 text-[10px] bg-[#F2EFE9] text-[#666560] rounded-sm">
                              Cộng tồn kho SP hiện có
                            </span>
                          )}
                        </span>

                        {draft.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
                            className="text-xs text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Xóa dòng</span>
                          </button>
                        )}
                      </div>

                      {line.isNewProduct ? (
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                          <div className="md:col-span-5">
                            <label className="block text-[11px] font-semibold text-[#666560] uppercase mb-1">
                              Tên sản phẩm mới *
                            </label>
                            <input
                              type="text"
                              required
                              value={line.productName}
                              onChange={(e) =>
                                updateLine(idx, { productName: e.target.value })
                              }
                              placeholder="VD: iPhone 17 Ultra 512GB VN/A"
                              className="w-full h-9 px-3 text-xs bg-white border border-[#E5E2DC] rounded-sm"
                            />
                          </div>
                          <div className="md:col-span-3">
                            <label className="block text-[11px] font-semibold text-[#666560] uppercase mb-1">
                              Thương hiệu
                            </label>
                            <input
                              type="text"
                              value={line.brand}
                              onChange={(e) =>
                                updateLine(idx, { brand: e.target.value })
                              }
                              placeholder="VD: Apple, Samsung..."
                              className="w-full h-9 px-3 text-xs bg-white border border-[#E5E2DC] rounded-sm"
                            />
                          </div>
                          <div className="md:col-span-4">
                            <label className="block text-[11px] font-semibold text-[#666560] uppercase mb-1">
                              Danh mục hiển thị
                            </label>
                            <select
                              value={line.category}
                              onChange={(e) =>
                                updateLine(idx, {
                                  category: e.target.value as ProductCategory,
                                })
                              }
                              className="w-full h-9 px-3 text-xs bg-white border border-[#E5E2DC] rounded-sm"
                            >
                              <option value="iphone">Apple iPhone</option>
                              <option value="samsung">Samsung Galaxy</option>
                              <option value="android">Xiaomi & Flagship</option>
                              <option value="accessories">Phụ kiện</option>
                            </select>
                          </div>
                          <div className="md:col-span-12">
                            <MediaPickerField
                              label="Ảnh đại diện sản phẩm mới"
                              value={line.image || ''}
                              onChange={(url) => updateLine(idx, { image: url })}
                            />
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[11px] font-semibold text-[#666560] uppercase mb-1">
                            Chọn sản phẩm trong kho
                          </label>
                          <select
                            value={line.productId}
                            onChange={(e) =>
                              selectProductForLine(idx, e.target.value)
                            }
                            className="w-full h-9 px-3 text-xs bg-[#F9F8F6] border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                          >
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.brand} · Tồn hiện tại: {p.stockQuantity ?? 0} · Giá bán: {formatVND(p.price)})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3 items-end pt-2 border-t border-[#E5E2DC]/60">
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-semibold text-[#666560] uppercase mb-1">
                            Số lượng nhập
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={line.quantity}
                            onChange={(e) =>
                              updateLine(idx, {
                                quantity: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-full h-9 px-3 text-xs font-bold bg-white border border-[#E5E2DC] rounded-sm tabular-nums"
                          />
                        </div>

                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-semibold text-[#666560] uppercase mb-1">
                            Đơn giá nhập (VNĐ)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={10000}
                            value={line.importPrice}
                            onChange={(e) =>
                              updateLine(idx, {
                                importPrice: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full h-9 px-3 text-xs font-semibold bg-white border border-[#E5E2DC] rounded-sm tabular-nums"
                          />
                        </div>

                        <div className="md:col-span-4">
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-semibold text-[#666560] uppercase">
                              Giá bán lẻ niêm yết
                            </label>
                            {!line.isNewProduct && (
                              <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9E1B1E] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(line.updateSellPrice)}
                                  onChange={(e) =>
                                    updateLine(idx, {
                                      updateSellPrice: e.target.checked,
                                    })
                                  }
                                  className="accent-[#9E1B1E]"
                                />
                                <span>Áp dụng giá mới</span>
                              </label>
                            )}
                          </div>
                          <input
                            type="number"
                            min={0}
                            step={10000}
                            value={line.suggestedSellPrice || 0}
                            onChange={(e) =>
                              updateLine(idx, {
                                suggestedSellPrice: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              })
                            }
                            className="w-full h-9 px-3 text-xs bg-white border border-[#E5E2DC] rounded-sm tabular-nums"
                          />
                        </div>

                        <div className="md:col-span-3 text-right">
                          <p className="text-[11px] font-semibold text-[#666560] uppercase">
                            Thành tiền dòng
                          </p>
                          <p className="text-sm font-extrabold text-[#9E1B1E] tabular-nums mt-1">
                            {formatVND(line.quantity * line.importPrice)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Summary */}
              <div className="bg-[#F2EFE9] border border-[#E5E2DC] p-4 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5 text-xs">
                  <p className="text-[#666560]">
                    Tổng sản lượng nhập:{' '}
                    <strong className="text-[#1A1A18]">{draftTotalQty} sản phẩm</strong>
                  </p>
                  <p className="text-[#666560]">
                    Công nợ còn lại:{' '}
                    <strong className="text-[#B45309]">
                      {formatVND(
                        Math.max(
                          0,
                          draftTotalAmount -
                            (draft.paymentStatus === 'Đã thanh toán'
                              ? draftTotalAmount
                              : draft.paymentStatus === 'Chưa thanh toán'
                              ? 0
                              : draft.paidAmount)
                        )
                      )}
                    </strong>
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
                      Tổng cộng phiếu nhập
                    </p>
                    <p className="text-xl font-extrabold text-[#9E1B1E] tabular-nums">
                      {formatVND(draftTotalAmount)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDraft(null)}
                    className="px-4 py-2.5 text-xs font-semibold bg-white border border-[#E5E2DC] rounded-sm cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-6 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm cursor-pointer disabled:opacity-50"
                  >
                    {isSaving
                      ? 'Đang xử lý...'
                      : draft.status === 'Hoàn tất'
                      ? 'Xác nhận & Nhập kho'
                      : 'Lưu Phiếu Nháp'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW RECEIPT DETAIL MODAL
         ===================================================================== */}
      {viewing && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setViewing(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E5E2DC] rounded-sm shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="bg-[#F2EFE9] border-b border-[#E5E2DC] px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#1A1A18]">
                  Chi tiết Phiếu nhập kho · {viewing.receiptCode}
                </h3>
                <p className="text-xs text-[#666560]">
                  Ngày lập: {new Date(viewing.createdAt).toLocaleString('vi-VN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="p-1 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F9F8F6] border border-[#E5E2DC] p-4 rounded-sm">
                <div>
                  <p className="text-[#666560] uppercase text-[10px] font-semibold">Nhà cung cấp</p>
                  <p className="font-bold text-[#1A1A18] mt-0.5">{viewing.supplierName}</p>
                </div>
                <div>
                  <p className="text-[#666560] uppercase text-[10px] font-semibold">Kho nhận</p>
                  <p className="font-semibold text-[#1A1A18] mt-0.5">{viewing.warehouse}</p>
                </div>
                <div>
                  <p className="text-[#666560] uppercase text-[10px] font-semibold">Trạng thái</p>
                  <p className="font-bold text-[#9E1B1E] mt-0.5">{viewing.status}</p>
                </div>
                <div>
                  <p className="text-[#666560] uppercase text-[10px] font-semibold">Thanh toán</p>
                  <p className="font-semibold text-[#1A1A18] mt-0.5">{viewing.paymentStatus}</p>
                </div>
              </div>

              <table className="w-full text-left border-collapse border border-[#E5E2DC]">
                <thead>
                  <tr className="bg-[#F2EFE9] border-b border-[#E5E2DC] text-[11px] uppercase text-[#666560]">
                    <th className="py-2.5 px-3">Sản phẩm</th>
                    <th className="py-2.5 px-3 text-right">SL</th>
                    <th className="py-2.5 px-3 text-right">Đơn giá nhập</th>
                    <th className="py-2.5 px-3 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E2DC]">
                  {(viewing.items || []).map((it, i) => (
                    <tr key={i}>
                      <td className="py-2.5 px-3 font-semibold text-[#1A1A18]">
                        {it.productName}{' '}
                        <span className="text-[#666560] font-normal">({it.brand})</span>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{it.quantity}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {formatVND(it.importPrice)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#9E1B1E] tabular-nums">
                        {formatVND(it.lineTotal || it.quantity * it.importPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#E5E2DC]">
                <p className="text-[#666560]">
                  Ghi chú: <strong className="text-[#1A1A18]">{viewing.note || 'Không có'}</strong>
                </p>
                <div className="text-right space-y-1 tabular-nums">
                  <p>
                    Tổng cộng:{' '}
                    <strong className="text-base text-[#9E1B1E]">
                      {formatVND(viewing.totalAmount)}
                    </strong>
                  </p>
                  <p className="text-[#666560]">
                    Đã thanh toán: {formatVND(viewing.paidAmount)} · Còn nợ:{' '}
                    {formatVND(Math.max(0, viewing.totalAmount - viewing.paidAmount))}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-[#F9F8F6] border-t border-[#E5E2DC] px-6 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {viewing.status === 'Nháp' && (
                  <button
                    type="button"
                    onClick={() => handleTransitionStatus(viewing, 'Hoàn tất')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-sm cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Duyệt & Cộng Tồn kho</span>
                  </button>
                )}
                {viewing.status === 'Hoàn tất' && (
                  <button
                    type="button"
                    onClick={() => handleTransitionStatus(viewing, 'Đã hủy')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-red-200 text-red-600 bg-white hover:bg-red-50 rounded-sm cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Hủy phiếu & Hoàn trừ tồn kho</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] bg-white rounded-sm cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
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
              Xóa phiếu nhập {deleting.receiptCode}?
            </h3>
            <p className="text-xs text-[#666560] leading-relaxed">
              {deleting.status === 'Hoàn tất'
                ? 'Phiếu này đã nhập kho. Khi xóa, hệ thống sẽ tự động trừ ngược lại số lượng đã cộng vào kho sản phẩm.'
                : 'Phiếu nhập sẽ bị xóa vĩnh viễn khỏi hệ thống.'}
            </p>
            <div className="flex justify-end gap-2">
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
                className="px-4 py-2 text-xs font-semibold bg-red-600 text-white rounded-sm cursor-pointer"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Excel Export Modal */}
      <ExcelExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Kết xuất Danh sách Phiếu nhập kho"
        sheetName="PhieuNhapKho"
        fileNamePrefix="VPhone_Phieu_Nhap_Kho"
        data={receipts}
        fields={exportFields}
      />
    </div>
  );
}
