import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Eye, EyeOff, FileSpreadsheet, Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiGetBrands, apiSaveBrand, apiDeleteBrand } from '../../api';
import type { BrandCategory, ProductCategory } from '../../types/cms';
import { SmartImage } from '../SmartImage';
import { DataTable, DataTableColumn } from '../common/DataTable';
import { SearchFilterBar } from '../common/SearchFilterBar';
import { MediaPickerField } from '../common/MediaPickerField';
import { SearchableCreatableSelect, SelectOption } from '../common/SearchableCreatableSelect';
import { ExcelExportModal } from '../common/ExcelExportModal';
import type { ExcelFieldDef } from '../../utils/excelExport';

const EMPTY_BRAND: BrandCategory = {
  id: '',
  name: '',
  subtitle: '',
  categoryKey: 'android',
  image: '/assets/images/product_android_leica_1794800169600.jpg',
  isVisible: true,
};

export function AdminBrands() {
  const [brands, setBrands] = useState<BrandCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editing, setEditing] = useState<BrandCategory | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingBrand, setDeletingBrand] = useState<BrandCategory | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const exportFields = useMemo<ExcelFieldDef<BrandCategory>[]>(
    () => [
      { key: 'stt', label: 'STT', type: 'number', width: 55, getValue: (_, i) => i + 1 },
      { key: 'id', label: 'Mã thương hiệu', width: 140, getValue: (b) => b.id },
      { key: 'name', label: 'Tên thương hiệu', width: 200, getValue: (b) => b.name },
      { key: 'subtitle', label: 'Khẩu hiệu / Dòng máy', width: 240, getValue: (b) => b.subtitle },
      { key: 'categoryKey', label: 'Mã danh mục liên kết', width: 140, getValue: (b) => b.categoryKey },
      { key: 'isVisible', label: 'Trạng thái hiển thị', width: 140, getValue: (b) => (b.isVisible ? 'Đang hiển thị' : 'Đang ẩn') },
      { key: 'image', label: 'Đường dẫn ảnh', width: 260, defaultSelected: false, getValue: (b) => b.image },
    ],
    []
  );

  const fetchBrands = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiGetBrands();
      if (res.success && res.data) {
        setBrands(res.data);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBrands();
  }, [fetchBrands]);

  const [customCategories, setCustomCategories] = useState<SelectOption[]>([]);

  const categoryOptions = useMemo<SelectOption[]>(() => {
    const map = new Map<string, SelectOption>([
      ['iphone', { value: 'iphone', label: 'Apple iPhone' }],
      ['samsung', { value: 'samsung', label: 'Samsung Galaxy' }],
      ['android', { value: 'android', label: 'Xiaomi & Flagship' }],
      ['accessories', { value: 'accessories', label: 'Phụ kiện công nghệ' }],
    ]);
    customCategories.forEach((c) => map.set(c.value, c));
    brands.forEach((b) => {
      if (b.categoryKey && !map.has(b.categoryKey)) {
        map.set(b.categoryKey, { value: b.categoryKey, label: b.categoryKey });
      }
    });
    return Array.from(map.values());
  }, [customCategories, brands]);

  const handleQuickCreateCategory = (name: string): SelectOption => {
    const slug = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || name;
    const opt: SelectOption = { value: slug, label: name };
    setCustomCategories((prev) => [...prev, opt]);
    return opt;
  };

  const filteredBrands = brands.filter((b) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return b.name.toLowerCase().includes(q) || b.subtitle.toLowerCase().includes(q);
  });

  const openNew = () => {
    setEditing({ ...EMPTY_BRAND, id: '' });
  };

  const openEdit = (brand: BrandCategory) => {
    setEditing({ ...brand });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;

    setIsSaving(true);
    try {
      const res = await apiSaveBrand({
        ...editing,
        name: editing.name.trim(),
        subtitle: editing.subtitle.trim(),
      });
      if (res.success) {
        setEditing(null);
        await fetchBrands();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleVisibility = async (brand: BrandCategory) => {
    const updated = { ...brand, isVisible: !brand.isVisible };
    await apiSaveBrand(updated);
    await fetchBrands();
  };

  const handleDelete = async () => {
    if (!deletingBrand) return;
    await apiDeleteBrand(deletingBrand.id);
    setDeletingBrand(null);
    await fetchBrands();
  };

  const columns: DataTableColumn<BrandCategory>[] = [
    {
      key: 'image',
      label: 'Hình ảnh',
      align: 'center',
      render: (b) => (
        <div className="w-16 h-14 bg-[#F2EFE9] border border-[#E5E2DC] rounded-sm overflow-hidden flex items-center justify-center mx-auto">
          <SmartImage
            src={b.image}
            alt={b.name}
            className="w-full h-full object-cover"
          />
        </div>
      ),
    },
    {
      key: 'name',
      label: 'Tên thương hiệu & Khẩu hiệu',
      render: (b) => (
        <div>
          <p className="font-bold text-[#1A1A18] text-sm">{b.name}</p>
          <p className="text-xs text-[#666560]">{b.subtitle}</p>
        </div>
      ),
    },
    {
      key: 'categoryKey',
      label: 'Liên kết danh mục',
      render: (b) => (
        <span className="inline-block px-2.5 py-1 text-xs font-semibold bg-[#F2EFE9] text-[#9E1B1E] rounded-sm uppercase tracking-wider">
          {b.categoryKey}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái',
      render: (b) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-sm ${
            b.isVisible
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-neutral-100 text-neutral-500 border border-neutral-200'
          }`}
        >
          {b.isVisible ? 'Đang hiển thị' : 'Đang ẩn'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Thao tác',
      align: 'right',
      render: (b) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleToggleVisibility(b)}
            title={b.isVisible ? 'Ẩn' : 'Hiện'}
            className="p-1.5 text-[#666560] hover:text-[#1A1A18] hover:bg-[#F2EFE9] rounded-sm transition-colors cursor-pointer"
          >
            {b.isVisible ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4 text-neutral-400" />}
          </button>
          <button
            type="button"
            onClick={() => openEdit(b)}
            title="Chỉnh sửa thương hiệu"
            className="p-1.5 text-[#666560] hover:text-[#9E1B1E] hover:bg-[#F2EFE9] rounded-sm transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeletingBrand(b)}
            title="Xóa thương hiệu"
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
      {/* Header */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 border border-[#E5E2DC] rounded-sm">
        <div>
          <h2 className="text-base font-bold text-[#1A1A18]">
            Danh mục Thương hiệu Phân phối
          </h2>
          <p className="text-xs text-[#666560] mt-0.5">
            Quản lý các khối thương hiệu chính hãng hiển thị trên trang chủ Storefront
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-white border border-[#E5E2DC] hover:border-[#1A1A18] text-[#1A1A18] text-xs font-semibold rounded-sm cursor-pointer whitespace-nowrap transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#1F7A53]" />
            <span>Kết xuất Excel</span>
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 h-9 px-4 bg-[#9E1B1E] hover:bg-[#7A1215] text-white text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer whitespace-nowrap transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm thương hiệu mới</span>
          </button>
        </div>
      </div>

      {/* Full-width Search Filter Bar */}
      <SearchFilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        placeholder="Tìm kiếm thương hiệu theo tên, khẩu hiệu..."
        totalLabel={`Tổng cộng: ${filteredBrands.length} thương hiệu`}
      />

      {/* Full-width DataTable */}
      <div className="w-full bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={filteredBrands}
          rowKey={(b) => b.id}
          isLoading={isLoading}
          emptyMessage="Chưa có thương hiệu nào hoặc không khớp kết quả tìm kiếm."
        />
      </div>

      {/* Modal Edit / Add Brand */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E2DC] rounded-lg w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5E2DC] flex items-center justify-between">
              <h3 className="font-bold text-sm uppercase tracking-wider text-[#1A1A18]">
                {editing.id ? 'Chỉnh sửa thương hiệu' : 'Thêm thương hiệu mới'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-[#666560] hover:text-[#1A1A18]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                  Tên thương hiệu *
                </label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="VD: Apple Flagship, Samsung Galaxy..."
                  className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                  Khẩu hiệu / Giới thiệu ngắn
                </label>
                <input
                  type="text"
                  value={editing.subtitle}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                  placeholder="VD: Đỉnh cao công nghệ & trải nghiệm thuần khiết"
                  className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                  Liên kết danh mục lọc sản phẩm
                </label>
                <SearchableCreatableSelect
                  value={editing.categoryKey}
                  onChange={(val) =>
                    setEditing({ ...editing, categoryKey: val as ProductCategory })
                  }
                  options={categoryOptions}
                  placeholder="Chọn hoặc thêm danh mục..."
                  searchPlaceholder="Tìm danh mục..."
                  createLabel="Thêm danh mục"
                  onCreateOption={handleQuickCreateCategory}
                />
              </div>

              <div>
                <MediaPickerField
                  label="Hình ảnh banner đại diện thương hiệu"
                  value={editing.image}
                  onChange={(url) => setEditing({ ...editing, image: url })}
                  placeholder="Chọn ảnh từ kho tập tin..."
                />
              </div>

              <div className="pt-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1A1A18] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.isVisible}
                    onChange={(e) => setEditing({ ...editing, isVisible: e.target.checked })}
                    className="accent-[#9E1B1E] w-4 h-4"
                  />
                  <span>Hiển thị trên trang chủ</span>
                </label>
              </div>

              <div className="pt-4 border-t border-[#E5E2DC] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] text-[#1A1A18] rounded-sm hover:bg-[#F2EFE9]"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 text-xs font-semibold uppercase tracking-wider bg-[#9E1B1E] hover:bg-[#7A1215] text-white rounded-sm disabled:opacity-50 transition-colors"
                >
                  {isSaving ? 'Đang lưu...' : 'Lưu thương hiệu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingBrand && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E2DC] rounded-lg w-full max-w-md p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-base text-[#1A1A18]">Xác nhận xóa thương hiệu</h3>
            <p className="text-xs text-[#666560]">
              Bạn có chắc chắn muốn xóa thương hiệu{' '}
              <strong className="text-[#1A1A18]">{deletingBrand.name}</strong>? Thao tác này không thể hoàn tác.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingBrand(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#E5E2DC] text-[#1A1A18] rounded-sm hover:bg-[#F2EFE9]"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-sm"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}

      <ExcelExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Kết xuất Danh mục Thương hiệu"
        sheetName="ThuongHieu"
        fileNamePrefix="VPhone_Thuong_Hieu"
        data={filteredBrands}
        fields={exportFields}
      />
    </div>
  );
}
