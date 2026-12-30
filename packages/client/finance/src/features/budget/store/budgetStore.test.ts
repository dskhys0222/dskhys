import { beforeEach, describe, expect, it } from 'vitest';
import { useSyncTriggerStore } from '@/features/sync/syncTriggerStore';
import { historyStorageKey } from '../storage';
import { useBudgetStore } from './budgetStore';

const history = JSON.stringify([
    {
        id: 'h1',
        at: '2026-12-01T00:00:00.000Z',
        kind: 'increase',
        delta: 100,
        after: 100,
    },
]);

describe('useBudgetStore.removeItem', () => {
    beforeEach(() => {
        localStorage.clear();
        useBudgetStore.setState({ items: [] });
    });

    it('should delete only the history of the removed item', () => {
        useBudgetStore.setState({
            items: [
                { id: '1', name: '食費' },
                { id: '2', name: '旅行' },
            ],
        });
        localStorage.setItem(historyStorageKey('食費'), history);
        localStorage.setItem(historyStorageKey('旅行'), history);
        const before = useSyncTriggerStore.getState().dataVersion;

        useBudgetStore.getState().removeItem('1');

        expect(useBudgetStore.getState().items).toEqual([
            { id: '2', name: '旅行' },
        ]);
        expect(localStorage.getItem(historyStorageKey('食費'))).toBeNull();
        expect(localStorage.getItem(historyStorageKey('旅行'))).toBe(history);
        expect(useSyncTriggerStore.getState().dataVersion).not.toBe(before);
    });

    it('should keep the history until the last item with the same name is removed', () => {
        useBudgetStore.setState({
            items: [
                { id: '1', name: '食費' },
                { id: '2', name: '食費' },
            ],
        });
        localStorage.setItem(historyStorageKey('食費'), history);

        useBudgetStore.getState().removeItem('1');
        expect(localStorage.getItem(historyStorageKey('食費'))).toBe(history);

        useBudgetStore.getState().removeItem('2');
        expect(localStorage.getItem(historyStorageKey('食費'))).toBeNull();
    });
});
