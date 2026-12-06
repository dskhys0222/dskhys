import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/shared/authStore';
import { useEncryptionKeyStore } from '@/shared/encryptionKeyStore';
import {
    useCustomAggregationsStore,
    useMFDataStore,
    useSettingsStore,
    useStocksStore,
} from './index';
import { usePortfolioSyncStore } from './usePortfolioSyncStore';

const localStorageMock = (() => {
    let store: Record<string, string> = {};

    return {
        getItem: (key: string) => store[key] || null,
        setItem: (key: string, value: string) => {
            store[key] = value;
        },
        removeItem: (key: string) => {
            delete store[key];
        },
        clear: () => {
            store = {};
        },
    };
})();

Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
});

describe('usePortfolioSyncStore', () => {
    beforeEach(() => {
        localStorageMock.clear();
        vi.restoreAllMocks();

        usePortfolioSyncStore.setState({
            isSyncing: false,
            lastSyncedAt: null,
            syncError: null,
            hasConflict: false,
            serverSnapshot: null,
        });

        useMFDataStore.setState({
            mfData: null,
            isLoading: false,
            error: null,
            mappings: [],
        });
        useEncryptionKeyStore.setState({ encryptionKey: 'ab'.repeat(32) });
        useAuthStore.setState({
            apiUrl: 'https://example.com',
            isAuthenticated: true,
            email: 'me@example.com',
        });

        useStocksStore.setState({ stocks: [] });
        useCustomAggregationsStore.setState({ customAggregations: [] });
        useSettingsStore.setState({ settings: { version: '2.0.0' } });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('セッション Cookie を付けて送信する', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            new Response(JSON.stringify({ message: 'ok' }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            })
        );
        vi.stubGlobal('fetch', fetchMock);

        await usePortfolioSyncStore.getState().push();

        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, init] = fetchMock.mock.calls[0] ?? [];
        expect(url).toBe('https://example.com/api/portfolio/snapshot');
        expect(init?.credentials).toBe('include');
        expect(usePortfolioSyncStore.getState().syncError).toBeNull();
    });

    it('401 ならログアウト状態にしてエラーを表示する', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(
                new Response(JSON.stringify({ error: 'unauthorized' }), {
                    status: 401,
                    headers: { 'Content-Type': 'application/json' },
                })
            )
        );

        await usePortfolioSyncStore.getState().push();

        expect(useAuthStore.getState().isAuthenticated).toBe(false);
        expect(usePortfolioSyncStore.getState().syncError).toContain(
            '再度ログイン'
        );
    });

    it('未ログインなら送信しない', async () => {
        const fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);
        useAuthStore.setState({ isAuthenticated: false });

        await usePortfolioSyncStore.getState().push();

        expect(fetchMock).not.toHaveBeenCalled();
        expect(usePortfolioSyncStore.getState().syncError).toBe(
            '認証されていません'
        );
    });
});
