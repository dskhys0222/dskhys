import { css } from '../../../styled-system/css';
import { button } from '../../shared/ui/button';

export const styles = {
    container: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '4',
        minWidth: 0,
        padding: '4',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'border',
        borderRadius: 'md',
        backgroundColor: 'bg.surface',
    }),

    header: css({
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '3',
    }),

    title: css({
        fontSize: 'lg',
        fontWeight: 'bold',
        color: 'fg',
    }),

    subtitle: css({
        fontSize: 'sm',
        fontWeight: 'medium',
        color: 'fg.secondary',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        minWidth: 0,
    }),

    backButton: () => button({ variant: 'secondary' }),

    list: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '2',
    }),

    empty: css({
        fontSize: 'sm',
        color: 'fg.secondary',
    }),

    entry: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '1',
        padding: '3',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'border',
        borderRadius: 'md',
        backgroundColor: 'bg.subtle',
    }),

    entryTopRow: css({
        display: 'flex',
        justifyContent: 'space-between',
        gap: '3',
        minWidth: 0,
    }),

    entryAt: css({
        fontSize: 'xs',
        color: 'fg.secondary',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        minWidth: 0,
    }),

    entryDelta: css({
        fontSize: 'sm',
        fontWeight: 'semibold',
        color: 'fg',
        flexShrink: 0,
        fontVariantNumeric: 'tabular-nums',
    }),

    entryAfter: css({
        fontSize: 'sm',
        color: 'fg',
        fontVariantNumeric: 'tabular-nums',
    }),
} as const;
