import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Newspaper, Search } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { StorefrontHeader } from '../../components/storefront/StorefrontHeader';
import { FooterSection } from '../../components/storefront/FooterSection';
import { FloatingContact } from '../../components/storefront/FloatingContact';
import { SearchOverlay } from '../../components/storefront/SearchOverlay';
import { CartDrawer } from '../../components/storefront/CartDrawer';
import { BookingModal, PolicyModal } from '../../components/storefront/StorefrontModals';
import { CustomerModals } from '../../components/storefront/CustomerModals';
import { SmartImage } from '../../components/SmartImage';
import { SmoothScrollProvider } from '../../components/SmoothScrollProvider';
import { Pagination } from '../../components/common/Pagination';

export function NewsPage() {
  const { cmsState, isAnyModalOpen, refreshStorefront } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    refreshStorefront();
  }, [refreshStorefront]);

  const visibleArticles = useMemo(
    () => cmsState.articles.filter((a) => a.isVisible),
    [cmsState.articles],
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    visibleArticles.forEach((a) => {
      if (a.category?.trim()) set.add(a.category.trim());
    });
    return Array.from(set);
  }, [visibleArticles]);

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleArticles.filter((a) => {
      if (selectedCategory !== 'all' && a.category?.trim() !== selectedCategory) return false;
      if (q) {
        const text = `${a.title} ${a.excerpt} ${a.category} ${a.author}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [visibleArticles, selectedCategory, query]);

  useEffect(() => {
    setPage(1);
  }, [selectedCategory, query]);

  const pagedArticles = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredArticles.slice(start, start + pageSize);
  }, [filteredArticles, page, pageSize]);

  return (
    <SmoothScrollProvider paused={isAnyModalOpen}>
      <div className="min-h-screen flex flex-col bg-[#F9F8F6] text-[#1A1A18]">
        <StorefrontHeader />

        <main className="flex-1 py-12 sm:py-16 px-4 sm:px-8">
          <div className="max-w-[1320px] mx-auto space-y-10">
            {/* Page Hero Header */}
            <div className="border-b border-[#E5E2DC] pb-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#666560]">
                <Link to="/" className="hover:text-[#9E1B1E] transition-colors">
                  Trang chủ
                </Link>
                <span>/</span>
                <span className="text-[#1A1A18] font-medium">Tin tức &amp; Tạp chí công nghệ</span>
              </div>

              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#9E1B1E]">
                    VPhone Editorial Journal
                  </p>
                  <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1A1A18]">
                    Tất Cả Tin Tức &amp; Đánh Giá
                  </h1>
                  <p className="text-sm text-[#666560] max-w-2xl">
                    Tổng hợp bài viết chuyên sâu về Flagship, nhiếp ảnh di động, trải nghiệm phần cứng và tin tức công nghệ mới nhất.
                  </p>
                </div>

                <p className="text-xs font-semibold text-[#666560] tabular-nums shrink-0">
                  Hiển thị {filteredArticles.length} bài viết
                </p>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-sm border transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-[#9E1B1E] text-white border-[#9E1B1E]'
                      : 'bg-white text-[#666560] border-[#E5E2DC] hover:border-[#1A1A18] hover:text-[#1A1A18]'
                  }`}
                >
                  Tất cả ({visibleArticles.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-sm border transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#9E1B1E] text-white border-[#9E1B1E]'
                        : 'bg-white text-[#666560] border-[#E5E2DC] hover:border-[#1A1A18] hover:text-[#1A1A18]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-[#666560] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm kiếm bài viết..."
                  className="w-full h-10 pl-9 pr-3 text-xs bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none rounded-sm"
                />
              </div>
            </div>

            {/* Articles Grid */}
            {pagedArticles.length === 0 ? (
              <div className="bg-white border border-[#E5E2DC] rounded-sm p-16 text-center space-y-3">
                <Newspaper className="w-10 h-10 text-[#666560]/50 mx-auto stroke-[1.25]" />
                <p className="text-sm font-semibold text-[#1A1A18]">
                  Không tìm thấy bài viết phù hợp
                </p>
                <p className="text-xs text-[#666560]">
                  Thử xóa từ khóa tìm kiếm hoặc chọn danh mục khác.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pagedArticles.map((article) => {
                  const articleUrl = `/tin-tuc/${article.slug || article.id}`;
                  return (
                    <article
                      key={article.id}
                      className="group bg-white border border-[#E5E2DC] hover:border-[#9E1B1E] transition-colors duration-200 rounded-sm flex flex-col justify-between"
                    >
                      <div>
                        <Link
                          to={articleUrl}
                          aria-label={`Đọc bài viết: ${article.title}`}
                          className="block w-full aspect-[16/10] bg-[#ECE8E0] overflow-hidden border-b border-[#E5E2DC]"
                        >
                          <SmartImage
                            src={article.image}
                            alt={article.title}
                            fallbackTitle={article.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </Link>

                        <div className="p-6 space-y-3">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#666560]">
                            <span className="font-semibold text-[#9E1B1E]">
                              {article.category}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{article.readTime}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{article.publishedAt}</span>
                          </div>

                          <Link to={articleUrl} className="block">
                            <h2 className="text-lg font-bold leading-snug text-[#1A1A18] group-hover:text-[#9E1B1E] transition-colors">
                              {article.title}
                            </h2>
                          </Link>

                          <p className="text-sm leading-relaxed text-[#666560] line-clamp-3">
                            {article.excerpt}
                          </p>
                        </div>
                      </div>

                      <div className="px-6 pb-6 pt-3 border-t border-[#E5E2DC]/60 flex items-center justify-between">
                        <Link
                          to={articleUrl}
                          className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.12em] uppercase text-[#1A1A18] group-hover:text-[#9E1B1E] transition-colors"
                        >
                          <span>Đọc bài viết</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                        </Link>
                        {article.author && (
                          <span className="text-[11px] text-[#666560] truncate max-w-[140px]">
                            {article.author}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <Pagination
              totalItems={filteredArticles.length}
              page={page}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        </main>

        <FooterSection />
        <FloatingContact />
        <SearchOverlay />
        <CartDrawer />
        <BookingModal />
        <PolicyModal />
        <CustomerModals />
      </div>
    </SmoothScrollProvider>
  );
}
