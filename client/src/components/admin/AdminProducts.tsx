import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Eye, EyeOff, FileSpreadsheet, ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  apiGetProducts,
  apiSaveProduct,
  apiDeleteProduct,
  apiGetBrands,
  apiSaveBrand,
} from '../../api';
import type { BrandCategory, Product, ProductCategory, SortDirection } from '../../types/cms';
import { formatVND } from '../../utils/storeLogic';
import { SmartImage } from '../SmartImage';
import { DataTable, DataTableColumn } from '../common/DataTable';
import { SearchFilterBar } from '../common/SearchFilterBar';
import { MediaPickerField } from '../common/MediaPickerField';
import { SearchableCreatableSelect, SelectOption } from '../common/SearchableCreatableSelect';
import { RichTextEditor } from '../common/RichTextEditor';
import { FileManagerDrawer } from '../common/FileManagerDrawer';
import { ExcelExportModal } from '../common/ExcelExportModal';
import type { ExcelFieldDef } from '../../utils/excelExport';

function toSlug(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function htmlToPlainText(html: string): string {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  iphone: 'Apple iPhone',
  samsung: 'Samsung Galaxy',
  android: 'Xiaomi & Flagship',
  accessories: 'Phụ kiện',
};

const EMPTY_PRODUCT: Product = {
  id: '',
  name: '',
  brand: 'Apple',
  category: 'iphone',
  price: 25_000_000,
  originalPrice: undefined,
  statusNote: 'Mới ra mắt',
  image: '/assets/images/product_iphone_titanium_1794800168385.jpg',
  storages: ['256GB', '512GB'],
  colors: [{ name: 'Titan Tự Nhiên', hex: '#8E8A85' }],
  description: '',
  specs: [{ label: 'Bảo hành', value: '12 tháng chính hãng VIP' }],
  inStock: true,
  isVisible: true,
};

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [brandsList, setBrandsList] = useState<BrandCategory[]>([]);
  const [customCategories, setCustomCategories] = useState<SelectOption[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('createdAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const [editing, setEditing] = useState<Product | null>(null);
  const [storagesText, setStoragesText] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [albumTarget, setAlbumTarget] = useState<{ type: 'gallery' } | { type: 'color'; index: number } | null>(null);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Delete confirm modal state
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const exportFields = useMemo<ExcelFieldDef<Product>[]>(
    () => [
      { key: 'stt', label: 'STT', type: 'number', width: 55, getValue: (_, i) => i + 1 },
      { key: 'id', label: 'Mã hệ thống', width: 140, defaultSelected: false, getValue: (p) => p.id },
      { key: 'name', label: 'Tên sản phẩm', width: 240, getValue: (p) => p.name },
      { key: 'slug', label: 'Đường dẫn (Slug)', width: 200, defaultSelected: false, getValue: (p) => p.slug || '' },
      { key: 'brand', label: 'Thương hiệu', width: 130, getValue: (p) => p.brand },
      { key: 'category', label: 'Danh mục', width: 140, getValue: (p) => CATEGORY_LABELS[p.category] || p.category },
      { key: 'costPrice', label: 'Giá vốn nhập', type: 'currency', width: 135, getValue: (p) => p.costPrice || 0 },
      { key: 'price', label: 'Giá bán niêm yết', type: 'currency', width: 145, getValue: (p) => p.price },
      { key: 'originalPrice', label: 'Giá thị trường', type: 'currency', width: 140, defaultSelected: false, getValue: (p) => p.originalPrice || 0 },
      { key: 'stockQuantity', label: 'Số lượng tồn kho', type: 'number', width: 120, getValue: (p) => p.stockQuantity ?? (p.inStock ? 10 : 0) },
      { key: 'inStock', label: 'Tình trạng kho', width: 120, getValue: (p) => (p.inStock ? 'Còn hàng' : 'Hết hàng') },
      { key: 'isVisible', label: 'Hiển thị Storefront', width: 130, getValue: (p) => (p.isVisible ? 'Đang hiển thị' : 'Đang ẩn') },
      { key: 'storages', label: 'Tùy chọn dung lượng', width: 160, defaultSelected: false, getValue: (p) => (p.storages || []).join(', ') },
      { key: 'colors', label: 'Màu sắc', width: 180, defaultSelected: false, getValue: (p) => (p.colors || []).map((c) => c.name).join(', ') },
      { key: 'statusNote', label: 'Nhãn trạng thái', width: 130, defaultSelected: false, getValue: (p) => p.statusNote || '' },
    ],
    []
  );

  const fetchBrands = useCallback(async () => {
    const res = await apiGetBrands();
    if (res.success && res.data) {
      setBrandsList(res.data);
    }
  }, []);

  useEffect(() => {
    fetchBrands();
  }, [fetchBrands]);

  const brandOptions = useMemo<SelectOption[]>(() => {
    const map = new Map<string, SelectOption>();
    brandsList.forEach((b) => {
      map.set(b.name, { value: b.name, label: b.name, description: b.subtitle || undefined });
    });
    products.forEach((p) => {
      if (p.brand && !map.has(p.brand)) {
        map.set(p.brand, { value: p.brand, label: p.brand });
      }
    });
    return Array.from(map.values());
  }, [brandsList, products]);

  const categoryOptions = useMemo<SelectOption[]>(() => {
    const map = new Map<string, SelectOption>([
      ['iphone', { value: 'iphone', label: 'Apple iPhone' }],
      ['samsung', { value: 'samsung', label: 'Samsung Galaxy' }],
      ['android', { value: 'android', label: 'Xiaomi & Flagship' }],
      ['accessories', { value: 'accessories', label: 'Phụ kiện công nghệ' }],
    ]);
    customCategories.forEach((c) => map.set(c.value, c));
    products.forEach((p) => {
      if (p.category && !map.has(p.category)) {
        map.set(p.category, { value: p.category, label: p.category });
      }
    });
    return Array.from(map.values());
  }, [customCategories, products]);

  const handleQuickCreateBrand = async (name: string): Promise<SelectOption | null> => {
    const res = await apiSaveBrand({
      name,
      subtitle: '',
      categoryKey: editing?.category || 'android',
      image: '/assets/images/product_android_leica_1794800169600.jpg',
      isVisible: true,
    });
    if (res.success && res.data) {
      setBrandsList((prev) => [...prev, res.data!]);
      return { value: res.data.name, label: res.data.name };
    }
    return { value: name, label: name };
  };

  const handleQuickCreateCategory = (name: string): SelectOption => {
    const slug = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || name;
    const option: SelectOption = { value: slug, label: name };
    setCustomCategories((prev) => [...prev, option]);
    return option;
  };

  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiGetProducts({
        q: query.trim() || undefined,
        category: categoryFilter !== 'all' ? categoryFilter : undefined,
        sortBy,
        sortDir,
      });
      if (res.success && res.data) {
        setProducts(res.data);
        setTotalCount(res.total ?? res.data.length);
      }
    } finally {
      setIsLoading(false);
    }
  }, [query, categoryFilter, sortBy, sortDir]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleSort = (columnKey: string) => {
    if (sortBy === columnKey) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(columnKey);
      setSortDir('asc');
    }
  };

  const openNewModal = () => {
    const draft: Product = {
      ...EMPTY_PRODUCT,
      id: '',
      slug: '',
      gallery: [],
      storages: [],
      variantPrices: {},
      variantOriginalPrices: {},
      colors: [],
      specs: [],
      description: '',
      htmlDescription: '',
    };
    setEditing(draft);
    setStoragesText('');
    setSlugTouched(false);
    setFormError('');
  };

  const openEditModal = (product: Product) => {
    const initialHtml =
      product.htmlDescription && product.htmlDescription.trim().length > 0
        ? product.htmlDescription
        : product.description
        ? `<p>${product.description}</p>`
        : '';
    setEditing({
      ...product,
      slug: product.slug || toSlug(product.name),
      gallery: [...(product.gallery || [])],
      storages: [...(product.storages || [])],
      variantPrices: { ...(product.variantPrices || {}) },
      variantOriginalPrices: { ...(product.variantOriginalPrices || {}) },
      colors: (product.colors || []).map((c) => ({
        ...c,
        images: [...(c.images || [])],
      })),
      specs: (product.specs || []).map((s) => ({ ...s })),
      htmlDescription: initialHtml,
    });
    setStoragesText((product.storages || []).join(', '));
    setSlugTouched(true);
    setFormError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim() || editing.price <= 0) {
      setFormError('Vui lòng nhập tên sản phẩm và giá bán hợp lệ (> 0).');
      return;
    }

    const parsedStorages = storagesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const cleanedColors = (editing.colors || [])
      .map((c) => ({
        name: c.name.trim(),
        hex: c.hex || '#1A1A18',
        images: (c.images || []).filter(Boolean),
      }))
      .filter((c) => c.name.length > 0);

    const cleanedSpecs = (editing.specs || [])
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      .filter((s) => s.label.length > 0 && s.value.length > 0);

    const finalSlug = toSlug(editing.slug?.trim() || editing.name);
    const plainDesc =
      editing.description?.trim() ||
      htmlToPlainText(editing.htmlDescription || '').slice(0, 260);

    setIsSaving(true);
    try {
      const cleanedVariantPrices: Record<string, number> = {};
      const cleanedVariantOriginalPrices: Record<string, number> = {};
      for (const st of parsedStorages) {
        const vp = editing.variantPrices?.[st];
        if (typeof vp === 'number' && Number.isFinite(vp) && vp > 0) {
          cleanedVariantPrices[st] = Math.round(vp);
        }
        const vop = editing.variantOriginalPrices?.[st];
        if (typeof vop === 'number' && Number.isFinite(vop) && vop > 0) {
          cleanedVariantOriginalPrices[st] = Math.round(vop);
        }
      }

      const payload: Partial<Product> = {
        ...editing,
        slug: finalSlug,
        name: editing.name.trim(),
        brand: editing.brand.trim() || 'VPhone',
        gallery: (editing.gallery || []).filter(Boolean),
        storages: parsedStorages,
        variantPrices: cleanedVariantPrices,
        variantOriginalPrices: cleanedVariantOriginalPrices,
        colors: cleanedColors,
        specs: cleanedSpecs,
        description: plainDesc,
        htmlDescription: editing.htmlDescription || '',
      };

      const res = await apiSaveProduct(payload);
      if (res.success) {
        setEditing(null);
        await fetchProducts();
      } else {
        setFormError(res.error || 'Lỗi khi lưu sản phẩm.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleVisibility = async (product: Product) => {
    const updated = { ...product, isVisible: !product.isVisible };
    await apiSaveProduct(updated);
    await fetchProducts();
  };

  const handleDelete = async () => {
    if (!deletingProduct) return;
    setDeleteError(null);
    const res = await apiDeleteProduct(deletingProduct.id);
    if (!res.success) {
      setDeleteError(res.error || 'Không thể xóa sản phẩm này.');
      return;
    }
    setDeletingProduct(null);
    await fetchProducts();
  };

  const columns: DataTableColumn<Product>[] = [
    {
      key: 'image',
      label: 'Ảnh',
      align: 'center',
      render: (p) => (
        <div className="w-14 h-14 bg-[#F2EFE9] border border-[#E5E2DC] rounded-sm overflow-hidden flex items-center justify-center mx-auto">
          <SmartImage
            src={p.image}
            alt={p.name}
            className="w-full h-full object-cover"
          />
        </div>
      ),
    },
    {
      key: 'name',
      label: 'Tên sản phẩm & Thương hiệu',
      sortable: true,
      render: (p) => (
        <div>
          <p className="font-bold text-[#1A1A18] text-sm">{p.name}</p>
          <p className="text-xs text-[#666560]">Hãng: {p.brand} {p.statusNote ? `· ${p.statusNote}` : ''}</p>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Phân loại',
      sortable: true,
      render: (p) => (
        <span className="inline-block px-2.5 py-1 text-xs font-medium bg-[#F2EFE9] text-[#1A1A18] rounded-sm">
          {CATEGORY_LABELS[p.category] || p.category}
        </span>
      ),
    },
    {
      key: 'price',
      label: 'Giá bán & Giá vốn',
      sortable: true,
      render: (p) => (
        <div>
          <p className="font-bold text-[#9E1B1E] tabular-nums text-sm">
            {formatVND(p.price)}
          </p>
          {p.costPrice && p.costPrice > 0 ? (
            <p className="text-[11px] text-[#666560] tabular-nums">
              Vốn: {formatVND(p.costPrice)}
            </p>
          ) : p.originalPrice && p.originalPrice > p.price ? (
            <p className="text-[11px] text-[#666560] line-through tabular-nums">
              {formatVND(p.originalPrice)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'stock',
      label: 'Tồn kho',
      render: (p) => {
        const qty = p.stockQuantity ?? (p.inStock ? 10 : 0);
        return (
          <span
            className={`inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-sm tabular-nums ${
              qty > 5
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : qty > 0
                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {qty} SP
          </span>
        );
      },
    },
    {
      key: 'status',
      label: 'Trạng thái',
      render: (p) => (
        <div className="flex flex-col gap-1">
          <span
            className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-sm w-fit ${
              p.inStock
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-neutral-100 text-neutral-600 border border-neutral-200'
            }`}
          >
            {p.inStock ? 'Còn hàng' : 'Hết hàng'}
          </span>
          <span
            className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-sm w-fit ${
              p.isVisible
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'bg-neutral-100 text-neutral-500 border border-neutral-200'
            }`}
          >
            {p.isVisible ? 'Đang hiển thị' : 'Đang ẩn'}
          </span>
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Thao tác',
      align: 'right',
      render: (p) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleToggleVisibility(p)}
            title={p.isVisible ? 'Ẩn khỏi trang chủ' : 'Hiển thị ra trang chủ'}
            className="p-1.5 text-[#666560] hover:text-[#1A1A18] hover:bg-[#F2EFE9] rounded-sm transition-colors cursor-pointer"
          >
            {p.isVisible ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4 text-neutral-400" />}
          </button>
          <button
            type="button"
            onClick={() => openEditModal(p)}
            title="Chỉnh sửa sản phẩm"
            className="p-1.5 text-[#666560] hover:text-[#9E1B1E] hover:bg-[#F2EFE9] rounded-sm transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeletingProduct(p)}
            title="Xóa sản phẩm"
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
      {/* Header bar */}
      <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 border border-[#E5E2DC] rounded-sm">
        <div>
          <h2 className="text-base font-bold text-[#1A1A18]">
            Quản lý Sản phẩm & Phụ kiện
          </h2>
          <p className="text-xs text-[#666560] mt-0.5">
            Quản lý danh sách smartphone flagship, thông số kỹ thuật và tình trạng kho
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
            onClick={openNewModal}
            className="inline-flex items-center gap-2 h-9 px-4 bg-[#9E1B1E] hover:bg-[#7A1215] text-white text-xs font-semibold uppercase tracking-wider rounded-sm cursor-pointer whitespace-nowrap transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm sản phẩm mới</span>
          </button>
        </div>
      </div>

      {/* Shared Full-width Search & Filter Toolbar */}
      <SearchFilterBar
        searchValue={query}
        onSearchChange={setQuery}
        placeholder="Tìm kiếm sản phẩm theo tên, thương hiệu, mô tả..."
        totalLabel={`Tổng cộng: ${totalCount} sản phẩm`}
        filters={
          <div className="w-56">
            <SearchableCreatableSelect
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={[{ value: 'all', label: 'Tất cả danh mục' }, ...categoryOptions]}
              searchPlaceholder="Tìm danh mục..."
            />
          </div>
        }
      />

      {/* Shared Full-width DataTable */}
      <div className="w-full bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={products}
          rowKey={(p) => p.id}
          sortBy={sortBy}
          sortDir={sortDir}
          onSort={handleSort}
          isLoading={isLoading}
          emptyMessage="Không tìm thấy sản phẩm nào phù hợp với bộ lọc."
        />
      </div>

      {/* Create / Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#E5E2DC] rounded-lg w-full max-w-2xl my-8 overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5E2DC] flex items-center justify-between">
              <h3 className="font-bold text-sm uppercase tracking-wider text-[#1A1A18]">
                {editing.id ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm mới'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-[#666560] hover:text-[#1A1A18]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-sm">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Tên sản phẩm *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setEditing({
                        ...editing,
                        name: nextName,
                        slug: slugTouched ? editing.slug : toSlug(nextName),
                      });
                    }}
                    placeholder="VD: iPhone 16 Pro Max Titan Sa Mạc"
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Đường dẫn tĩnh SEO (Slug)
                  </label>
                  <div className="flex items-center border border-[#E5E2DC] rounded-sm overflow-hidden focus-within:border-[#9E1B1E]">
                    <span className="px-3 h-10 bg-[#F9F8F6] border-r border-[#E5E2DC] text-xs text-[#666560] flex items-center shrink-0">
                      /san-pham/
                    </span>
                    <input
                      type="text"
                      value={editing.slug || ''}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setEditing({ ...editing, slug: e.target.value });
                      }}
                      placeholder="iphone-16-pro-max-titan-sa-mac"
                      className="flex-1 h-10 px-3 text-sm text-[#1A1A18] focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Hãng sản xuất
                  </label>
                  <SearchableCreatableSelect
                    value={editing.brand}
                    onChange={(val) => setEditing({ ...editing, brand: val })}
                    options={brandOptions}
                    placeholder="Chọn hoặc thêm hãng..."
                    searchPlaceholder="Tìm hãng (VD: Apple, Samsung...)"
                    createLabel="Thêm hãng"
                    onCreateOption={handleQuickCreateBrand}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Danh mục phân loại
                  </label>
                  <SearchableCreatableSelect
                    value={editing.category}
                    onChange={(val) =>
                      setEditing({ ...editing, category: val as ProductCategory })
                    }
                    options={categoryOptions}
                    placeholder="Chọn hoặc thêm danh mục..."
                    searchPlaceholder="Tìm danh mục..."
                    createLabel="Thêm danh mục"
                    onCreateOption={handleQuickCreateCategory}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Giá bán niêm yết (VNĐ) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editing.price}
                    onChange={(e) =>
                      setEditing({ ...editing, price: Number(e.target.value) || 0 })
                    }
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Giá thị trường / Giá gốc (nếu có giảm giá)
                  </label>
                  <input
                    type="number"
                    value={editing.originalPrice || ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        originalPrice: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    placeholder="Để trống nếu không giảm giá"
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Số lượng tồn kho
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editing.stockQuantity ?? (editing.inStock ? 10 : 0)}
                    onChange={(e) => {
                      const qty = Math.max(0, Number(e.target.value) || 0);
                      setEditing({
                        ...editing,
                        stockQuantity: qty,
                        inStock: qty > 0,
                      });
                    }}
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Giá vốn nhập gần nhất (VNĐ)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editing.costPrice || ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        costPrice: e.target.value ? Number(e.target.value) : 0,
                      })
                    }
                    placeholder="Tự cập nhật khi lập phiếu nhập kho"
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Nhãn trạng thái (Badge)
                  </label>
                  <input
                    type="text"
                    value={editing.statusNote || ''}
                    onChange={(e) => setEditing({ ...editing, statusNote: e.target.value })}
                    placeholder="VD: Mới ra mắt, Bán chạy, Hàng sẵn giao ngay"
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Tùy chọn dung lượng (phân cách bằng dấu phẩy — để trống nếu không có biến thể)
                  </label>
                  <input
                    type="text"
                    value={storagesText}
                    onChange={(e) => setStoragesText(e.target.value)}
                    placeholder="VD: 128GB, 256GB, 512GB (để trống nếu không có)"
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                  {(() => {
                    const variants = storagesText
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    if (variants.length === 0) return null;
                    return (
                      <div className="mt-3 p-3 bg-[#F9F8F6] border border-[#E5E2DC] rounded-sm space-y-2">
                        <p className="text-[11px] font-semibold text-[#1A1A18]">
                          Bảng giá riêng theo từng biến thể (để trống để dùng giá niêm yết chung)
                        </p>
                        <div className="space-y-2">
                          {variants.map((variant) => (
                            <div
                              key={variant}
                              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                            >
                              <div className="sm:col-span-4 text-xs font-medium text-[#1A1A18] px-2.5 py-1.5 bg-white border border-[#E5E2DC] rounded-sm truncate">
                                {variant}
                              </div>
                              <div className="sm:col-span-4">
                                <input
                                  type="number"
                                  min={0}
                                  value={editing.variantPrices?.[variant] ?? ''}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    const next = { ...(editing.variantPrices || {}) };
                                    if (!raw) {
                                      delete next[variant];
                                    } else {
                                      next[variant] = Number(raw);
                                    }
                                    setEditing({ ...editing, variantPrices: next });
                                  }}
                                  placeholder={`Giá bán (mặc định: ${formatVND(editing.price || 0)})`}
                                  className="w-full h-9 px-2.5 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                                />
                              </div>
                              <div className="sm:col-span-4">
                                <input
                                  type="number"
                                  min={0}
                                  value={editing.variantOriginalPrices?.[variant] ?? ''}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    const next = { ...(editing.variantOriginalPrices || {}) };
                                    if (!raw) {
                                      delete next[variant];
                                    } else {
                                      next[variant] = Number(raw);
                                    }
                                    setEditing({ ...editing, variantOriginalPrices: next });
                                  }}
                                  placeholder={
                                    editing.originalPrice
                                      ? `Giá gốc (mặc định: ${formatVND(editing.originalPrice)})`
                                      : 'Giá gốc riêng (tùy chọn)'
                                  }
                                  className="w-full h-9 px-2.5 text-xs bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#1A1A18]">
                      Biến thể màu sắc ({editing.colors.length})
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          colors: [...editing.colors, { name: '', hex: '#1A1A18' }],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#9E1B1E] border border-[#9E1B1E]/30 hover:bg-[#9E1B1E] hover:text-white rounded-sm transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm màu</span>
                    </button>
                  </div>

                  {editing.colors.length === 0 ? (
                    <p className="text-xs text-[#666560] italic py-2 px-3 bg-[#F9F8F6] border border-dashed border-[#E5E2DC] rounded-sm">
                      Chưa có biến thể màu sắc (trang chủ sẽ không hiển thị chọn màu).
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {editing.colors.map((c, idx) => (
                        <div
                          key={idx}
                          className="p-3 bg-[#F9F8F6] border border-[#E5E2DC] rounded-sm space-y-2.5"
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={c.hex || '#1A1A18'}
                              onChange={(e) => {
                                const next = editing.colors.map((item, i) =>
                                  i === idx ? { ...item, hex: e.target.value } : item,
                                );
                                setEditing({ ...editing, colors: next });
                              }}
                              className="w-11 h-10 p-1 bg-white border border-[#E5E2DC] rounded-sm cursor-pointer shrink-0"
                            />
                            <input
                              type="text"
                              value={c.name}
                              onChange={(e) => {
                                const next = editing.colors.map((item, i) =>
                                  i === idx ? { ...item, name: e.target.value } : item,
                                );
                                setEditing({ ...editing, colors: next });
                              }}
                              placeholder="Tên màu (VD: Titan Sa Mạc)"
                              className="flex-1 h-10 px-3 text-sm bg-white border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setEditing({
                                  ...editing,
                                  colors: editing.colors.filter((_, i) => i !== idx),
                                })
                              }
                              title="Xóa màu này"
                              className="h-10 w-10 flex items-center justify-center bg-white border border-[#E5E2DC] text-[#666560] hover:text-red-600 hover:bg-red-50 rounded-sm cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          {/* Per-Color Photo Album */}
                          <div className="pt-1 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-medium text-[#666560]">
                                Album ảnh riêng cho màu {c.name || `#${idx + 1}`} ({(c.images || []).length} ảnh)
                              </span>
                              <button
                                type="button"
                                onClick={() => setAlbumTarget({ type: 'color', index: idx })}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#1A1A18] bg-white border border-[#E5E2DC] hover:border-[#9E1B1E] hover:text-[#9E1B1E] rounded-sm cursor-pointer"
                              >
                                <ImagePlus className="w-3 h-3" />
                                <span>Thêm ảnh màu này</span>
                              </button>
                            </div>
                            {(c.images || []).length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {(c.images || []).map((imgUrl, imgIdx) => (
                                  <div
                                    key={`${imgUrl}-${imgIdx}`}
                                    className="relative w-14 h-16 bg-white border border-[#E5E2DC] rounded-sm overflow-hidden group"
                                  >
                                    <SmartImage
                                      src={imgUrl}
                                      alt={`${c.name} ${imgIdx + 1}`}
                                      className="w-full h-full object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = editing.colors.map((item, i) =>
                                          i === idx
                                            ? {
                                                ...item,
                                                images: (item.images || []).filter((_, j) => j !== imgIdx),
                                              }
                                            : item,
                                        );
                                        setEditing({ ...editing, colors: next });
                                      }}
                                      className="absolute top-0.5 right-0.5 w-4 h-4 bg-black/70 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                      title="Xóa ảnh"
                                    >
                                      <X className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#1A1A18]">
                      Thông số kỹ thuật ({editing.specs.length})
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          specs: [...editing.specs, { label: '', value: '' }],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18] border border-[#E5E2DC] hover:border-[#1A1A18] rounded-sm transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm thông số</span>
                    </button>
                  </div>

                  {editing.specs.length === 0 ? (
                    <p className="text-xs text-[#666560] italic py-2 px-3 bg-[#F9F8F6] border border-dashed border-[#E5E2DC] rounded-sm">
                      Chưa có thông số kỹ thuật.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {editing.specs.map((spec, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={spec.label}
                            onChange={(e) => {
                              const next = editing.specs.map((item, i) =>
                                i === idx ? { ...item, label: e.target.value } : item,
                              );
                              setEditing({ ...editing, specs: next });
                            }}
                            placeholder="Tên thông số (VD: Chip)"
                            className="w-1/3 h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={spec.value}
                            onChange={(e) => {
                              const next = editing.specs.map((item, i) =>
                                i === idx ? { ...item, value: e.target.value } : item,
                              );
                              setEditing({ ...editing, specs: next });
                            }}
                            placeholder="Giá trị (VD: Apple A19 Pro)"
                            className="flex-1 h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setEditing({
                                ...editing,
                                specs: editing.specs.filter((_, i) => i !== idx),
                              })
                            }
                            title="Xóa thông số"
                            className="h-10 w-10 flex items-center justify-center border border-[#E5E2DC] text-[#666560] hover:text-red-600 hover:bg-red-50 rounded-sm cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <MediaPickerField
                    label="Ảnh đại diện sản phẩm"
                    value={editing.image}
                    onChange={(url) => setEditing({ ...editing, image: url })}
                    placeholder="Chọn hình ảnh đại diện cho sản phẩm..."
                  />
                </div>

                <div className="sm:col-span-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#1A1A18]">
                      Album ảnh chung sản phẩm ({(editing.gallery || []).length})
                    </label>
                    <button
                      type="button"
                      onClick={() => setAlbumTarget({ type: 'gallery' })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#1A1A18] border border-[#E5E2DC] hover:border-[#1A1A18] rounded-sm transition-colors cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Thêm ảnh vào album</span>
                    </button>
                  </div>
                  {(editing.gallery || []).length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {(editing.gallery || []).map((imgUrl, idx) => (
                        <div
                          key={`${imgUrl}-${idx}`}
                          className="relative w-16 h-20 bg-[#F2EFE9] border border-[#E5E2DC] rounded-sm overflow-hidden group"
                        >
                          <SmartImage
                            src={imgUrl}
                            alt={`Album ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setEditing({
                                ...editing,
                                gallery: (editing.gallery || []).filter((_, i) => i !== idx),
                              })
                            }
                            className="absolute top-1 right-1 w-5 h-5 bg-black/70 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Xóa ảnh"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Mô tả ngắn (hiển thị đầu trang &amp; chuẩn SEO meta description)
                  </label>
                  <textarea
                    rows={2}
                    value={editing.description}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    placeholder="Tóm tắt ngắn gọn điểm nổi bật của sản phẩm..."
                    className="w-full p-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1.5">
                    Bài viết mô tả chi tiết sản phẩm (Rich Text Editor)
                  </label>
                  <RichTextEditor
                    value={editing.htmlDescription || ''}
                    onChange={(html) => setEditing({ ...editing, htmlDescription: html })}
                    placeholder="Viết bài đánh giá chi tiết, chèn ảnh thực tế, bảng thông số..."
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-6 pt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1A1A18] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.inStock}
                      onChange={(e) => setEditing({ ...editing, inStock: e.target.checked })}
                      className="accent-[#9E1B1E] w-4 h-4"
                    />
                    <span>Còn hàng tại showroom</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1A1A18] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.isVisible}
                      onChange={(e) => setEditing({ ...editing, isVisible: e.target.checked })}
                      className="accent-[#9E1B1E] w-4 h-4"
                    />
                    <span>Hiển thị ra Storefront</span>
                  </label>
                </div>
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
                  {isSaving ? 'Đang lưu...' : 'Lưu sản phẩm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E2DC] rounded-lg w-full max-w-md p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-base text-[#1A1A18]">Xác nhận xóa sản phẩm</h3>
            <p className="text-xs text-[#666560]">
              Bạn có chắc chắn muốn xóa sản phẩm{' '}
              <strong className="text-[#1A1A18]">{deletingProduct.name}</strong> khỏi hệ thống? Thao tác này không thể hoàn tác.
            </p>
            {deleteError && (
              <p className="p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-sm">
                {deleteError}
              </p>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDeletingProduct(null);
                  setDeleteError(null);
                }}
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

      {albumTarget && editing && (
        <FileManagerDrawer
          isOpen={Boolean(albumTarget)}
          onClose={() => setAlbumTarget(null)}
          onSelectFile={(file) => {
            const url = file.url;
            if (albumTarget.type === 'gallery') {
              setEditing({
                ...editing,
                gallery: [...(editing.gallery || []), url],
              });
            } else {
              const nextColors = editing.colors.map((item, i) =>
                i === albumTarget.index
                  ? { ...item, images: [...(item.images || []), url] }
                  : item,
              );
              setEditing({ ...editing, colors: nextColors });
            }
            setAlbumTarget(null);
          }}
        />
      )}

      <ExcelExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Kết xuất Danh sách Sản phẩm & Tồn kho"
        sheetName="SanPham"
        fileNamePrefix="VPhone_San_Pham_Ton_Kho"
        data={products}
        fields={exportFields}
      />
    </div>
  );
}
