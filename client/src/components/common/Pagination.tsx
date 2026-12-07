import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  pageSizeOptions?: number[];
  showWhenSinglePage?: boolean;
  className?: string;
}

export function Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100],
  showWhenSinglePage = true,
  className = '',
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(pageSize, 1)));
  const safePage = Math.min(Math.max(1, page), totalPages);

  if (!showWhenSinglePage && totalItems <= pageSize) {
    return null;
  }

  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  const buildPageNumbers = (): (number | 'ellipsis-left' | 'ellipsis-right')[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | 'ellipsis-left' | 'ellipsis-right')[] = [1];
    const left = Math.max(2, safePage - 1);
    const right = Math.min(totalPages - 1, safePage + 1);

    if (left > 2) pages.push('ellipsis-left');
    for (let p = left; p <= right; p++) pages.push(p);
    if (right < totalPages - 1) pages.push('ellipsis-right');
    pages.push(totalPages);
    return pages;
  };

  const pageNumbers = buildPageNumbers();

  return (
    <div
      className={`px-4 py-3 bg-[#F9F8F6] border-t border-[#E5E2DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${className}`}
    >
      {/* Left: Range Summary & Page Size Selector */}
      <div className="flex flex-wrap items-center gap-3 text-[#666560]">
        <span className="tabular-nums">
          Hiển thị{' '}
          <strong className="text-[#1A1A18]">
            {startIdx}–{endIdx}
          </strong>{' '}
          trên <strong className="text-[#1A1A18]">{totalItems}</strong> bản ghi
        </span>

        {onPageSizeChange && (
          <div className="inline-flex items-center gap-1.5">
            <label htmlFor="pagination-size" className="text-[#666560]">
              Số dòng/trang:
            </label>
            <select
              id="pagination-size"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value) || 20)}
              className="h-7 px-2 text-xs font-semibold bg-white border border-[#E5E2DC] text-[#1A1A18] rounded-sm focus:outline-none focus:border-[#9E1B1E] cursor-pointer tabular-nums"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Right: Page Navigation Buttons */}
      <div className="flex items-center gap-1 self-end sm:self-auto">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={safePage <= 1}
          title="Trang đầu"
          className="w-7 h-7 inline-flex items-center justify-center border border-[#E5E2DC] bg-white text-[#1A1A18] rounded-sm hover:border-[#9E1B1E] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronsLeft className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          title="Trang trước"
          className="w-7 h-7 inline-flex items-center justify-center border border-[#E5E2DC] bg-white text-[#1A1A18] rounded-sm hover:border-[#9E1B1E] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {pageNumbers.map((item) =>
          typeof item === 'string' ? (
            <span
              key={item}
              className="px-1.5 text-[#666560] select-none"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              className={`min-w-[28px] h-7 px-2 inline-flex items-center justify-center border text-xs font-semibold rounded-sm tabular-nums cursor-pointer transition-colors ${
                item === safePage
                  ? 'bg-[#9E1B1E] text-white border-[#9E1B1E]'
                  : 'bg-white text-[#1A1A18] border-[#E5E2DC] hover:border-[#9E1B1E]'
              }`}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          title="Trang sau"
          className="w-7 h-7 inline-flex items-center justify-center border border-[#E5E2DC] bg-white text-[#1A1A18] rounded-sm hover:border-[#9E1B1E] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={safePage >= totalPages}
          title="Trang cuối"
          className="w-7 h-7 inline-flex items-center justify-center border border-[#E5E2DC] bg-white text-[#1A1A18] rounded-sm hover:border-[#9E1B1E] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronsRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

