import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import type { ProductCategory } from '../../types/cms';
import { filterAndSortProducts } from '../../utils/storeLogic';
import { ProductCard } from './ProductCard';

const CATEGORY_TABS: { key: ProductCategory | 'all'; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'iphone', label: 'Apple iPhone' },
  { key: 'samsung', label: 'Samsung' },
  { key: 'android', label: 'Xiaomi & Flagship' },
  { key: 'accessories', label: 'Phụ kiện' },
];

export function CatalogSection() {
  const { cmsState, activeCategory, setActiveCategory } = useStore();
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc'>(
    'default',
  );

  const visibleProducts = filterAndSortProducts(cmsState.products, {
    category: activeCategory,
    onlyVisible: true,
    sortBy,
  });

  return (
    <section
      id="catalog"
      aria-label="Bộ sưu tập sản phẩm Flagship"
      className="py-16 sm:py-24 px-4 sm:px-8 border-b border-[#E5E2DC] bg-[#F9F8F6]"
    >
      <div className="max-w-[1320px] mx-auto">
        {/* Section Heading & Controls */}
        <div className="space-y-6 mb-10 pb-6 border-b border-[#E5E2DC]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#9E1B1E]">
                03. Tuyển Chọn Flagship 2026
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.015em] text-[#1A1A18]">
                Bộ Sưu Tập Thiết Bị & Phụ Kiện
              </h2>
            </div>
            <p className="text-xs font-medium text-[#666560] tabular-nums">
              Hiển thị {visibleProducts.length} sản phẩm chính hãng
            </p>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Category Filter Buttons */}
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="tablist"
              aria-label="Lọc theo danh mục"
            >
              {CATEGORY_TABS.map((tab) => {
                const isActive = activeCategory === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(tab.key)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-sm border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#9E1B1E] text-white border-[#9E1B1E]'
                        : 'bg-white text-[#666560] border-[#E5E2DC] hover:border-[#1A1A18] hover:text-[#1A1A18]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Sort Select */}
            <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
              <label htmlFor="catalog-sort" className="sr-only">
                Sắp xếp sản phẩm
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'default' | 'price-asc' | 'price-desc',
                  )
                }
                className="h-9 px-3 text-xs font-medium bg-white border border-[#E5E2DC] text-[#1A1A18] rounded-sm focus:outline-none focus:border-[#9E1B1E]"
              >
                <option value="default">Sắp xếp: Nổi bật</option>
                <option value="price-asc">Giá: Thấp đến cao</option>
                <option value="price-desc">Giá: Cao đến thấp</option>
              </select>
            </div>
          </div>
        </div>

        {/* 4-Column Product Grid */}
        {visibleProducts.length === 0 ? (
          <div className="bg-white border border-[#E5E2DC] p-12 text-center space-y-4 rounded-sm">
            <p className="text-base font-semibold text-[#1A1A18]">
              Hiện chưa có sản phẩm hiển thị trong danh mục này.
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white bg-[#9E1B1E] hover:bg-[#7A1215] rounded-sm cursor-pointer"
            >
              Xem toàn bộ sản phẩm
            </button>
          </div>
        ) : (
          <div
            data-testid="catalog-product-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
