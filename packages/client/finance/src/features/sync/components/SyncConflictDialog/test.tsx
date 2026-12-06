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

    it('should focus the dialog instead of a choice and restore focus on close', () => {
        const outside = document.createElement('button');
        document.body.appendChild(outside);
        outside.focus();
        enterConflict();
        render(<SyncConflictDialog />);

        expect(document.activeElement).toBe(screen.getByRole('alertdialog'));

        fireEvent.keyDown(document, { key: 'Escape' });
        expect(screen.queryByRole('alertdialog')).toBeNull();
        expect(document.activeElement).toBe(outside);
        outside.remove();
    });

    it('should keep Tab focus inside the dialog', () => {
        enterConflict();
        render(<SyncConflictDialog />);
        const later = screen.getByRole('button', { name: /あとで選ぶ/ });
        later.focus();

        fireEvent.keyDown(document, { key: 'Tab' });

        expect(document.activeElement).toBe(
            screen.getByRole('button', { name: /このデバイスのデータを残す/ })
        );
    });

    it('should compute the legacy candidate from the current local data', () => {
        useBudgetStore.setState({
            items: [
                { id: 'b1', name: '食費' },
                { id: 'b3', name: '交通費' },
            ],
        });
        useFinanceSyncStore.setState({
            hasConflict: true,
            serverSnapshot: {
                snapshot: serverSnapshot(),
                revision: null,
                legacy: {
                    budget: null,
                    portfolio: {
                        version: '1.0',
                        stocks: [
                            {
                                id: 's1',
                                source: 'manual',
                                name: 'A',
                                ticker: 'A',
                                value: 1,
                                createdAt: '',
                                updatedAt: '',
                            },
                        ],
                    },
                },
            },
        });
        render(<SyncConflictDialog />);

        // 予算はローカルにあるので埋めない（2件のまま）。銘柄はローカルが空なので旧データで埋める
        expect(
            screen.getByRole('row', { name: /予算項目 2件 2件/ })
        ).toBeTruthy();
        expect(screen.getByRole('row', { name: /銘柄 0件 1件/ })).toBeTruthy();
    });
});
