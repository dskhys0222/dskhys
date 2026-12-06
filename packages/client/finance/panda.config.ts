import { defineConfig, defineSemanticTokens } from '@pandacss/dev';

/**
 * 画面全体で使う色。コンポーネントでは gray.200 や #3b82f6 などを直接書かず、ここで定義した名前を使う。
 * ライト・ダークの切り替えは <html data-theme="dark"> で行う（src/shared/theme.ts）
 */
const intent = (
    name: 'blue' | 'red' | 'green' | 'amber',
    solidLight = `${name}.600`,
    solidDark = `${name}.500`
) => ({
    /** 塗りつぶしのボタンなどの背景 */
    solid: {
        value: {
            base: `{colors.${solidLight}}`,
            _dark: `{colors.${solidDark}}`,
        },
    },
    /** solid にホバーしたとき */
    solidHover: {
        value: { base: `{colors.${name}.700}`, _dark: `{colors.${name}.600}` },
    },
    /** 背景色の上に置く文字 */
    fg: {
        value: { base: `{colors.${name}.700}`, _dark: `{colors.${name}.300}` },
    },
    /** 淡い背景（お知らせ・選択中など） */
    subtle: {
        value: { base: `{colors.${name}.50}`, _dark: `{colors.${name}.950}` },
    },
    /** subtle より少し濃い背景 */
    muted: {
        value: { base: `{colors.${name}.100}`, _dark: `{colors.${name}.900}` },
    },
    /** 枠線 */
    border: {
        value: { base: `{colors.${name}.300}`, _dark: `{colors.${name}.700}` },
    },
});

const semanticColors = defineSemanticTokens.colors({
    bg: {
        /** 画面の地 */
        canvas: {
            value: { base: '{colors.gray.50}', _dark: '{colors.gray.950}' },
        },
        /** カード・ダイアログ・ヘッダーなど */
        surface: {
            value: { base: '{colors.white}', _dark: '{colors.gray.900}' },
        },
        /** surface の中で一段沈めた面（表の見出し・補足欄など） */
        subtle: {
            value: { base: '{colors.gray.50}', _dark: '{colors.gray.800}' },
        },
        /** ホバーや控えめなボタン */
        muted: {
            value: { base: '{colors.gray.100}', _dark: '{colors.gray.800}' },
        },
        /** muted より強い面（押したとき） */
        emphasized: {
            value: { base: '{colors.gray.200}', _dark: '{colors.gray.700}' },
        },
        /** ダイアログの後ろ */
        overlay: {
            value: { base: 'rgba(0, 0, 0, 0.5)', _dark: 'rgba(0, 0, 0, 0.7)' },
        },
    },
    fg: {
        /** 本文 */
        DEFAULT: {
            value: { base: '{colors.gray.900}', _dark: '{colors.gray.100}' },
        },
        /** ラベルなど本文より少し弱い文字 */
        secondary: {
            value: { base: '{colors.gray.700}', _dark: '{colors.gray.300}' },
        },
        /** 補足・説明 */
        muted: {
            value: { base: '{colors.gray.500}', _dark: '{colors.gray.400}' },
        },
        /** 塗りつぶしの上の文字 */
        onSolid: { value: '{colors.white}' },
    },
    border: {
        DEFAULT: {
            value: { base: '{colors.gray.200}', _dark: '{colors.gray.700}' },
        },
        subtle: {
            value: { base: '{colors.gray.100}', _dark: '{colors.gray.800}' },
        },
        /** 入力欄など、はっきり見せたい枠 */
        strong: {
            value: { base: '{colors.gray.300}', _dark: '{colors.gray.600}' },
        },
    },
    /** 主要な操作・リンク・選択中 */
    accent: intent('blue'),
    /** 削除・エラー・損失 */
    danger: intent('red'),
    /** 成功・利益 */
    success: intent('green'),
    /** 注意 */
    warning: intent('amber'),
    /** キーボード操作時のフォーカス */
    focusRing: {
        value: { base: '{colors.blue.500}', _dark: '{colors.blue.400}' },
    },
});

export default defineConfig({
    presets: ['@pandacss/preset-base', '@pandacss/preset-panda'],
    shorthands: false,
    preflight: true,
    jsxFramework: 'react',
    include: ['./src/**/*.{ts,tsx}'],
    exclude: [],
    outdir: 'styled-system',
    conditions: {
        extend: {
            dark: '[data-theme=dark] &',
        },
    },
    globalCss: {
        html: {
            colorScheme: 'light',
            '&[data-theme=dark]': {
                colorScheme: 'dark',
            },
        },
        body: {
            backgroundColor: 'bg.canvas',
            color: 'fg',
        },
    },
    theme: {
        extend: {
            semanticTokens: {
                colors: semanticColors,
                shadows: {
                    /** 浮かせた要素（ドラッグ中・ダイアログ） */
                    overlay: {
                        value: {
                            base: '0 10px 40px rgba(0, 0, 0, 0.2)',
                            _dark: '0 10px 40px rgba(0, 0, 0, 0.6)',
                        },
                    },
                },
            },
        },
    },
});
