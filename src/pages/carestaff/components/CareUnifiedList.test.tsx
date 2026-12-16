import { act, render, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CareUnifiedList, CareUnifiedListRow, useCareFitPageSize } from './CareUnifiedList';

describe('useCareFitPageSize', () => {
    it('falls back to defaultSize when fitted rows is null and re-anchors page when size changes', () => {
        const setPage = vi.fn();
        const { result, rerender } = renderHook(
            ({ page }) => useCareFitPageSize(10, page, setPage),
            { initialProps: { page: 3 } }
        );

        expect(result.current.pageSize).toBe(10);

        // Page 3 at size 10 starts at index 20 -> at size 14, index 20 belongs on page 2.
        act(() => {
            result.current.onFitPageSize(14);
        });
        expect(result.current.pageSize).toBe(14);
        expect(setPage).toHaveBeenCalledWith(2);

        rerender({ page: 2 });
        setPage.mockClear();

        // Returning to mobile (null) restores defaultSize (10) and re-anchors index 14 -> page 2.
        act(() => {
            result.current.onFitPageSize(null);
        });
        expect(result.current.pageSize).toBe(10);
        expect(setPage).toHaveBeenCalledWith(2);
    });
});

describe('CareUnifiedList viewport auto-fit', () => {
    const originalInnerWidth = window.innerWidth;

    afterEach(() => {
        Object.defineProperty(window, 'innerWidth', {
            configurable: true,
            writable: true,
            value: originalInnerWidth
        });
        vi.restoreAllMocks();
    });

    it('reports the exact number of desktop rows fitting the scroll viewport and returns null on mobile', () => {
        Object.defineProperty(window, 'innerWidth', {
            configurable: true,
            writable: true,
            value: 1440
        });

        let mockScrollHeight = 820;
        const onFitPageSize = vi.fn();

        const { container } = render(
            <CareUnifiedList
                ariaLabel="Test adaptive list"
                columns={[
                    { key: 'student', label: 'Student' },
                    { key: 'id', label: 'Student ID' }
                ]}
                onFitPageSize={onFitPageSize}
            >
                <CareUnifiedListRow cells={[{ content: 'Student 1' }, { content: '2026-0001' }]} />
                <CareUnifiedListRow cells={[{ content: 'Student 2' }, { content: '2026-0002' }]} />
                <CareUnifiedListRow cells={[{ content: 'Student 3' }, { content: '2026-0003' }]} />
            </CareUnifiedList>
        );

        const scrollBody = container.querySelector<HTMLElement>('.overflow-auto');
        const thead = container.querySelector<HTMLElement>('thead');
        const rows = container.querySelectorAll<HTMLElement>('tbody > tr[data-care-row]');

        expect(scrollBody).not.toBeNull();
        expect(thead).not.toBeNull();
        expect(rows.length).toBe(3);

        Object.defineProperty(scrollBody!, 'clientHeight', {
            configurable: true,
            get: () => mockScrollHeight
        });
        vi.spyOn(thead!, 'getBoundingClientRect').mockReturnValue({ height: 37 } as DOMRect);
        rows.forEach((row, idx) => {
            vi.spyOn(row, 'getBoundingClientRect').mockReturnValue({
                height: idx === 0 ? 58 : 59
            } as DOMRect);
        });

        // 820px body - 37px header = 783px; (783 + 1) / 59 = 13.28 -> 13 rows
        act(() => {
            window.dispatchEvent(new Event('resize'));
        });
        expect(onFitPageSize).toHaveBeenLastCalledWith(13);

        // Shrink viewport to 460px -> (460 - 37 + 1) / 59 = 7.18 -> 7 rows
        mockScrollHeight = 460;
        act(() => {
            window.dispatchEvent(new Event('resize'));
        });
        expect(onFitPageSize).toHaveBeenLastCalledWith(7);

        // Switch to mobile (< 768px) -> reports null to preserve mobile defaults
        Object.defineProperty(window, 'innerWidth', {
            configurable: true,
            writable: true,
            value: 390
        });
        act(() => {
            window.dispatchEvent(new Event('resize'));
        });
        expect(onFitPageSize).toHaveBeenLastCalledWith(null);
    });
});
