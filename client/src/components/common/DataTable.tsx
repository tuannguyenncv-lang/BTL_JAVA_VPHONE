import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Loader2 } from 'lucide-react';
import { SortDirection } from '../../types/cms';
import { Pagination } from './Pagination';

export interface DataTableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  headerClassName?: string;
  cellClassName?: string;
  headerRender?: () => React.ReactNode;
  render: (row: T, index: number) => React.ReactNode;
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
  paginated?: boolean;
  defaultPageSize?: number;
}

/**
 * Shared full-width reusable data table supporting backend column-header sorting
 * and built-in pagination (default 20 records per page).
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
  paginated = true,
  defaultPageSize = 20,
}: DataTableProps<T>) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const totalPages = Math.max(1, Math.ceil(data.length / Math.max(pageSize, 1)));

  // Clamp page when filtered data shrinks
  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  // Reset back to page 1 when dataset length or sort changes
  useEffect(() => {
    setPage(1);
  }, [data.length, sortBy, sortDir]);

  const visibleData = useMemo(() => {
    if (!paginated) return data;
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, paginated, page, pageSize, totalPages]);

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
      <ArrowUp className="w-3.5 h-3.5 text-[#9E1B1E] shrink-0" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#9E1B1E] shrink-0" />
    );
  };

  return (
    <div className="w-full bg-white rounded-sm border border-[#E5E2DC] shadow-xs overflow-hidden relative">
      {isLoading && data.length > 0 && (
        <div className="absolute top-2.5 right-3 z-10 flex items-center gap-1.5 px-2.5 py-1 bg-white/95 border border-[#E5E2DC] rounded-full shadow-xs text-[11px] text-[#666560]">
          <Loader2 className="w-3 h-3 animate-spin text-[#9E1B1E]" />
          <span>Đang cập nhật...</span>
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F9F8F6] text-[10px] uppercase tracking-wider text-[#666560] border-b border-[#E5E2DC]">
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
                    {col.headerRender ? (
                      col.headerRender()
                    ) : isSortable ? (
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
                <td colSpan={columns.length} className="px-4 py-12 text-center text-[#666560]">
                  <div className="inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#9E1B1E]" />
                    <span>Đang tải dữ liệu...</span>
                  </div>
                </td>
              </tr>
            ) : visibleData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-[#666560]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              visibleData.map((row, rowIdx) => {
                const safePage = Math.min(Math.max(1, page), totalPages);
                const globalIndex = paginated ? (safePage - 1) * pageSize + rowIdx : rowIdx;
                return (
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
                        {col.render(row, globalIndex)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {paginated && (
        <Pagination
          page={page}
          pageSize={pageSize}
          totalItems={data.length}
          onPageChange={setPage}
          onPageSizeChange={(next) => {
            setPageSize(next);
            setPage(1);
          }}
        />
      )}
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
