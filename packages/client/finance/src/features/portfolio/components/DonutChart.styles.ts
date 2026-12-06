import { css } from '../../../../styled-system/css';

export const donutChartStyles = {
    container: css({
        backgroundColor: 'bg.surface',
        borderRadius: 'lg',
        padding: '1rem',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'border',
    }),
    title: css({
        fontSize: 'md',
        fontWeight: 'semibold',
        color: 'fg.secondary',
        marginBottom: '0.5rem',
        textAlign: 'center',
    }),
    chartContainer: css({
        height: '180px',
    }),
    emptyState: css({
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '200px',
        color: 'fg.muted',
        fontSize: 'sm',
    }),
    legendTable: css({
        width: '100%',
        borderCollapse: 'collapse',
        fontSize: 'sm',
        marginTop: '0.5rem',
    }),
    legendTh: css({
        padding: '0.375rem 0.5rem',
        textAlign: 'left',
        backgroundColor: 'bg.subtle',
        fontWeight: 'semibold',
        color: 'fg.secondary',
        whiteSpace: 'nowrap',
        borderBottomWidth: '1px',
        borderBottomStyle: 'solid',
        borderBottomColor: 'border',
        fontSize: 'xs',
    }),
    totalRow: css({
        borderTopWidth: '2px',
        borderTopStyle: 'solid',
        borderTopColor: 'border.strong',
        fontWeight: 'bold',
    }),
    legendThRight: css({
        textAlign: 'right',
    }),
    legendTd: css({
        padding: '0.375rem 0.5rem',
        borderBottomWidth: '1px',
        borderBottomStyle: 'solid',
        borderBottomColor: 'border.subtle',
        whiteSpace: 'nowrap',
        fontSize: 'xs',
    }),
    legendTdRight: css({
        textAlign: 'right',
    }),
    colorIndicator: css({
        display: 'inline-block',
        width: '10px',
        height: '10px',
        borderRadius: '2px',
        marginRight: '0.5rem',
        verticalAlign: 'middle',
    }),
};
