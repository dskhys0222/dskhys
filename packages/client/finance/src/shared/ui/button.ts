import { cva, type RecipeVariantProps } from '../../../styled-system/css';

/**
 * アプリ共通のボタン。色・角丸・大きさはここで揃え、配置（flex: 1 など）だけを各画面で足す。
 *
 * - primary: 保存・追加など、画面の主な操作
 * - secondary: キャンセル・戻る・編集など
 * - soft: primary ほど目立たせない肯定的な操作（増やす・移動するなど）
 * - danger: 削除・ログアウトなど取り消しにくい操作
 * - ghost: 枠も背景もない操作（閉じる・あとで など）
 */
export const button = cva({
    base: {
        appearance: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '2',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'transparent',
        borderRadius: 'md',
        fontWeight: 'semibold',
        lineHeight: '1.2',
        whiteSpace: 'nowrap',
        textDecoration: 'none',
        cursor: 'pointer',
        userSelect: 'none',
        transitionProperty: 'background-color, border-color, color',
        transitionDuration: 'fast',
        _focusVisible: {
            outline: '2px solid',
            outlineColor: 'focusRing',
            outlineOffset: '2px',
        },
        _disabled: {
            opacity: 0.5,
            cursor: 'not-allowed',
        },
    },
    variants: {
        variant: {
            primary: {
                backgroundColor: 'accent.solid',
                color: 'fg.onSolid',
                '&:hover:not(:disabled)': {
                    backgroundColor: 'accent.solidHover',
                },
            },
            secondary: {
                backgroundColor: 'bg.surface',
                borderColor: 'border.strong',
                color: 'fg',
                '&:hover:not(:disabled)': { backgroundColor: 'bg.muted' },
                '&:active:not(:disabled)': { backgroundColor: 'bg.emphasized' },
            },
            soft: {
                backgroundColor: 'accent.subtle',
                borderColor: 'accent.border',
                color: 'accent.fg',
                '&:hover:not(:disabled)': { backgroundColor: 'accent.muted' },
            },
            danger: {
                backgroundColor: 'danger.solid',
                color: 'fg.onSolid',
                '&:hover:not(:disabled)': {
                    backgroundColor: 'danger.solidHover',
                },
            },
            ghost: {
                backgroundColor: 'transparent',
                color: 'fg.secondary',
                '&:hover:not(:disabled)': {
                    backgroundColor: 'bg.muted',
                    color: 'fg',
                },
            },
        },
        size: {
            sm: { height: '8', paddingInline: '3', fontSize: 'sm' },
            md: { height: '10', paddingInline: '4', fontSize: 'sm' },
            lg: { height: '12', paddingInline: '6', fontSize: 'md' },
            /** 記号 1 文字だけのボタン（＋・✕ など） */
            icon: { width: '10', height: '10', padding: '0', fontSize: 'lg' },
        },
    },
    defaultVariants: {
        variant: 'secondary',
        size: 'md',
    },
});

export type ButtonVariants = RecipeVariantProps<typeof button>;
