import { css } from '../../../../../styled-system/css';
import { button } from '../../../../shared/ui/button';

export const styles = {
    container: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '3',
        minWidth: 0,
        padding: '4',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'border',
        borderRadius: 'md',
        backgroundColor: 'bg.surface',
    }),

    headerRow: css({
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: '3',
    }),

    name: css({
        fontSize: 'sm',
        fontWeight: 'semibold',
        color: 'fg',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        minWidth: 0,
    }),

    amount: css({
        fontSize: 'lg',
        fontWeight: 'bold',
        color: 'fg',
        textAlign: 'right',
        flexShrink: 0,
        fontVariantNumeric: 'tabular-nums',
    }),

    actions: css({
        display: 'flex',
        gap: '2',
    }),

    actionButton: ({ kind }: { kind: 'increase' | 'decrease' | 'history' }) =>
        kind === 'history'
            ? button({ variant: 'secondary' })
            : button({
                  variant: kind === 'increase' ? 'soft' : 'secondary',
                  size: 'icon',
              }),

    dialogOverlay: css({
        position: 'fixed',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        padding: '4',
        backgroundColor: 'bg.overlay',
        zIndex: 50,
        overflow: 'auto',
    }),

    dialog: css({
        width: 'full',
        maxWidth: 'sm',
        borderRadius: 'md',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'border',
        backgroundColor: 'bg.surface',
        padding: '4',
        marginBlock: 'auto',
    }),

    dialogTitle: css({
        fontSize: 'md',
        fontWeight: 'bold',
        color: 'fg',
        marginBottom: '3',
    }),

    form: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '4',
    }),

    field: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '1',
    }),

    label: css({
        fontSize: 'sm',
        fontWeight: 'medium',
        color: 'fg',
    }),

    input: css({
        width: 'full',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'border.strong',
        borderRadius: 'md',
        paddingInline: '3',
        paddingBlock: '2',
        fontSize: 'md',
        _focusVisible: {
            outline: '2px solid',
            outlineColor: 'focusRing',
            outlineOffset: '2px',
        },
    }),

    footer: css({
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '2',
    }),

    footerButton: ({ intent }: { intent: 'ghost' | 'primary' }) =>
        button({ variant: intent === 'primary' ? 'primary' : 'secondary' }),
} as const;
