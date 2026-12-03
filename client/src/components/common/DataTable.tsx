import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Loader2 } from 'lucide-react';
import { SortDirection } from '../../types/cms';

export interface DataTableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  headerClassName?: string;
  cellClassName?: string;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  sortBy?: string;
  sortDir?: SortDirection;
  onSort?: (key: string) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
}

/**
 * Shared full-width reusable data table supporting backend column-header sorting.
 */
export function DataTable<T>({
  columns,
  data,
  rowKey,
  sortBy,
  sortDir = 'desc',
  onSort,
  isLoading = false,
  emptyMessage = 'Không có dữ liệu phù hợp.',
  onRowClick,
}: DataTableProps<T>) {
  const alignClass = (align?: 'left' | 'right' | 'center') => {
    if (align === 'right') return 'text-right';
    if (align === 'center') return 'text-center';
    return 'text-left';
  };

  const renderSortIcon = (colKey: string) => {
    if (sortBy !== colKey) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-[#A5A198] group-hover:text-[#1A1A18] transition-colors shrink-0" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
    );
  };

  return (
    <div className="w-full bg-white rounded-xl border border-[#E2DFD8] shadow-xs overflow-hidden relative">
      {isLoading && data.length > 0 && (
        <div className="absolute top-2.5 right-3 z-10 flex items-center gap-1.5 px-2.5 py-1 bg-white/95 border border-[#E2DFD8] rounded-full shadow-xs text-[11px] text-[#7C7971]">
          <Loader2 className="w-3 h-3 animate-spin text-[#D4AF37]" />
          <span>Đang cập nhật...</span>
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F9F8F6] text-[10px] uppercase tracking-wider text-[#7C7971] border-b border-[#E2DFD8]">
            <tr>
              {columns.map((col) => {
                const isSortable = Boolean(col.sortable && onSort);
                const isActive = sortBy === col.key;
                const justify =
                  col.align === 'right'
                    ? 'justify-end'
                    : col.align === 'center'
                    ? 'justify-center'
                    : 'justify-start';

                return (
                  <th
                    key={col.key}
                    className={`px-4 py-3.5 font-semibold whitespace-nowrap ${alignClass(col.align)} ${col.headerClassName ?? ''}`}
                  >
                    {isSortable ? (
                      <button
                        type="button"
                        onClick={() => onSort!(col.key)}
                        className={`group inline-flex items-center gap-1.5 w-full ${justify} hover:text-[#1A1A18] transition-colors cursor-pointer select-none ${
                          isActive ? 'text-[#1A1A18]' : ''
                        }`}
                      >
                        <span>{col.label}</span>
                        {renderSortIcon(col.key)}
                      </button>
                    ) : (
                      <span>{col.label}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0EFEA]">
            {isLoading && data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-[#7C7971]">
                  <div className="inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#D4AF37]" />
                    <span>Đang tải dữ liệu...</span>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-[#7C7971]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`hover:bg-[#F9F8F6]/70 transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3.5 ${alignClass(col.align)} ${col.cellClassName ?? ''}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Helper to toggle server-side sort state cleanly across all list pages.
 */
export function getNextSortState(
  currentSortBy: string,
  currentSortDir: SortDirection,
  clickedCol: string
): { sortBy: string; sortDir: SortDirection } {
  if (currentSortBy === clickedCol) {
    return {
      sortBy: clickedCol,
      sortDir: currentSortDir === 'asc' ? 'desc' : 'asc',
    };
  }
  return {
    sortBy: clickedCol,
    sortDir: 'asc',
  };
}

