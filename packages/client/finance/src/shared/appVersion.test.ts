import { describe, expect, it } from 'vitest';
import { formatBuiltAt, getAppVersion } from './appVersion';

describe('formatBuiltAt', () => {
    it('ISO 日時を日本時間で整形する', () => {
        expect(formatBuiltAt('2026-12-06T03:04:00.000Z')).toBe(
            '2026/12/06 12:04'
        );
    });

    it('未指定・不正な値は null を返す', () => {
        expect(formatBuiltAt(undefined)).toBeNull();
        expect(formatBuiltAt('invalid')).toBeNull();
    });
});

describe('getAppVersion', () => {
    it('コミット ID とビルド日時からラベルを作る', () => {
        expect(
            getAppVersion({
                VITE_APP_COMMIT: 'abc1234',
                VITE_APP_BUILT_AT: '2026-12-06T03:04:00.000Z',
            })
        ).toEqual({
            commit: 'abc1234',
            builtAt: '2026/12/06 12:04',
            label: '2026/12/06 12:04 (abc1234)',
        });
    });

    it('情報が無ければ dev と表示する', () => {
        expect(getAppVersion({})).toEqual({
            commit: 'dev',
            builtAt: null,
            label: 'dev',
        });
    });
});
