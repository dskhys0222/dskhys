import { css, cx } from '../../../styled-system/css';
import { button } from '../../shared/ui/button';

export const indexStyles = {
    page: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
    }),
    header: css({
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
    }),
    title: css({
        fontSize: '2xl',
        fontWeight: 'bold',
        color: 'fg',
        margin: 0,
    }),
    addButton: button({ variant: 'primary' }),
    headerActions: css({
        display: 'flex',
        gap: '2',
    }),
    updateButton: button({ variant: 'soft' }),
    filters: css({
        display: 'flex',
        gap: '0.5rem',
        flexWrap: 'wrap',
    }),
    filterSelect: css({
        padding: '0.5rem',
        borderRadius: 'md',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'border.strong',
        fontSize: 'sm',
        backgroundColor: 'bg.surface',
    }),
    tableContainer: css({
        overflowX: 'auto',
        backgroundColor: 'bg.surface',
        borderRadius: 'lg',
        boxShadow: 'sm',
    }),
    table: css({
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: 'sm',
    }),
    th: css({
        padding: '0.75rem',
        textAlign: 'left',
        backgroundColor: 'bg.subtle',
        fontWeight: 'semibold',
        color: 'fg.secondary',
        whiteSpace: 'nowrap',
        borderBottomWidth: '1px',
        borderBottomStyle: 'solid',
        borderBottomColor: 'border',
    }),
    td: css({
        padding: '0.75rem',
        borderBottomWidth: '1px',
        borderBottomStyle: 'solid',
        borderBottomColor: 'border.subtle',
        whiteSpace: 'nowrap',
    }),
    ticker: css({
        fontWeight: 'bold',
        color: 'accent.fg',
    }),
    editButton: cx(
        button({ variant: 'secondary', size: 'sm' }),
        css({ marginRight: '1' })
    ),
    deleteButton: button({ variant: 'danger', size: 'sm' }),
    emptyState: css({
        textAlign: 'center',
        padding: '3rem',
        color: 'fg.muted',
    }),
    mobileCard: css({
        display: 'block',
        md: {
            display: 'none',
        },
    }),
    desktopTable: css({
        display: 'none',
        md: {
            display: 'block',
        },
    }),
    cardList: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
    }),
    card: css({
        backgroundColor: 'bg.surface',
        borderRadius: 'lg',
        padding: '0.5rem 1rem',
        boxShadow: 'sm',
    }),
    cardHeader: css({
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    }),
    cardTicker: css({
        fontWeight: 'bold',
        color: 'accent.fg',
        fontSize: 'lg',
    }),
    cardName: css({
        fontSize: 'xs',
        color: 'fg.muted',
    }),
    cardBody: css({
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '0.5rem',
        color: 'fg.muted',
        fontSize: 'xs',
    }),
    sortableCard: css({
        display: 'flex',
        alignItems: 'stretch',
        gap: '0.25rem',
        '& > :last-child': {
            flex: 1,
            minWidth: 0,
        },
    }),
    handleCell: css({
        width: '1px',
        paddingInline: '0.25rem',
    }),
    draggingRow: css({
        backgroundColor: 'bg.surface',
        boxShadow: 'overlay',
    }),
    visuallyHidden: css({
        srOnly: true,
    }),
    swipeContainer: css({
        position: 'relative',
        overflow: 'hidden',
    }),
    deleteBackground: css({
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        width: '100px',
        backgroundColor: 'danger.solid',
        borderRadius: 'xl',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'fg.onSolid',
        fontSize: '2rem',
    }),
    cardValueAmount: css({
        fontWeight: '600',
        fontSize: '1rem',
    }),
};
