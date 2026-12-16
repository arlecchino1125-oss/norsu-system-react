import React, { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from '../../icons/solarIcons';
import { paginateRows } from './paginateRows';

type SortDirection = 'asc' | 'desc';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  accessor?: (row: T, index: number) => React.ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
  tdClassName?: string;
  sortable?: boolean;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: keyof T | ((row: T, index: number) => React.Key);
  emptyMessage?: string;
  pagination?: DataTablePagination;
}

interface DataTablePagination {
  page: number;
  pageSize: number;
  pageSizeOptions?: readonly number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

const defaultSortValue = (value: React.ReactNode) => {
  if (typeof value === 'number') return value;
  return String(value ?? '');
};

export default function DataTable<T>({
  columns,
  rows,
  rowKey,
  emptyMessage = 'No records found.',
  pagination
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const sortedRows = rows.toSorted((left, right) => {
    if (!sortKey) return 0;

    const column = columns.find((item) => item.key === sortKey);
    if (!column) return 0;

    const leftValue = column.sortValue
      ? column.sortValue(left)
      : defaultSortValue(column.accessor ? column.accessor(left, 0) : '');
    const rightValue = column.sortValue
      ? column.sortValue(right)
      : defaultSortValue(column.accessor ? column.accessor(right, 0) : '');

    if (leftValue < rightValue) return sortDirection === 'asc' ? -1 : 1;
    if (leftValue > rightValue) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const handleSort = (column: DataTableColumn<T>) => {
    if (!column.sortable) return;

    if (sortKey === column.key) {
      setSortDirection((previous) => (previous === 'asc' ? 'desc' : 'asc'));
      return;
    }

    setSortKey(column.key);
    setSortDirection('asc');
  };

  const pageData = pagination
    ? paginateRows(sortedRows, pagination.page, pagination.pageSize)
    : { rows: sortedRows, page: 1, pageSize: sortedRows.length || 1, totalPages: 1, start: 0 };
  const rangeStart = sortedRows.length === 0 ? 0 : pageData.start + 1;
  const rangeEnd = sortedRows.length === 0 ? 0 : pageData.start + pageData.rows.length;

  return (
    <div className="overflow-hidden rounded-xl md:rounded-3xl border border-slate-200/80 bg-white shadow-2xs md:shadow-xs">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200/70 text-sm max-md:block">
          <thead className="max-md:hidden bg-slate-50/75 border-b border-slate-200/70">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className={`px-5 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-slate-600 ${column.className || ''}`.trim()}>
                  <button
                    type="button"
                    onClick={() => handleSort(column)}
                    className={`inline-flex items-center gap-1.5 ${column.sortable ? 'hover:text-slate-900 cursor-pointer' : 'cursor-default'}`}
                  >
                    <span>{column.header}</span>
                    {column.sortable && sortKey === column.key ? (
                      sortDirection === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
                    ) : null}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="max-md:block max-md:p-2 max-md:space-y-2 max-md:divide-y-0 divide-y divide-slate-100/90 bg-slate-50/30 md:bg-transparent">
            {pageData.rows.length === 0 ? (
              <tr className="max-md:block">
                <td colSpan={columns.length} className="max-md:block px-5 py-10 text-center text-sm font-medium text-slate-500">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              pageData.rows.map((row, index) => (
                <tr key={typeof rowKey === 'function' ? rowKey(row, index) : String(row[rowKey])} className="max-md:flex max-md:flex-col max-md:relative max-md:rounded-xl max-md:border max-md:border-slate-200/85 max-md:bg-white max-md:p-3 max-md:shadow-2xs hover:bg-blue-50/35 transition-colors">
                  {columns.map((column) => (
                    <td key={column.key} className={`px-5 py-3.5 text-slate-700 ${column.className || ''} ${column.tdClassName || 'max-md:block max-md:p-0'}`.trim()}>
                      {column.accessor ? column.accessor(row, index) : null}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {pagination ? (
        <div className="flex flex-wrap items-center justify-between gap-2 md:gap-3 border-t border-slate-200/60 bg-slate-50/40 px-3 py-2.5 max-md:pr-14 md:px-5 md:py-3 text-xs md:text-sm text-slate-600">
          <div className="flex flex-wrap items-center gap-2 md:gap-3">
            <label className="flex items-center gap-1.5 md:gap-2 font-semibold text-slate-600">
              <span className="hidden sm:inline text-xs">Rows per page</span>
              <span className="sm:hidden text-[11px]">Rows</span>
              <select
                aria-label="Rows per page"
                value={pagination.pageSize}
                onChange={(event) => pagination.onPageSizeChange(Number(event.target.value))}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 md:px-3 md:py-1 text-xs font-bold text-slate-800 outline-none focus:border-blue-500"
              >
                {(pagination.pageSizeOptions || [5, 10, 30]).map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
            <span aria-live="polite" className="text-[11px] md:text-xs font-semibold text-slate-500 tabular-nums">
              Showing {rangeStart}–{rangeEnd} of {sortedRows.length}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous page"
              disabled={pageData.page <= 1}
              onClick={() => pagination.onPageChange(pageData.page - 1)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="px-2 text-[11px] md:text-xs font-bold text-slate-700 tabular-nums">
              {pageData.page} / {pageData.totalPages}
            </span>
            <button
              type="button"
              aria-label="Next page"
              disabled={pageData.page >= pageData.totalPages}
              onClick={() => pagination.onPageChange(pageData.page + 1)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
