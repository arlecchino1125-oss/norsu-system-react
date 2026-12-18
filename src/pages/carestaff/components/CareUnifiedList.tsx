import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight
} from '../../../components/icons/solarIcons';
import { abbreviateCourseName } from '../features/population/utils';

export const CARE_PAGE_SHELL_CLASS =
    'flex h-full min-h-0 w-full min-w-0 flex-col gap-2.5 md:gap-4 animate-fade-in';

export const CARE_HERO_BANNER_CLASS =
    'care-glass-sapphire relative overflow-hidden rounded-xl md:rounded-3xl bg-gradient-to-r from-[#0a192f] via-[#112a5c] to-[#0f2952] px-3.5 py-2.5 sm:p-5 md:p-6 text-white shadow-sm border border-white/15 shrink-0';

export const CARE_HERO_TITLE_CLASS =
    'text-base sm:text-2xl font-extrabold tracking-tight text-white leading-tight';

export const CARE_HERO_SUBTITLE_CLASS =
    'mt-0.5 md:mt-1 text-[11px] md:text-sm font-medium text-blue-100/80';

export const CARE_TOOLBAR_CARD_CLASS =
    'rounded-xl md:rounded-3xl border border-slate-200/85 bg-white px-2.5 py-2 md:px-4 md:py-2.5 shadow-2xs shrink-0';

export const CARE_LIST_CARD_CLASS =
    'flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl md:rounded-3xl border border-slate-200/80 bg-white shadow-xs';

/* ------------------------------------------------------------------ */
/* Auto-fit page size: show exactly as many rows as the list viewport  */
/* can hold on desktop so lists never leave empty space at the bottom. */
/* ------------------------------------------------------------------ */

const CARE_FIT_MOBILE_BREAKPOINT = 768;
const CARE_FIT_FALLBACK_ROW_HEIGHT = 59;
const CARE_FIT_FALLBACK_HEADER_HEIGHT = 37;
const CARE_FIT_MIN_ROWS = 3;
const CARE_FIT_MAX_ROWS = 100;

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Observes a scrollable list body and reports how many data rows fit inside it.
 * Reports `null` on mobile (< md) so callers fall back to their default page size
 * and the mobile card layout stays unchanged.
 */
export const useCareFitRowsObserver = (
    scrollRef: React.RefObject<HTMLElement | null>,
    onFit?: (rows: number | null) => void,
    expectHeader = true,
    minRows = CARE_FIT_MIN_ROWS
) => {
    const onFitRef = useRef(onFit);
    const rowHeightRef = useRef(0);
    const lastReportedRef = useRef<number | null | undefined>(undefined);
    const computeRef = useRef<() => void>(() => {});

    useIsomorphicLayoutEffect(() => {
        onFitRef.current = onFit;
    });

    useIsomorphicLayoutEffect(() => {
        computeRef.current = () => {
            const report = onFitRef.current;
            const el = scrollRef.current;
            if (!report || !el || typeof window === 'undefined') return;

            let next: number | null;
            if (window.innerWidth < CARE_FIT_MOBILE_BREAKPOINT) {
                next = null;
            } else {
                const available = el.clientHeight;
                // Hidden or not laid out yet (e.g. JSDOM) — keep the current size.
                if (available <= 0) return;

                const rows = el.querySelectorAll<HTMLElement>('tbody > tr[data-care-row]');
                const sampleRows = rows.length > 1 ? Array.from(rows).slice(1, 6) : Array.from(rows);
                const sampleHeights = sampleRows
                    .map((row) => row.getBoundingClientRect().height + (rows.length === 1 ? 1 : 0))
                    .filter((h) => h > 0)
                    .sort((a, b) => a - b);
                const measured = sampleHeights.length > 0
                    ? sampleHeights[Math.floor(sampleHeights.length / 2)]
                    : 0;
                if (measured > 0 && Math.abs(measured - rowHeightRef.current) > 3) {
                    rowHeightRef.current = measured;
                }
                const rowHeight = rowHeightRef.current || CARE_FIT_FALLBACK_ROW_HEIGHT;
                const thead = el.querySelector<HTMLElement>('thead');
                const headerHeight = thead
                    ? thead.getBoundingClientRect().height
                    : expectHeader ? CARE_FIT_FALLBACK_HEADER_HEIGHT : 0;
                next = Math.min(
                    CARE_FIT_MAX_ROWS,
                    Math.max(minRows, Math.floor((available - headerHeight + 1) / rowHeight))
                );
            }

            if (next !== lastReportedRef.current) {
                lastReportedRef.current = next;
                report(next);
            }
        };
    });

    // Re-measure after every render (rows may have just loaded or changed height).
    useIsomorphicLayoutEffect(() => {
        computeRef.current();
    });

    useEffect(() => {
        const el = scrollRef.current;
        if (!el || typeof window === 'undefined') return;
        const handle = () => computeRef.current();
        let observer: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined') {
            observer = new ResizeObserver(handle);
            observer.observe(el);
        }
        window.addEventListener('resize', handle);
        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', handle);
        };
    }, [scrollRef]);
};

/**
 * Page-size state that follows the list viewport. When the size changes, the
 * current page is re-anchored so the first visible record stays on screen.
 */
export const useCareFitPageSize = (
    defaultSize: number,
    page?: number,
    setPage?: (nextPage: number) => void
) => {
    const [fitted, setFitted] = useState<number | null>(null);
    const pageSize = fitted ?? defaultSize;
    const stateRef = useRef({ pageSize, page, setPage });

    useIsomorphicLayoutEffect(() => {
        stateRef.current = { pageSize, page, setPage };
    });

    const onFitPageSize = useCallback((rows: number | null) => {
        const { pageSize: prevSize, page: currentPage, setPage: updatePage } = stateRef.current;
        const nextSize = rows ?? defaultSize;
        if (nextSize === prevSize) {
            setFitted(rows);
            return;
        }
        if (updatePage && currentPage && currentPage > 1) {
            const firstIndex = (currentPage - 1) * prevSize;
            updatePage(Math.floor(firstIndex / nextSize) + 1);
        }
        setFitted(rows);
    }, [defaultSize]);

    return { pageSize, onFitPageSize };
};

export const getCareInitials = (value?: string | null, fallback = '—'): string => {
    const cleaned = String(value || '')
        .trim()
        .replace(/\s+/g, ' ');
    if (!cleaned || cleaned === '—' || cleaned === '-') return fallback;
    const parts = cleaned.split(' ').filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
};

export const formatShortProgram = (course?: string | null, fallback = '—'): string => {
    const raw = String(course || '').trim();
    if (!raw || raw === '-' || raw === '—' || raw.toLowerCase() === 'n/a') return fallback;
    const abbr = abbreviateCourseName(raw);
    return !abbr || abbr === '-' ? fallback : abbr;
};

export const formatShortDepartment = (dept?: string | null, fallback = '—'): string => {
    const raw = String(dept || '').trim();
    if (!raw || raw === '-' || raw === '—' || raw.toLowerCase() === 'n/a' || raw.toLowerCase() === 'unassigned') {
        return fallback;
    }

    const parenMatch = raw.match(/\(([^)]+)\)\s*$/);
    if (parenMatch && parenMatch[1]?.trim() && parenMatch[1].trim().length <= 12) {
        return parenMatch[1].trim().toUpperCase();
    }

    const norm = raw.toLowerCase().replace(/\s+/g, ' ');
    if (norm.includes('arts and sciences')) return 'CAS';
    if (norm.includes('business administration') || norm.includes('business')) return 'CBA';
    if (norm.includes('teacher education')) return 'CTED';
    if (norm.includes('education')) return 'CED';
    if (norm.includes('engineering and architecture')) return 'CEA';
    if (norm.includes('engineering')) return 'COE';
    if (norm.includes('nursing, pharmacy') || norm.includes('allied health')) return 'CNPAHS';
    if (norm.includes('nursing')) return 'CON';
    if (norm.includes('criminal justice')) return 'CCJE';
    if (norm.includes('criminology')) return 'CCJ';
    if (norm.includes('agriculture, forestry') || norm.includes('fishery')) return 'CAFF';
    if (norm.includes('agriculture')) return 'CAF';
    if (norm.includes('industrial technology')) return 'CIT';

    if (raw.length <= 10) return raw;

    const initials = raw
        .split(/[\s,/]+/)
        .filter((word) => word && !['of', 'and', 'in', 'the', '&', 'for'].includes(word.toLowerCase()))
        .map((word) => word[0]?.toUpperCase() || '')
        .join('');

    return initials || raw.slice(0, 8).toUpperCase();
};

export const splitCourseAndYear = (
    courseYear?: string | null
): { course: string; rawCourse: string; year: string } => {
    const raw = String(courseYear || '').trim();
    if (!raw || raw === '-' || raw === '—') {
        return { course: '—', rawCourse: '', year: '—' };
    }

    const yearMatch = raw.match(/(?:[·•|]|-\s*)?(\d(?:st|nd|rd|th)\s+Year(?:\s*[-·]\s*Sec\s*\S+)?)\s*$/i);
    if (yearMatch && yearMatch.index !== undefined) {
        const rawCourse = raw.slice(0, yearMatch.index).replace(/[\s·•|-]+$/, '').trim();
        const year = yearMatch[1].trim();
        return {
            course: formatShortProgram(rawCourse),
            rawCourse,
            year: year || '—'
        };
    }

    return {
        course: formatShortProgram(raw),
        rawCourse: raw,
        year: '—'
    };
};

export const buildCarePaginationItems = (
    currentPage: number,
    totalPages: number
): Array<number | string> => {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, idx) => idx + 1);
    }

    const items: Array<number | string> = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    if (start > 2) {
        items.push('left-ellipsis');
    }

    for (let page = start; page <= end; page += 1) {
        items.push(page);
    }

    if (end < totalPages - 1) {
        items.push('right-ellipsis');
    }

    items.push(totalPages);
    return items;
};

export interface CareUnifiedPaginationProps {
    page: number;
    pageSize: number;
    total: number;
    itemLabel?: string;
    singularLabel?: string;
    isLoading?: boolean;
    disabled?: boolean;
    onPageChange: (nextPage: number) => void;
}

export const CareUnifiedPagination = ({
    page,
    pageSize,
    total,
    itemLabel = 'records',
    singularLabel,
    isLoading = false,
    disabled = false,
    onPageChange
}: CareUnifiedPaginationProps) => {
    const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
    const end = Math.min(total, safePage * pageSize);
    const resolvedSingular = singularLabel || (itemLabel.endsWith('s') ? itemLabel.slice(0, -1) : itemLabel);
    const label = total === 1 ? resolvedSingular : itemLabel;
    const paginationItems = buildCarePaginationItems(safePage, totalPages);
    const isBusy = isLoading || disabled;

    return (
        <div className="sticky bottom-0 z-10 mt-auto flex items-center justify-between gap-2 md:gap-3 border-t border-slate-200/80 bg-white/95 backdrop-blur-md px-3 py-2 max-md:pr-14 md:px-6 md:py-3 text-[11px] md:text-xs shrink-0 shadow-[0_-4px_12px_rgba(15,23,42,0.02)]">
            <span className="font-medium text-slate-500 truncate">
                {isLoading
                    ? `Loading ${itemLabel}...`
                    : total === 0
                        ? `Showing 0 of 0 ${itemLabel}`
                        : `Showing ${start}-${end} of ${total.toLocaleString()} ${label}`}
            </span>

            <div className="flex items-center justify-end gap-1 shrink-0">
                <button
                    type="button"
                    onClick={() => onPageChange(1)}
                    disabled={isBusy || safePage <= 1}
                    className="hidden md:inline-flex h-7 min-w-7 items-center justify-center rounded-lg border border-slate-200 bg-white px-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#0c2348] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    aria-label="First page"
                >
                    <ChevronsLeft size={13} />
                </button>

                <button
                    type="button"
                    onClick={() => onPageChange(Math.max(1, safePage - 1))}
                    disabled={isBusy || safePage <= 1}
                    className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg border border-slate-200 bg-white px-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#0c2348] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    aria-label="Previous page"
                >
                    <ChevronLeft size={13} />
                </button>

                <span className="md:hidden px-1.5 text-[11px] font-bold text-slate-700 tabular-nums">
                    {safePage} / {totalPages}
                </span>

                <div className="hidden md:contents">
                    {paginationItems.map((item, idx) =>
                        typeof item === 'number' ? (
                            <button
                                key={`care-page-${item}`}
                                type="button"
                                onClick={() => onPageChange(item)}
                                disabled={isBusy}
                                aria-current={item === safePage ? 'page' : undefined}
                                className={`inline-flex h-7 min-w-7 items-center justify-center rounded-lg border px-2 text-xs font-bold transition tabular-nums cursor-pointer ${
                                    item === safePage
                                        ? 'border-[#0c2348] bg-[#0c2348] text-white shadow-2xs'
                                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0c2348]'
                                }`}
                            >
                                {item}
                            </button>
                        ) : (
                            <span
                                key={`care-ellipsis-${idx}`}
                                className="inline-flex h-7 min-w-6 items-center justify-center text-xs text-slate-400"
                            >
                                ...
                            </span>
                        )
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
                    disabled={isBusy || safePage >= totalPages}
                    className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg border border-slate-200 bg-white px-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#0c2348] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    aria-label="Next page"
                >
                    <ChevronRight size={13} />
                </button>

                <button
                    type="button"
                    onClick={() => onPageChange(totalPages)}
                    disabled={isBusy || safePage >= totalPages}
                    className="hidden md:inline-flex h-7 min-w-7 items-center justify-center rounded-lg border border-slate-200 bg-white px-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#0c2348] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    aria-label="Last page"
                >
                    <ChevronsRight size={13} />
                </button>
            </div>
        </div>
    );
};

export interface CareUnifiedColumn {
    key?: string;
    label: React.ReactNode;
    align?: 'left' | 'center' | 'right';
    className?: string;
    onSort?: () => void;
    sortActive?: boolean;
}

export interface CareUnifiedCell {
    content: React.ReactNode;
    mobileLabel?: string;
    title?: string;
    align?: 'left' | 'center' | 'right';
    mono?: boolean;
    isStatus?: boolean;
    className?: string;
}

export interface CareUnifiedListRowProps {
    leading?: React.ReactNode;
    cells?: CareUnifiedCell[];
    title?: React.ReactNode;
    code?: React.ReactNode;
    badges?: React.ReactNode;
    middle?: React.ReactNode;
    date?: React.ReactNode;
    status?: React.ReactNode;
    trailing?: React.ReactNode;
    onClick?: () => void;
    onContextMenu?: (e: React.MouseEvent<HTMLTableRowElement>) => void;
    onTouchStart?: (e: React.TouchEvent<HTMLTableRowElement>) => void;
    onTouchEnd?: (e: React.TouchEvent<HTMLTableRowElement>) => void;
    onTouchMove?: (e: React.TouchEvent<HTMLTableRowElement>) => void;
    ariaLabel?: string;
    className?: string;
}

export const CareUnifiedListRow = ({
    leading,
    cells,
    title,
    code,
    badges,
    middle,
    date,
    status,
    trailing,
    onClick,
    onContextMenu,
    onTouchStart,
    onTouchEnd,
    onTouchMove,
    ariaLabel,
    className = ''
}: CareUnifiedListRowProps) => {
    const isInteractive = Boolean(onClick);

    const resolvedCells: CareUnifiedCell[] =
        cells && cells.length > 0
            ? cells
            : [
                  { content: title },
                  ...(code ? [{ content: code, mono: true, mobileLabel: 'ID' }] : []),
                  ...(middle !== undefined ? [{ content: middle }] : []),
                  ...(date !== undefined ? [{ content: date }] : []),
                  ...(status !== undefined ? [{ content: status, isStatus: true, align: 'right' as const }] : [])
              ];

    const primaryCell = resolvedCells[0];
    const restCells = resolvedCells.slice(1);
    const hasStatusPin = restCells.some((cell) => cell.isStatus);

    return (
        <tr
            data-care-row=""
            onClick={onClick}
            onKeyDown={(e) => {
                if (!onClick) return;
                if (e.target !== e.currentTarget) return;
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onClick();
                }
            }}
            onContextMenu={onContextMenu}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
            onTouchMove={onTouchMove}
            tabIndex={isInteractive ? 0 : undefined}
            aria-label={ariaLabel}
            className={`group block md:table-row w-full text-left transition-colors max-md:relative max-md:rounded-xl max-md:border max-md:border-slate-200/85 max-md:bg-white max-md:p-3 max-md:shadow-2xs md:odd:bg-white md:even:bg-slate-50/35 ${
                isInteractive
                    ? 'cursor-pointer hover:bg-blue-50/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500'
                    : ''
            } ${className}`}
        >
            {/* Primary Identifier Column */}
            <td
                title={primaryCell?.title}
                className={`block md:table-cell md:align-middle p-0 md:px-4 md:py-3 ${primaryCell?.className || ''}`}
            >
                <div className={`flex items-center gap-2.5 md:gap-3 min-w-0 ${hasStatusPin ? 'max-md:pr-24' : ''}`}>
                    {leading !== undefined && leading !== null && (
                        <div className="flex h-8 w-8 md:h-8.5 md:w-8.5 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50/90 text-[#0c2348] text-[11px] font-extrabold transition-colors group-hover:bg-[#0c2348] group-hover:border-[#0c2348] group-hover:text-white">
                            {leading}
                        </div>
                    )}
                    <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs md:text-[13px] font-bold text-slate-900 truncate group-hover:text-[#0c2348] transition-colors">
                            {primaryCell?.content ?? '—'}
                        </span>
                        {badges && <div className="flex flex-wrap items-center gap-1 shrink-0">{badges}</div>}
                    </div>
                </div>
            </td>

            {/* Vertically Aligned Data & Status Columns */}
            {restCells.map((cell, idx) => {
                const alignClass =
                    cell.align === 'right'
                        ? 'md:text-right'
                        : cell.align === 'center'
                            ? 'md:text-center'
                            : 'md:text-left';

                if (cell.isStatus) {
                    return (
                        <td
                            key={`cell-${idx}`}
                            title={cell.title}
                            className={`block md:table-cell md:align-middle max-md:absolute max-md:right-3 max-md:top-3 p-0 md:px-4 md:py-3 whitespace-nowrap ${alignClass} ${cell.className || ''}`}
                        >
                            {cell.content ?? '—'}
                        </td>
                    );
                }

                return (
                    <td
                        key={`cell-${idx}`}
                        title={cell.title}
                        data-label={cell.mobileLabel ? `${cell.mobileLabel}:` : undefined}
                        className={`max-md:inline-flex max-md:items-center max-md:gap-1 max-md:mr-2.5 max-md:mt-1.5 md:table-cell md:align-middle p-0 md:px-4 md:py-3 text-[11px] md:text-xs ${
                            cell.mono ? 'font-mono font-semibold text-slate-500 tabular-nums' : 'font-medium text-slate-600'
                        } ${
                            cell.mobileLabel
                                ? 'max-md:before:content-[attr(data-label)] max-md:before:text-[9.5px] max-md:before:font-bold max-md:before:uppercase max-md:before:tracking-wider max-md:before:text-slate-400'
                                : ''
                        } ${alignClass} ${cell.className || ''}`}
                    >
                        {cell.content ?? <span className="text-slate-300">—</span>}
                    </td>
                );
            })}

            {/* Trailing Chevron Column */}
            <td className="max-md:hidden md:table-cell md:align-middle md:w-8 md:px-2.5 md:py-3 text-right">
                {trailing ??
                    (isInteractive ? (
                        <ChevronRight
                            size={15}
                            aria-hidden="true"
                            className="inline-block text-slate-300 group-hover:text-[#0c2348] group-hover:translate-x-0.5 transition-all"
                        />
                    ) : null)}
            </td>
        </tr>
    );
};

export interface CareUnifiedListProps {
    ariaLabel?: string;
    columns?: CareUnifiedColumn[];
    isLoading?: boolean;
    loadingText?: string;
    isEmpty?: boolean;
    emptyIcon?: React.ReactNode;
    emptyTitle?: string;
    emptyHint?: React.ReactNode;
    emptyAction?: React.ReactNode;
    mobileHeader?: React.ReactNode;
    topToolbar?: React.ReactNode;
    pagination?: CareUnifiedPaginationProps;
    containerRef?: React.Ref<HTMLDivElement>;
    /** Called with the number of rows that fit the list viewport (null on mobile). */
    onFitPageSize?: (rows: number | null) => void;
    className?: string;
    children: React.ReactNode;
}

export const CareUnifiedList = ({
    ariaLabel,
    columns,
    isLoading = false,
    loadingText = 'Loading records...',
    isEmpty = false,
    emptyIcon,
    emptyTitle = 'No records found',
    emptyHint,
    emptyAction,
    mobileHeader,
    topToolbar,
    pagination,
    containerRef,
    onFitPageSize,
    className = '',
    children
}: CareUnifiedListProps) => {
    const scrollRef = useRef<HTMLDivElement>(null);
    useCareFitRowsObserver(scrollRef, onFitPageSize, Boolean(columns && columns.length > 0));

    return (
    <div ref={containerRef} className={`${CARE_LIST_CARD_CLASS} ${className}`}>
        {topToolbar}
        {mobileHeader}

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto custom-scrollbar">
            {isLoading ? (
                <div className="flex min-h-[220px] h-full items-center justify-center p-6 md:p-10 text-xs md:text-sm font-medium text-slate-500">
                    {loadingText}
                </div>
            ) : isEmpty ? (
                <div className="flex min-h-[220px] h-full flex-col items-center justify-center p-6 md:p-12 text-center">
                    {emptyIcon && (
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50 text-slate-400">
                            {emptyIcon}
                        </div>
                    )}
                    <p className="text-sm md:text-base font-bold text-slate-800">{emptyTitle}</p>
                    {emptyHint && (
                        <p className="mt-1 max-w-sm text-xs text-slate-400 leading-relaxed">{emptyHint}</p>
                    )}
                    {emptyAction && <div className="mt-3">{emptyAction}</div>}
                </div>
            ) : (
                <table role="table" aria-label={ariaLabel} className="w-full border-collapse text-left max-md:block md:table">
                    {columns && columns.length > 0 && (
                        <thead className="max-md:hidden md:table-header-group sticky top-0 z-10 border-b border-slate-200/85 bg-slate-50/95 backdrop-blur-sm">
                            <tr className="md:table-row">
                                {columns.map((col, idx) => {
                                    const alignClass =
                                        col.align === 'right'
                                            ? 'text-right'
                                            : col.align === 'center'
                                                ? 'text-center'
                                                : 'text-left';
                                    return (
                                        <th
                                            key={col.key || `col-${idx}`}
                                            scope="col"
                                            className={`px-4 py-2.5 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500 whitespace-nowrap align-middle ${alignClass} ${col.className || ''}`}
                                        >
                                            {col.onSort ? (
                                                <button
                                                    type="button"
                                                    onClick={col.onSort}
                                                    className={`inline-flex items-center gap-1 uppercase tracking-wider cursor-pointer transition-colors hover:text-[#0c2348] ${
                                                        col.sortActive ? 'text-[#0c2348] font-black' : 'text-slate-500 font-extrabold'
                                                    }`}
                                                >
                                                    <span>{col.label}</span>
                                                    <ArrowUpDown
                                                        size={11}
                                                        className={col.sortActive ? 'text-[#0c2348]' : 'text-slate-400'}
                                                    />
                                                </button>
                                            ) : (
                                                col.label
                                            )}
                                        </th>
                                    );
                                })}
                                <th scope="col" className="w-8 px-2.5 py-2.5" aria-hidden="true" />
                            </tr>
                        </thead>
                    )}
                    <tbody className="block max-md:p-2 max-md:space-y-2 md:table-row-group md:divide-y md:divide-slate-100">
                        {children}
                    </tbody>
                </table>
            )}
        </div>

        {pagination && <CareUnifiedPagination {...pagination} />}
    </div>
    );
};

export const CareDetailField = ({
    label,
    value,
    mono = false,
    className = ''
}: {
    label: string;
    value: React.ReactNode;
    mono?: boolean;
    className?: string;
}) => (
    <div className={`rounded-2xl border border-slate-200/80 bg-slate-50/55 px-4 py-3 ${className}`}>
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <div className={`mt-1 text-xs md:text-[13px] font-bold text-slate-900 break-words ${mono ? 'font-mono' : ''}`}>
            {value || '—'}
        </div>
    </div>
);

export const CareDetailSection = ({
    title,
    children,
    action
}: {
    title: string;
    children: React.ReactNode;
    action?: React.ReactNode;
}) => (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 md:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">{title}</h4>
            {action}
        </div>
        <div className="text-xs md:text-sm text-slate-700 leading-relaxed">{children}</div>
    </section>
);
