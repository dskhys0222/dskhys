import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useBudgetStore } from '@/features/budget/store/budgetStore';
import { useStocksStore } from '@/features/portfolio/stores';
import type { FinanceSnapshot } from '../../snapshot';
import { useFinanceSyncStore } from '../../syncStore';
import { SyncConflictDialog } from '.';

const serverSnapshot = (): FinanceSnapshot => ({
    version: 2,
    budget: {
        items: [
            { id: 'b1', name: '食費' },
            { id: 'b2', name: '日用品' },
        ],
        amounts: {},
        histories: {},
        expenses: [],
        incomes: [],
        activeSubscriptions: [],
        subscriptionCandidates: [],
    },
    portfolio: { stocks: [], customAggregations: [] },
    exportedAt: '2026-12-01T00:00:00.000Z',
});

describe('SyncConflictDialog', () => {
    const resolveConflict = vi.fn();

    beforeEach(() => {
        resolveConflict.mockReset();
        localStorage.clear();
        useBudgetStore.setState({ items: [{ id: 'b1', name: '食費' }] });
        useStocksStore.setState({ stocks: [] });
        useFinanceSyncStore.setState({
            hasConflict: false,
            serverSnapshot: null,
            isSyncing: false,
            syncError: null,
            resolveConflict,
        } as never);
    });

    afterEach(() => {
        cleanup();
    });

    const enterConflict = () =>
        useFinanceSyncStore.setState({
            hasConflict: true,
            serverSnapshot: { snapshot: serverSnapshot(), revision: 5 },
        });

    it('should not render when there is no conflict', () => {
        render(<SyncConflictDialog />);
        expect(screen.queryByRole('alertdialog')).toBeNull();
    });

    it('should show both sides when a conflict is detected', () => {
        enterConflict();
        render(<SyncConflictDialog />);

        expect(
            screen.getByRole('alertdialog', { name: /同期が競合しています/ })
        ).toBeTruthy();
        const row = screen.getByRole('row', { name: /予算項目 1件 2件/ });
        expect(row).toBeTruthy();
    });

    it('should resolve with the chosen side', () => {
        enterConflict();
        render(<SyncConflictDialog />);

        fireEvent.click(
            screen.getByRole('button', { name: /このデバイスのデータを残す/ })
        );
        expect(resolveConflict).toHaveBeenCalledWith('local');

        fireEvent.click(
            screen.getByRole('button', { name: /サーバーのデータを残す/ })
        );
        expect(resolveConflict).toHaveBeenCalledWith('server');
    });

    it('should close when "later" is chosen and reopen on the next conflict', () => {
        enterConflict();
        const { rerender } = render(<SyncConflictDialog />);

        fireEvent.click(screen.getByRole('button', { name: /あとで選ぶ/ }));
        expect(screen.queryByRole('alertdialog')).toBeNull();

        useFinanceSyncStore.setState({ hasConflict: false });
        rerender(<SyncConflictDialog />);
        enterConflict();
        rerender(<SyncConflictDialog />);

        expect(screen.getByRole('alertdialog')).toBeTruthy();
    });
});
