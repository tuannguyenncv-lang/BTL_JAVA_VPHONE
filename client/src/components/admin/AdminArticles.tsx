import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Eye, EyeOff, FileSpreadsheet, Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiGetArticles, apiSaveArticle, apiDeleteArticle } from '../../api';
import type { Article, SortDirection } from '../../types/cms';
import { SmartImage } from '../SmartImage';
import { DataTable, DataTableColumn } from '../common/DataTable';
import { SearchFilterBar } from '../common/SearchFilterBar';
import { MediaPickerField } from '../common/MediaPickerField';
import { SearchableCreatableSelect, SelectOption } from '../common/SearchableCreatableSelect';
import { RichTextEditor } from '../common/RichTextEditor';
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

function htmlToPlainParagraphs(html: string): string[] {
  if (!html) return [];
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const blocks = Array.from(doc.body.querySelectorAll('p, h2, h3, li, blockquote'));
  if (blocks.length > 0) {
    return blocks.map((el) => el.textContent?.trim() || '').filter(Boolean);
  }
  const plain = doc.body.textContent?.trim() || '';
  return plain ? [plain] : [];
}

const EMPTY_ARTICLE: Article = {
  id: '',
  title: '',
  category: 'Đánh giá Flagship',
  readTime: '5 phút đọc',
  publishedAt: new Date().toLocaleDateString('vi-VN'),
  author: 'Ban Biên Tập VPhone',
  excerpt: '',
  content: [''],
  image: '/assets/images/editorial_flagship_journal_1794800171293.jpg',
  isVisible: true,
};

export function AdminArticles() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<string>('publishedAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const [editing, setEditing] = useState<Article | null>(null);
  const [contentText, setContentText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [deletingArticle, setDeletingArticle] = useState<Article | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const exportFields = useMemo<ExcelFieldDef<Article>[]>(
    () => [
      { key: 'stt', label: 'STT', type: 'number', width: 55, getValue: (_, i) => i + 1 },
      { key: 'title', label: 'Tiêu đề bài viết', width: 280, getValue: (a) => a.title },
      { key: 'slug', label: 'Đường dẫn (Slug)', width: 220, defaultSelected: false, getValue: (a) => a.slug || '' },
      { key: 'category', label: 'Chuyên mục', width: 150, getValue: (a) => a.category },
      { key: 'author', label: 'Tác giả', width: 160, getValue: (a) => a.author },
      { key: 'publishedAt', label: 'Ngày đăng', width: 120, getValue: (a) => a.publishedAt },
      { key: 'readTime', label: 'Thời lượng đọc', width: 110, defaultSelected: false, getValue: (a) => a.readTime },
      { key: 'isVisible', label: 'Trạng thái', width: 125, getValue: (a) => (a.isVisible ? 'Đang hiển thị' : 'Đang ẩn') },
      { key: 'excerpt', label: 'Tóm tắt bài viết', width: 320, getValue: (a) => a.excerpt },
    ],
    []
  );

  const fetchArticles = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiGetArticles({
        q: searchQuery.trim() || undefined,
        sortBy,
        sortDir,
      });
      if (res.success && res.data) {
        setArticles(res.data);
        setTotalCount(res.total ?? res.data.length);
      }
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, sortBy, sortDir]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const [customCategories, setCustomCategories] = useState<SelectOption[]>([]);

  const articleCategoryOptions = useMemo<SelectOption[]>(() => {
    const map = new Map<string, SelectOption>([
      ['Đánh giá Flagship', { value: 'Đánh giá Flagship', label: 'Đánh giá Flagship' }],
      ['Trên tay & Trải nghiệm', { value: 'Trên tay & Trải nghiệm', label: 'Trên tay & Trải nghiệm' }],
      ['Tin tức Công nghệ', { value: 'Tin tức Công nghệ', label: 'Tin tức Công nghệ' }],
      ['Mẹo & Thủ thuật', { value: 'Mẹo & Thủ thuật', label: 'Mẹo & Thủ thuật' }],
    ]);
    customCategories.forEach((c) => map.set(c.value, c));
    articles.forEach((a) => {
      if (a.category && !map.has(a.category)) {
        map.set(a.category, { value: a.category, label: a.category });
      }
    });
    return Array.from(map.values());
  }, [customCategories, articles]);

  const handleQuickCreateArticleCategory = (name: string): SelectOption => {
    const opt: SelectOption = { value: name, label: name };
    setCustomCategories((prev) => [...prev, opt]);
    return opt;
  };

  const handleSort = (columnKey: string) => {
    if (sortBy === columnKey) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(columnKey);
      setSortDir('asc');
    }
  };

  const [slugTouched, setSlugTouched] = useState(false);

  const openNew = () => {
    setEditing({ ...EMPTY_ARTICLE, id: '', slug: '', htmlContent: '' });
    setContentText('');
    setSlugTouched(false);
  };

  const openEdit = (article: Article) => {
    const initialHtml =
      article.htmlContent && article.htmlContent.trim().length > 0
        ? article.htmlContent
        : (article.content || [])
            .filter(Boolean)
            .map((p) => `<p>${p}</p>`)
            .join('');
    setEditing({
      ...article,
      slug: article.slug || toSlug(article.title),
      htmlContent: initialHtml,
    });
    setContentText(initialHtml);
    setSlugTouched(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;

    const paragraphs = htmlToPlainParagraphs(contentText);
    const finalSlug = toSlug(editing.slug?.trim() || editing.title);

    setIsSaving(true);
    try {
      const res = await apiSaveArticle({
        ...editing,
        slug: finalSlug,
        title: editing.title.trim(),
        excerpt: editing.excerpt.trim(),
        htmlContent: contentText,
        content: paragraphs.length > 0 ? paragraphs : (editing.excerpt.trim() ? [editing.excerpt.trim()] : []),
      });
      if (res.success) {
        setEditing(null);
        await fetchArticles();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleVisibility = async (article: Article) => {
    const updated = { ...article, isVisible: !article.isVisible };
    await apiSaveArticle(updated);
    await fetchArticles();
  };

  const handleDelete = async () => {
    if (!deletingArticle) return;
    await apiDeleteArticle(deletingArticle.id);
    setDeletingArticle(null);
    await fetchArticles();
  };

  const columns: DataTableColumn<Article>[] = [
    {
      key: 'image',
      label: 'Ảnh bìa',
      align: 'center',
      render: (a) => (
        <div className="w-16 h-12 bg-[#F2EFE9] border border-[#E5E2DC] rounded-sm overflow-hidden flex items-center justify-center mx-auto">
          <SmartImage
            src={a.image}
            alt={a.title}
            className="w-full h-full object-cover"
          />
        </div>
      ),
    },
    {
      key: 'title',
      label: 'Tiêu đề & Tóm tắt',
      sortable: true,
      render: (a) => (
        <div className="max-w-md">
          <p className="font-bold text-[#1A1A18] text-sm line-clamp-1">{a.title}</p>
          <p className="text-xs text-[#666560] line-clamp-1">{a.excerpt}</p>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Chuyên mục',
      render: (a) => (
        <span className="inline-block px-2.5 py-1 text-xs font-medium bg-[#F2EFE9] text-[#1A1A18] rounded-sm">
          {a.category}
        </span>
      ),
    },
    {
      key: 'publishedAt',
      label: 'Ngày đăng & Tác giả',
      sortable: true,
      render: (a) => (
        <div className="text-xs">
          <p className="font-semibold text-[#1A1A18] tabular-nums">{a.publishedAt}</p>
          <p className="text-[#666560]">{a.author || a.readTime}</p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái',
      render: (a) => (
        <span
          className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-sm ${
            a.isVisible
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-neutral-100 text-neutral-500 border border-neutral-200'
          }`}
        >
          {a.isVisible ? 'Đang hiển thị' : 'Đang ẩn'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Thao tác',
      align: 'right',
      render: (a) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleToggleVisibility(a)}
            title={a.isVisible ? 'Ẩn' : 'Hiện'}
            className="p-1.5 text-[#666560] hover:text-[#1A1A18] hover:bg-[#F2EFE9] rounded-sm transition-colors cursor-pointer"
          >
            {a.isVisible ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4 text-neutral-400" />}
          </button>
          <button
            type="button"
            onClick={() => openEdit(a)}
            title="Chỉnh sửa bài viết"
            className="p-1.5 text-[#666560] hover:text-[#9E1B1E] hover:bg-[#F2EFE9] rounded-sm transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeletingArticle(a)}
            title="Xóa bài viết"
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
            Tạp chí Công nghệ & Bài viết Đánh giá
          </h2>
          <p className="text-xs text-[#666560] mt-0.5">
            Quản lý các bài viết chuyên sâu về công nghệ và trên tay các dòng flagship mới nhất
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
            <span>Viết bài mới</span>
          </button>
        </div>
      </div>

      {/* Full-width Search Filter Bar */}
      <SearchFilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        placeholder="Tìm kiếm bài viết theo tiêu đề, tóm tắt..."
        totalLabel={`Tổng cộng: ${totalCount} bài viết`}
      />

      {/* Full-width DataTable */}
      <div className="w-full bg-white border border-[#E5E2DC] rounded-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={articles}
          rowKey={(a) => a.id}
          sortBy={sortBy}
          sortDir={sortDir}
          onSort={handleSort}
          isLoading={isLoading}
          emptyMessage="Chưa có bài viết nào hoặc không khớp tìm kiếm."
        />
      </div>

      {/* Modal Edit / Add Article */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#E5E2DC] rounded-lg w-full max-w-2xl my-8 overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E5E2DC] flex items-center justify-between">
              <h3 className="font-bold text-sm uppercase tracking-wider text-[#1A1A18]">
                {editing.id ? 'Chỉnh sửa bài viết' : 'Viết bài mới'}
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
              <div>
                <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                  Tiêu đề bài viết *
                </label>
                <input
                  type="text"
                  required
                  value={editing.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setEditing({
                      ...editing,
                      title: nextTitle,
                      slug: slugTouched ? editing.slug : toSlug(nextTitle),
                    });
                  }}
                  placeholder="VD: Trên tay Flagship 2026: Tinh hoa cơ khí & AI thế hệ mới"
                  className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                  Đường dẫn tĩnh SEO (Slug)
                </label>
                <div className="flex items-center border border-[#E5E2DC] rounded-sm overflow-hidden focus-within:border-[#9E1B1E]">
                  <span className="px-3 h-10 bg-[#F9F8F6] border-r border-[#E5E2DC] text-xs text-[#666560] flex items-center shrink-0">
                    /tin-tuc/
                  </span>
                  <input
                    type="text"
                    value={editing.slug || ''}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setEditing({ ...editing, slug: e.target.value });
                    }}
                    placeholder="tren-tay-flagship-2026"
                    className="flex-1 h-10 px-3 text-sm text-[#1A1A18] focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Chuyên mục
                  </label>
                  <SearchableCreatableSelect
                    value={editing.category}
                    onChange={(val) => setEditing({ ...editing, category: val })}
                    options={articleCategoryOptions}
                    placeholder="Chọn hoặc thêm chuyên mục..."
                    searchPlaceholder="Tìm chuyên mục..."
                    createLabel="Thêm chuyên mục"
                    onCreateOption={handleQuickCreateArticleCategory}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Thời lượng đọc
                  </label>
                  <input
                    type="text"
                    value={editing.readTime}
                    onChange={(e) => setEditing({ ...editing, readTime: e.target.value })}
                    placeholder="VD: 5 phút đọc"
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                    Tác giả
                  </label>
                  <input
                    type="text"
                    value={editing.author}
                    onChange={(e) => setEditing({ ...editing, author: e.target.value })}
                    placeholder="VD: Ban Biên Tập VPhone"
                    className="w-full h-10 px-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A1A18] mb-1">
                  Đoạn trích tóm tắt ngắn
                </label>
                <textarea
                  rows={2}
                  value={editing.excerpt}
                  onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                  placeholder="Tóm tắt nội dung bài viết..."
                  className="w-full p-3 text-sm border border-[#E5E2DC] rounded-sm focus:border-[#9E1B1E] focus:outline-none"
                />
              </div>

              <div>
                <MediaPickerField
                  label="Ảnh bìa bài viết"
                  value={editing.image}
                  onChange={(url) => setEditing({ ...editing, image: url })}
                  placeholder="Chọn ảnh từ kho tập tin..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A1A18] mb-1.5">
                  Nội dung bài viết (Rich Text Editor)
                </label>
                <RichTextEditor
                  value={contentText}
                  onChange={setContentText}
                  placeholder="Soạn thảo nội dung bài viết với tiêu đề, định dạng, hình ảnh và liên kết..."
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
                  <span>Hiển thị trên Storefront</span>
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
                  {isSaving ? 'Đang lưu...' : 'Lưu bài viết'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingArticle && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E2DC] rounded-lg w-full max-w-md p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-base text-[#1A1A18]">Xác nhận xóa bài viết</h3>
            <p className="text-xs text-[#666560]">
              Bạn có chắc chắn muốn xóa bài viết{' '}
              <strong className="text-[#1A1A18]">{deletingArticle.title}</strong>? Thao tác này không thể hoàn tác.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingArticle(null)}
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
        title="Kết xuất Danh sách Bài viết Tạp chí"
        sheetName="TapChi"
        fileNamePrefix="VPhone_Tap_Chi_Cong_Nghe"
        data={articles}
        fields={exportFields}
      />
    </div>
  );
}
