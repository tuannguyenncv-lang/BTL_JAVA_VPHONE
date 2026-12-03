import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { filterAndSortProducts, formatVND } from '../../utils/storeLogic';
import { SmartImage } from '../SmartImage';

export function SearchOverlay() {
  const { cmsState, isSearchOpen, setIsSearchOpen, setSelectedProduct } =
    useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isSearchOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    } else {
      setQuery('');
    }
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSearchOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSearchOpen, setIsSearchOpen]);

  if (!isSearchOpen) return null;

  const results = filterAndSortProducts(cmsState.products, {
    query,
    onlyVisible: true,
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm sản phẩm VPhone"
      className="fixed inset-0 z-50 bg-[#F9F8F6]/98 backdrop-blur-md flex flex-col"
    >
      {/* Top Bar */}
      <div className="border-b border-[#E5E2DC] px-4 sm:px-8 py-4">
        <div className="max-w-[1040px] mx-auto flex items-center justify-between gap-4">
          <span className="text-xs font-bold tracking-[0.22em] uppercase text-[#9E1B1E]">
            Tìm kiếm Flagship & Phụ kiện
          </span>
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            aria-label="Đóng tìm kiếm"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider border border-[#E5E2DC] bg-white hover:border-[#1A1A18] text-[#1A1A18] rounded-sm cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Đóng</span>
          </button>
        </div>
      </div>

      {/* Search Input & Results */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-10">
        <div className="max-w-[1040px] mx-auto space-y-8">
          <div className="relative">
            <label htmlFor="vphone-search-input" className="sr-only">
              Tìm kiếm theo tên máy, dung lượng hoặc giá
            </label>
            <Search className="w-5 h-5 text-[#666560] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="vphone-search-input"
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập tên máy, hãng, dung lượng (VD: iPhone 17, Fold, 512GB, GaN)..."
              className="w-full h-14 pl-12 pr-12 text-base bg-white border border-[#E5E2DC] focus:border-[#9E1B1E] focus:outline-none text-[#1A1A18] rounded-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#666560] hover:text-[#1A1A18] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-[#666560]">
            <span>
              {query.trim()
                ? `Tìm thấy ${results.length} sản phẩm phù hợp`
                : `Đang hiển thị ${results.length} sản phẩm nổi bật`}
            </span>
          </div>

          {results.length === 0 ? (
            <div className="bg-white border border-[#E5E2DC] p-10 text-center rounded-sm space-y-2">
              <p className="text-sm font-semibold text-[#1A1A18]">
                Không tìm thấy sản phẩm khớp với "{query}"
              </p>
              <p className="text-xs text-[#666560]">
                Hãy thử tìm theo tên hãng như iPhone, Samsung, Xiaomi, OPPO hoặc
                phụ kiện GaN, ANC.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {results.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => {
                    setIsSearchOpen(false);
                    setSelectedProduct(product);
                  }}
                  className="group flex items-center gap-4 p-3 bg-white border border-[#E5E2DC] hover:border-[#9E1B1E] transition-colors rounded-sm text-left cursor-pointer"
                >
                  <div className="w-20 h-24 bg-[#F2EFE9] border border-[#E5E2DC] shrink-0 overflow-hidden">
                    <SmartImage
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666560]">
                      {product.brand} · {product.storages.join(' / ')}
                    </p>
                    <p className="text-sm font-bold text-[#1A1A18] group-hover:text-[#9E1B1E] transition-colors truncate">
                      {product.name}
                    </p>
                    <p className="text-sm font-bold text-[#9E1B1E] tabular-nums">
                      {formatVND(product.price)}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#666560] group-hover:text-[#9E1B1E] shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
