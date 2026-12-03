import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchFilterBarProps {
  searchValue: string;
  onSearchChange: (val: string) => void;
  placeholder?: string;
  filters?: React.ReactNode;
  rightSlot?: React.ReactNode;
  totalLabel?: string;
}

/**
 * Shared full-width search and filter toolbar for all admin management pages.
 */
export function SearchFilterBar({
  searchValue,
  onSearchChange,
  placeholder = 'Tìm kiếm...',
  filters,
  rightSlot,
  totalLabel,
}: SearchFilterBarProps) {
  return (
    <div className="w-full flex flex-col lg:flex-row lg:items-center gap-3 bg-white p-3.5 rounded-xl border border-[#E2DFD8] shadow-xs">
      <div className="relative flex-1 w-full">
        <Search className="w-4 h-4 text-[#7C7971] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-10 pr-9 py-2 bg-[#F9F8F6] border border-[#E2DFD8] rounded-lg text-xs text-[#1A1A18] focus:outline-none focus:border-[#D4AF37] transition-colors"
        />
        {searchValue && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Xóa từ khóa tìm kiếm"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7C7971] hover:text-[#1A1A18] rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {filters && <div className="flex flex-wrap items-center gap-2 shrink-0">{filters}</div>}

      {(totalLabel || rightSlot) && (
        <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
          {totalLabel && <span className="text-xs text-[#7C7971] whitespace-nowrap">{totalLabel}</span>}
          {rightSlot}
        </div>
      )}
    </div>
  );
}

