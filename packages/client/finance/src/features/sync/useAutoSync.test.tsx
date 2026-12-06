import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useBudgetStore } from '@/features/budget/store/budgetStore';
import { useStocksStore } from '@/features/portfolio/stores';
import { useAuthStore } from '@/shared/authStore';
import { useEncryptionKeyStore } from '@/shared/encryptionKeyStore';
import { useFinanceSyncStore } from './syncStore';
import { useSyncTriggerStore } from './syncTriggerStore';
import { POLL_INTERVAL_MS, useAutoSync } from './useAutoSync';

describe('useAutoSync', () => {
    const push = vi.fn();
    const sync = vi.fn();
    const checkForUpdates = vi.fn();

    beforeEach(() => {
        vi.useFakeTimers();
        push.mockReset();
        sync.mockReset();
        checkForUpdates.mockReset();
        useAuthStore.setState({ isAuthenticated: true });
        useEncryptionKeyStore.setState({ encryptionKey: 'ab'.repeat(32) });
        useSyncTriggerStore.setState({ dataVersion: 0, dirty: false });
        useFinanceSyncStore.setState({ push, sync, checkForUpdates } as never);
        useStocksStore.setState({ stocks: [] });
        useBudgetStore.setState({ items: [] });
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    it('起動時にサーバーと同期し、初回レンダリングだけでは送信しない', () => {
        renderHook(() => useAutoSync());
        act(() => {
            vi.advanceTimersByTime(2000);
        });

        expect(sync).toHaveBeenCalledTimes(1);
        expect(push).not.toHaveBeenCalled();
    });

    it('家計簿でもポートフォリオでも、変更があれば debounce 後に1回だけ送信する', () => {
        renderHook(() => useAutoSync());

        act(() => {
            useBudgetStore.getState().addItem('食費');
            useStocksStore.getState().addStock({
                source: 'manual',
                name: 'A',
                ticker: 'A',
                value: 1,
            });
        });
        act(() => {
            vi.advanceTimersByTime(1999);
        });
        expect(push).not.toHaveBeenCalled();

        act(() => {
            vi.advanceTimersByTime(1);
        });
        expect(push).toHaveBeenCalledTimes(1);
    });

    it('ログインしていなければ何もしない', () => {
        useAuthStore.setState({ isAuthenticated: false });
        renderHook(() => useAutoSync());

        act(() => {
            useBudgetStore.getState().addItem('食費');
            vi.advanceTimersByTime(2000);
        });

        expect(sync).not.toHaveBeenCalled();
        expect(push).not.toHaveBeenCalled();
    });

    it('画面に戻ってきたら同期する', () => {
        renderHook(() => useAutoSync());
        sync.mockClear();

        act(() => {
            document.dispatchEvent(new Event('visibilitychange'));
        });

        expect(sync).toHaveBeenCalledTimes(1);
    });

    it('表示中は定期的にサーバーの更新を確かめる', () => {
        renderHook(() => useAutoSync());

        act(() => {
            vi.advanceTimersByTime(POLL_INTERVAL_MS - 1);
        });
        expect(checkForUpdates).not.toHaveBeenCalled();

        act(() => {
            vi.advanceTimersByTime(1);
        });
        expect(checkForUpdates).toHaveBeenCalledTimes(1);

        act(() => {
            vi.advanceTimersByTime(POLL_INTERVAL_MS);
        });
        expect(checkForUpdates).toHaveBeenCalledTimes(2);
    });

    it('画面が隠れている間は更新を確かめない', () => {
        const spy = vi
            .spyOn(document, 'visibilityState', 'get')
            .mockReturnValue('hidden');
        renderHook(() => useAutoSync());

        act(() => {
            vi.advanceTimersByTime(POLL_INTERVAL_MS * 2);
        });

        expect(checkForUpdates).not.toHaveBeenCalled();
        spy.mockRestore();
    });

    it('ログインしていなければ更新を確かめない', () => {
        useAuthStore.setState({ isAuthenticated: false });
        renderHook(() => useAutoSync());

        act(() => {
            vi.advanceTimersByTime(POLL_INTERVAL_MS * 2);
        });

        expect(checkForUpdates).not.toHaveBeenCalled();
    });
});
