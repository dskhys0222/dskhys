import { css, cx } from '../../../styled-system/css';
import { button } from '../../shared/ui/button';

/** 収入・支出・サブスクの詳細画面で共通の見た目 */
export const detailStyles = {
    header: css({
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '2',
    }),
    title: css({
        fontSize: '2xl',
        fontWeight: 'bold',
        color: 'fg',
    }),
    card: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '4',
        padding: '6',
        backgroundColor: 'bg.surface',
        borderRadius: 'lg',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'border',
    }),
    row: css({
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        gap: '4',
    }),
    column: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '2',
    }),
    term: css({
        fontSize: 'sm',
        color: 'fg.muted',
    }),
    value: css({
        fontWeight: 'bold',
        color: 'fg',
        fontVariantNumeric: 'tabular-nums',
    }),
    remark: css({
        color: 'fg',
        whiteSpace: 'pre-wrap',
    }),
    actions: css({
        display: 'flex',
        gap: '3',
    }),
    actionButton: (variant: 'primary' | 'secondary' | 'danger') =>
        cx(button({ variant, size: 'lg' }), css({ flex: 1 })),
};
