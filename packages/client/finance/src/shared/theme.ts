import { create } from 'zustand';

/** 利用者が選ぶ表示モード。system は端末の設定（prefers-color-scheme）に合わせる */
export type ThemePreference = 'light' | 'dark' | 'system';
/** 実際に画面に使うモード */
export type ResolvedTheme = 'light' | 'dark';

/** index.html の先読みスクリプトも同じキーを読む */
export const THEME_STORAGE_KEY = 'finance-theme';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** ブラウザのツールバーなどの色（ヘッダーの背景 bg.surface に合わせる） */
const THEME_COLORS: Record<ResolvedTheme, string> = {
    light: '#ffffff',
    dark: '#101828',
};

export const isThemePreference = (value: unknown): value is ThemePreference =>
    value === 'light' || value === 'dark' || value === 'system';

export const loadThemePreference = (): ThemePreference => {
    try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY);
        return isThemePreference(stored) ? stored : 'system';
    } catch {
        return 'system';
    }
};

const systemPrefersDark = (): boolean =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(DARK_QUERY).matches;

export const resolveTheme = (
    preference: ThemePreference,
    prefersDark: boolean = systemPrefersDark()
): ResolvedTheme => {
    if (preference === 'system') return prefersDark ? 'dark' : 'light';
    return preference;
};

/** <html data-theme> と theme-color を書き換える */
export const applyTheme = (theme: ResolvedTheme): void => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', THEME_COLORS[theme]);
};

interface ThemeState {
    preference: ThemePreference;
    setPreference: (preference: ThemePreference) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
    preference: loadThemePreference(),
    setPreference: (preference) => {
        set({ preference });
        try {
            localStorage.setItem(THEME_STORAGE_KEY, preference);
        } catch {
            // localStorage が使えない環境では、この画面を開いている間だけ反映する
        }
        applyTheme(resolveTheme(preference));
    },
}));

/**
 * 保存された設定を画面に反映し、「システム」のときは端末の設定の変化に追従する。
 * アプリの起動時に一度だけ呼ぶ
 */
export const initTheme = (): void => {
    applyTheme(resolveTheme(useThemeStore.getState().preference));
    if (typeof window.matchMedia !== 'function') return;
    window.matchMedia(DARK_QUERY).addEventListener('change', (event) => {
        if (useThemeStore.getState().preference === 'system') {
            applyTheme(event.matches ? 'dark' : 'light');
        }
    });
};
