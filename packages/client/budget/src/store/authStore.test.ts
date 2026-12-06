import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/utils/api';
import { guessApiUrl, useAuthStore } from './authStore';

describe('guessApiUrl', () => {
    it.each([
        ['budget.example.com', 'https://example.com'],
        ['portfolio.example.com', 'https://example.com'],
        ['localhost', ''],
        ['evil.example.com', ''],
    ])('%s → %s', (hostname, expected) => {
        expect(guessApiUrl({ hostname })).toBe(expected);
    });
});

describe('apiFetch', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('セッション Cookie を送る', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response('{}'));
        vi.stubGlobal('fetch', fetchMock);

        await apiFetch('https://example.com/api/budget/snapshot');

        expect(fetchMock).toHaveBeenCalledWith(
            'https://example.com/api/budget/snapshot',
            { credentials: 'include' }
        );
    });

    it('401 ならログアウト状態にする', async () => {
        useAuthStore.setState({
            email: 'a@example.com',
            isAuthenticated: true,
        });
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(new Response('{}', { status: 401 }))
        );

        await apiFetch('https://example.com/api/budget/snapshot');

        expect(useAuthStore.getState().isAuthenticated).toBe(false);
        expect(useAuthStore.getState().email).toBeNull();
    });
});
