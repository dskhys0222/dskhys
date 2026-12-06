import type { Stock } from '@/features/portfolio/types';

/** manual: 手動で並び替えた順（保存・同期されている銘柄の順） */
export type StockSortBy = 'manual' | 'ticker' | 'name' | 'value';
export type SortOrder = 'asc' | 'desc';

export interface StockSort {
    sortBy: StockSortBy;
    sortOrder: SortOrder;
}

/** 銘柄一覧の並べ方を保存するキー。並べ方は端末ごとの表示設定なので同期しない */
export const STOCK_SORT_STORAGE_KEY = 'portfolio-stock-sort';

export const DEFAULT_STOCK_SORT: StockSort = {
    sortBy: 'value',
    sortOrder: 'desc',
};

const SORT_BY_VALUES: readonly StockSortBy[] = [
    'manual',
    'ticker',
    'name',
    'value',
];

export function loadStockSort(storage?: Storage): StockSort {
    try {
        const raw = (storage ?? localStorage).getItem(STOCK_SORT_STORAGE_KEY);
        if (!raw) return DEFAULT_STOCK_SORT;
        const parsed = JSON.parse(raw) as Partial<StockSort>;
        return {
            sortBy: SORT_BY_VALUES.includes(parsed.sortBy as StockSortBy)
                ? (parsed.sortBy as StockSortBy)
                : DEFAULT_STOCK_SORT.sortBy,
            sortOrder:
                parsed.sortOrder === 'asc' || parsed.sortOrder === 'desc'
                    ? parsed.sortOrder
                    : DEFAULT_STOCK_SORT.sortOrder,
        };
    } catch {
        return DEFAULT_STOCK_SORT;
    }
}

export function saveStockSort(sort: StockSort, storage?: Storage): void {
    try {
        (storage ?? localStorage).setItem(
            STOCK_SORT_STORAGE_KEY,
            JSON.stringify(sort)
        );
    } catch {
        // 保存できなくても表示は続ける
    }
}

/** 銘柄を並べる。manual のときは保存されている順のまま返す */
export function sortStocks(stocks: readonly Stock[], sort: StockSort): Stock[] {
    const result = [...stocks];
    if (sort.sortBy === 'manual') return result;
    result.sort((a, b) => {
        let comparison = 0;
        switch (sort.sortBy) {
            case 'ticker':
                comparison = a.ticker.localeCompare(b.ticker);
                break;
            case 'name':
                comparison = a.name.localeCompare(b.name);
                break;
            case 'value':
                comparison = a.value - b.value;
                break;
        }
        return sort.sortOrder === 'asc' ? comparison : -comparison;
    });
    return result;
}
