import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
    useCustomAggregationsStore,
    useMFDataStore,
    useSettingsStore,
    useStocksStore,
} from '@/features/portfolio/stores';
import type { StockMapping } from '@/features/portfolio/types';
import { useAuthStore } from '@/shared/authStore';
import { PortfolioSettings } from './PortfolioSettings';

const mapping: StockMapping = {
    id: 'm1',
    mfStockId: 'mf1',
    stockId: 's1',
    action: 'update',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
};

const importFile = async (container: HTMLElement, backup: unknown) => {
    const input =
        container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('file input not found');
    const file = new File([JSON.stringify(backup)], 'backup.json', {
        type: 'application/json',
    });
    fireEvent.change(input, { target: { files: [file] } });
};

describe('PortfolioSettings のバックアップ', () => {
    beforeEach(() => {
        localStorage.clear();
        useAuthStore.setState({ apiUrl: undefined, isAuthenticated: false });
        useStocksStore.setState({ stocks: [] });
        useCustomAggregationsStore.setState({ customAggregations: [] });
        useSettingsStore.setState({ settings: { version: '2.0.0' } });
        useMFDataStore.setState({ mappings: [] });
    });

    afterEach(() => {
        cleanup();
    });

    it('バックアップにマッピングがあれば復元する', async () => {
        const { container } = render(<PortfolioSettings />);

        await importFile(container, {
            stocks: [],
            settings: { version: '2.0.0' },
            customAggregations: [],
            mappings: [mapping],
        });

        await waitFor(() =>
            expect(useMFDataStore.getState().mappings).toEqual([mapping])
        );
        expect(
            JSON.parse(localStorage.getItem('portfolio-mf-mappings') ?? '[]')
        ).toEqual([mapping]);
    });

    it('マッピングに不正な要素があれば何も変えずに失敗にする', async () => {
        useMFDataStore.setState({ mappings: [mapping] });
        const { container, findByText } = render(<PortfolioSettings />);

        await importFile(container, {
            stocks: [{ id: 'x' }],
            settings: { version: '2.0.0' },
            customAggregations: [],
            mappings: [null],
        });

        await findByText(/インポートに失敗しました/);
        expect(useMFDataStore.getState().mappings).toEqual([mapping]);
        expect(useStocksStore.getState().stocks).toEqual([]);
    });

    it('マッピングを含まない旧形式のバックアップでは今のマッピングを残す', async () => {
        useMFDataStore.setState({ mappings: [mapping] });
        const { container, findByText } = render(<PortfolioSettings />);

        await importFile(container, {
            stocks: [],
            settings: { version: '2.0.0' },
            customAggregations: [],
        });

        await findByText(/インポートしました/);
        expect(useMFDataStore.getState().mappings).toEqual([mapping]);
    });
});
