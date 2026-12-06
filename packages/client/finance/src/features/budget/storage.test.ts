import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    AMOUNT_MIGRATION_DONE,
    AMOUNT_MIGRATION_FLAG_KEY,
    AMOUNT_MIGRATION_LOCK,
    amountStorageKey,
    historyStorageKey,
    migrateLegacyAmountKeys,
    migrateLegacyAmountKeysExclusively,
} from './storage';

describe('amountStorageKey / historyStorageKey', () => {
    it('should not collide when an item is named like another item history key', () => {
        expect(amountStorageKey('budget:history:食費')).not.toBe(
            historyStorageKey('食費')
        );
    });

    it('should not collide with other store keys', () => {
        expect(amountStorageKey('budget-store')).not.toBe('budget-store');
        expect(
            amountStorageKey('budget-store').startsWith('budget:amount:')
        ).toBe(true);
    });
});

describe('migrateLegacyAmountKeys', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('should move unprefixed amounts to budget:amount:<name> and remove the old keys', () => {
        localStorage.setItem('食費', '3000');
        localStorage.setItem('旅行', '-200');

        migrateLegacyAmountKeys(['食費', '旅行', '未使用']);

        expect(localStorage.getItem(amountStorageKey('食費'))).toBe('3000');
        expect(localStorage.getItem(amountStorageKey('旅行'))).toBe('-200');
        expect(localStorage.getItem(amountStorageKey('未使用'))).toBeNull();
        expect(localStorage.getItem('食費')).toBeNull();
        expect(localStorage.getItem('旅行')).toBeNull();
        expect(localStorage.getItem(AMOUNT_MIGRATION_FLAG_KEY)).toBe(
            AMOUNT_MIGRATION_DONE
        );
    });

    it('should run only once per device', () => {
        migrateLegacyAmountKeys([]);
        localStorage.setItem('食費', '3000');

        migrateLegacyAmountKeys(['食費']);

        expect(localStorage.getItem(amountStorageKey('食費'))).toBeNull();
        expect(localStorage.getItem('食費')).toBe('3000');
    });

    it('should keep history and store data when the old key holds JSON instead of an amount', () => {
        const history = JSON.stringify([
            {
                id: 'h1',
                at: '2026-12-01T00:00:00.000Z',
                kind: 'increase',
                delta: 100,
                after: 100,
            },
        ]);
        const store = JSON.stringify({ state: { items: [] }, version: 0 });
        localStorage.setItem(historyStorageKey('食費'), history);
        localStorage.setItem('budget-store', store);
        localStorage.setItem('空履歴', '[]');

        migrateLegacyAmountKeys([
            '食費',
            historyStorageKey('食費'),
            'budget-store',
            '空履歴',
        ]);

        expect(localStorage.getItem(historyStorageKey('食費'))).toBe(history);
        expect(localStorage.getItem('budget-store')).toBe(store);
        expect(localStorage.getItem('空履歴')).toBe('[]');
        expect(
            localStorage.getItem(amountStorageKey(historyStorageKey('食費')))
        ).toBeNull();
        expect(
            localStorage.getItem(amountStorageKey('budget-store'))
        ).toBeNull();
        expect(localStorage.getItem(amountStorageKey('空履歴'))).toBeNull();
    });

    it('should not delete store keys even when they hold an amount', () => {
        localStorage.setItem('finance-encryption-key', '12345');

        migrateLegacyAmountKeys(['finance-encryption-key']);

        expect(
            localStorage.getItem(amountStorageKey('finance-encryption-key'))
        ).toBe('12345');
        expect(localStorage.getItem('finance-encryption-key')).toBe('12345');
    });

    it('should migrate both items when one is named budget:amount:<other>', () => {
        localStorage.setItem('Y', '10');
        localStorage.setItem('budget:amount:Y', '20');

        migrateLegacyAmountKeys(['budget:amount:Y', 'Y']);

        expect(localStorage.getItem(amountStorageKey('Y'))).toBe('10');
        expect(localStorage.getItem(amountStorageKey('budget:amount:Y'))).toBe(
            '20'
        );
    });

    it('should not hand an item another item amount when its own old key is missing', () => {
        localStorage.setItem('budget:amount:Y', '20');

        migrateLegacyAmountKeys(['Y', 'budget:amount:Y']);

        expect(localStorage.getItem(amountStorageKey('Y'))).toBeNull();
        expect(localStorage.getItem(amountStorageKey('budget:amount:Y'))).toBe(
            '20'
        );
    });

    it('should still migrate when an item named like the migration key holds a legacy amount', () => {
        localStorage.setItem(AMOUNT_MIGRATION_FLAG_KEY, '3000');
        localStorage.setItem('食費', '100');

        migrateLegacyAmountKeys([AMOUNT_MIGRATION_FLAG_KEY, '食費']);

        expect(
            localStorage.getItem(amountStorageKey(AMOUNT_MIGRATION_FLAG_KEY))
        ).toBe('3000');
        expect(localStorage.getItem(amountStorageKey('食費'))).toBe('100');
        expect(localStorage.getItem(AMOUNT_MIGRATION_FLAG_KEY)).toBe(
            AMOUNT_MIGRATION_DONE
        );
    });

    it('should resume from the saved original amounts when a write fails midway', () => {
        localStorage.setItem('Y', '10');
        localStorage.setItem('budget:amount:Y', '20');
        const names = ['Y', 'budget:amount:Y'];
        const setItem = Storage.prototype.setItem;
        const spy = vi
            .spyOn(Storage.prototype, 'setItem')
            .mockImplementation(function (this: Storage, key, value) {
                if (key === amountStorageKey('budget:amount:Y')) {
                    throw new DOMException('full', 'QuotaExceededError');
                }
                setItem.call(this, key, value);
            });

        expect(() => migrateLegacyAmountKeys(names)).toThrow();
        // Y の新キーへの書き込みで、項目 budget:amount:Y の旧残高 20 は上書きされている
        expect(localStorage.getItem('budget:amount:Y')).toBe('10');
        expect(localStorage.getItem(AMOUNT_MIGRATION_FLAG_KEY)).not.toBe(
            AMOUNT_MIGRATION_DONE
        );

        spy.mockRestore();
        migrateLegacyAmountKeys(names);

        expect(localStorage.getItem(amountStorageKey('Y'))).toBe('10');
        expect(localStorage.getItem(amountStorageKey('budget:amount:Y'))).toBe(
            '20'
        );
        expect(localStorage.getItem(AMOUNT_MIGRATION_FLAG_KEY)).toBe(
            AMOUNT_MIGRATION_DONE
        );
    });

    it('should do nothing when storage cannot be read', () => {
        const storage = {
            getItem: () => {
                throw new DOMException('denied', 'SecurityError');
            },
        } as unknown as Storage;

        expect(() => migrateLegacyAmountKeys(['食費'], storage)).not.toThrow();
    });

    it('should clear the old key of an item named budget:amount:<other> when <other> does not exist', () => {
        localStorage.setItem('budget:amount:Y', '20');

        migrateLegacyAmountKeys(['budget:amount:Y']);

        expect(localStorage.getItem(amountStorageKey('budget:amount:Y'))).toBe(
            '20'
        );
        // 後から項目 Y を作っても、別の項目の残高を Y の残高として読まない
        expect(localStorage.getItem(amountStorageKey('Y'))).toBeNull();
    });
});

describe('migrateLegacyAmountKeysExclusively', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('should not overwrite balances when another tab finished the migration while waiting for the lock', async () => {
        localStorage.setItem('Y', '10');
        localStorage.setItem('budget:amount:Y', '20');
        const names = ['Y', 'budget:amount:Y'];
        const request = vi.fn(async (name: string, callback: () => void) => {
            expect(name).toBe(AMOUNT_MIGRATION_LOCK);
            // ロックを待っている間に、別のタブが移行を終える
            migrateLegacyAmountKeys(names);
            callback();
        });
        const locks = { request } as unknown as LockManager;

        await migrateLegacyAmountKeysExclusively(() => names, locks);

        expect(request).toHaveBeenCalledOnce();
        expect(localStorage.getItem(amountStorageKey('Y'))).toBe('10');
        expect(localStorage.getItem(amountStorageKey('budget:amount:Y'))).toBe(
            '20'
        );
    });

    it('should migrate directly when Web Locks are not available', async () => {
        localStorage.setItem('食費', '3000');

        await migrateLegacyAmountKeysExclusively(() => ['食費'], undefined);

        expect(localStorage.getItem(amountStorageKey('食費'))).toBe('3000');
    });

    it('should reject when the migration fails inside the lock', async () => {
        localStorage.setItem('食費', '3000');
        const locks = {
            request: async (_name: string, callback: () => void) => callback(),
        } as unknown as LockManager;
        const spy = vi
            .spyOn(Storage.prototype, 'setItem')
            .mockImplementation(() => {
                throw new DOMException('full', 'QuotaExceededError');
            });

        await expect(
            migrateLegacyAmountKeysExclusively(() => ['食費'], locks)
        ).rejects.toThrow();
        spy.mockRestore();
        expect(localStorage.getItem('食費')).toBe('3000');
    });
});
