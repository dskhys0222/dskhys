import { css, cx } from '../../../../styled-system/css';
import { button } from '../../../shared/ui/button';

export const summaryStyles = {
    page: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
    }),
    summaryGrid: css({
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '1rem',
        md: {
            gridTemplateColumns: 'repeat(4, 1fr)',
        },
    }),
    summaryCard: css({
        backgroundColor: 'bg.surface',
        borderRadius: 'lg',
        padding: '1rem',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'border',
    }),
    summaryLabel: css({
        fontSize: 'sm',
        color: 'fg.muted',
        marginBottom: '0.25rem',
    }),
    /** 色は付けない（損益の値は profitLossClass で色を付ける） */
    summaryValue: css({
        fontSize: 'xl',
        fontWeight: 'bold',
        textAlign: 'right',
    }),
    chartsGrid: css({
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: '1rem',
        md: {
            gridTemplateColumns: 'repeat(2, 1fr)',
        },
    }),
    sectionHeader: css({
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '0.5rem',
    }),
    sectionTitle: css({
        fontSize: 'md',
        fontWeight: 'semibold',
        color: 'fg.secondary',
    }),
    customChartContainer: css({
        position: 'relative',
    }),
    buttonContainer: css({
        position: 'absolute',
        top: '0.5rem',
        right: '0.5rem',
        // グラフより前に出せば十分。ヘッダー・ナビゲーションバー (zIndex: 10) より前に出さない
        zIndex: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.25rem',
    }),
    dragHandle: css({
        alignSelf: 'flex-end',
        backgroundColor: 'bg.surface',
        boxShadow: 'sm',
    }),
    deleteButton: button({ variant: 'danger', size: 'sm' }),
    editButton: button({ variant: 'secondary', size: 'sm' }),
    toggleButton: button({ variant: 'soft', size: 'sm' }),
    emptyState: css({
        textAlign: 'center',
        padding: '3rem',
        color: 'fg.muted',
    }),
    addButton: cx(button({ variant: 'primary' }), css({ marginTop: '4' })),
    addCustomButton: button({ variant: 'primary' }),
    addButtonContainer: css({
        display: 'flex',
        justifyContent: 'center',
    }),
};
