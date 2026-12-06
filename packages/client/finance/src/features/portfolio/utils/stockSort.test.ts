import { beforeEach, describe, expect, it } from 'vitest';
import type { Stock } from '@/features/portfolio/types';
import {
    DEFAULT_STOCK_SORT,
    loadStockSort,
    STOCK_SORT_STORAGE_KEY,
    saveStockSort,
    sortStocks,
} from './stockSort';

const stock = (id: string, ticker: string, value: number): Stock => ({
    id,
    source: 'manual',
    name: `name-${ticker}`,
    ticker,
    value,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
});

const stocks = [
    stock('1', 'B', 300),
    stock('2', 'C', 100),
    stock('3', 'A', 200),
];
const ids = (list: Stock[]) => list.map((s) => s.id);

describe('sortStocks', () => {
    it('should keep the stored order when sortBy is manual', () => {
        expect(
            ids(sortStocks(stocks, { sortBy: 'manual', sortOrder: 'asc' }))
        ).toEqual(['1', '2', '3']);
        expect(
            ids(sortStocks(stocks, { sortBy: 'manual', sortOrder: 'desc' }))
        ).toEqual(['1', '2', '3']);
    });

    it('should sort by value in descending order', () => {
        expect(
            ids(sortStocks(stocks, { sortBy: 'value', sortOrder: 'desc' }))
        ).toEqual(['1', '3', '2']);
    });

    it('should sort by ticker in ascending order', () => {
        expect(
            ids(sortStocks(stocks, { sortBy: 'ticker', sortOrder: 'asc' }))
        ).toEqual(['3', '1', '2']);
    });

    it('should not mutate the input', () => {
        sortStocks(stocks, { sortBy: 'value', sortOrder: 'asc' });
        expect(ids(stocks)).toEqual(['1', '2', '3']);
    });
});

describe('loadStockSort / saveStockSort', () => {
    beforeEach(() => localStorage.clear());

    it('should return the default when nothing is saved', () => {
        expect(loadStockSort()).toEqual(DEFAULT_STOCK_SORT);
    });

    it('should restore the saved sort', () => {
        saveStockSort({ sortBy: 'manual', sortOrder: 'asc' });
        expect(loadStockSort()).toEqual({ sortBy: 'manual', sortOrder: 'asc' });
    });

    it('should fall back to the default for broken values', () => {
        localStorage.setItem(
            STOCK_SORT_STORAGE_KEY,
            '{"sortBy":"x","sortOrder":1}'
        );
        expect(loadStockSort()).toEqual(DEFAULT_STOCK_SORT);
        localStorage.setItem(STOCK_SORT_STORAGE_KEY, 'not json');
        expect(loadStockSort()).toEqual(DEFAULT_STOCK_SORT);
    });
});
