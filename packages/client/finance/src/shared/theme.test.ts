import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    applyTheme,
    initTheme,
    loadThemePreference,
    resolveTheme,
    THEME_STORAGE_KEY,
    useThemeStore,
} from './theme';

type ChangeListener = (event: { matches: boolean }) => void;

/** prefers-color-scheme を差し替え、変化を起こせるようにする */
const stubMatchMedia = (initialDark: boolean) => {
    const listeners: ChangeListener[] = [];
    const mql = {
        matches: initialDark,
        addEventListener: (_: string, listener: ChangeListener) => {
            listeners.push(listener);
        },
    };
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => mql)
    );
    return {
        change: (dark: boolean) => {
            mql.matches = dark;
            for (const listener of listeners) listener({ matches: dark });
        },
    };
};

describe('theme', () => {
    beforeEach(() => {
        localStorage.clear();
        document.documentElement.removeAttribute('data-theme');
        document.head.innerHTML = '<meta name="theme-color" content="#000">';
        useThemeStore.setState({ preference: 'system' });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    describe('resolveTheme', () => {
        it.each([
            ['light', false, 'light'],
            ['light', true, 'light'],
            ['dark', false, 'dark'],
            ['dark', true, 'dark'],
            ['system', false, 'light'],
            ['system', true, 'dark'],
        ] as const)(
            'should resolve %s to %s when system dark is %s',
            (preference, prefersDark, expected) => {
                expect(resolveTheme(preference, prefersDark)).toBe(expected);
            }
        );
    });

    describe('loadThemePreference', () => {
        it('should default to system when nothing is stored', () => {
            expect(loadThemePreference()).toBe('system');
        });

        it('should default to system when the stored value is invalid', () => {
            localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
            expect(loadThemePreference()).toBe('system');
        });

        it('should return the stored value when it is valid', () => {
            localStorage.setItem(THEME_STORAGE_KEY, 'dark');
            expect(loadThemePreference()).toBe('dark');
        });
    });

    describe('applyTheme', () => {
        it('should set data-theme and theme-color', () => {
            applyTheme('dark');
            expect(document.documentElement.dataset.theme).toBe('dark');
            expect(
                document
                    .querySelector('meta[name="theme-color"]')
                    ?.getAttribute('content')
            ).toBe('#101828');
        });
    });

    describe('setPreference', () => {
        it('should persist the preference and apply it', () => {
            stubMatchMedia(false);
            useThemeStore.getState().setPreference('dark');

            expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
            expect(useThemeStore.getState().preference).toBe('dark');
            expect(document.documentElement.dataset.theme).toBe('dark');
        });

        it('should follow the system setting when system is chosen', () => {
            stubMatchMedia(true);
            useThemeStore.getState().setPreference('system');

            expect(document.documentElement.dataset.theme).toBe('dark');
        });
    });

    describe('initTheme', () => {
        it('should follow system changes when preference is system', () => {
            const media = stubMatchMedia(false);
            initTheme();
            expect(document.documentElement.dataset.theme).toBe('light');

            media.change(true);
            expect(document.documentElement.dataset.theme).toBe('dark');
        });

        it('should ignore system changes when preference is fixed', () => {
            const media = stubMatchMedia(false);
            useThemeStore.setState({ preference: 'light' });
            initTheme();

            media.change(true);
            expect(document.documentElement.dataset.theme).toBe('light');
        });
    });
});
