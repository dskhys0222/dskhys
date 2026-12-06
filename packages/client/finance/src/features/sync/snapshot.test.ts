import { beforeEach, describe, expect, it } from 'vitest';
import { amountStorageKey, historyStorageKey } from '@/features/budget/storage';
import { useBudgetStore } from '@/features/budget/store/budgetStore';
import {
    applySnapshot,
    collectSnapshot,
    type FinanceSnapshot,
    type HistoryEntry,
} from './snapshot';

const entry: HistoryEntry = {
    id: 'h1',
    at: '2026-12-01T00:00:00.000Z',
    kind: 'increase',
    delta: 300,
    after: 300,
};

const items = [
    { id: 'a', name: '食費' },
    { id: 'b', name: 'budget:history:食費' },
    { id: 'c', name: 'budget-store' },
];

const snapshotWith = (budget: Partial<FinanceSnapshot['budget']>) =>
    ({
        version: 2,
        budget: {
            items: [],
            amounts: {},
            histories: {},
            expenses: [],
            incomes: [],
            activeSubscriptions: [],
            subscriptionCandidates: [],
            ...budget,
        },
        portfolio: {
            stocks: [],
            customAggregations: [],
            settings: { version: '2.0.0' },
            mfMappings: [],
        },
        exportedAt: '2026-12-01T00:00:00.000Z',
    }) satisfies FinanceSnapshot;

describe('snapshot budget keys', () => {
    beforeEach(() => {
        localStorage.clear();
        useBudgetStore.setState({ items: [] });
    });

    it('should keep every amount and history when item names look like other storage keys', () => {
        applySnapshot(
            snapshotWith({
                items,
                amounts: {
                    食費: 300,
                    'budget:history:食費': 50,
                    'budget-store': 7,
                },
                histories: { 食費: [entry] },
            })
        );

        expect(localStorage.getItem(historyStorageKey('食費'))).toBe(
            JSON.stringify([entry])
        );
        expect(
            localStorage.getItem(amountStorageKey('budget:history:食費'))
        ).toBe('50');

        const collected = collectSnapshot();
        expect(collected.budget.amounts).toEqual({
            食費: 300,
            'budget:history:食費': 50,
            'budget-store': 7,
        });
        expect(collected.budget.histories.食費).toEqual([entry]);
        expect(useBudgetStore.getState().items).toEqual(items);
    });

    it('should remove amount and history keys of items that are no longer present', () => {
        useBudgetStore.setState({ items: [{ id: 'a', name: '食費' }] });
        localStorage.setItem(amountStorageKey('食費'), '100');
        localStorage.setItem(historyStorageKey('食費'), '[]');

        applySnapshot(snapshotWith({}));

        expect(localStorage.getItem(amountStorageKey('食費'))).toBeNull();
        expect(localStorage.getItem(historyStorageKey('食費'))).toBeNull();
    });
});
