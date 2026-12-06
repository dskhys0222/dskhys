import { css } from '../../../styled-system/css';

export const styles = {
    header: css({
        position: 'sticky',
        top: 0,
        zIndex: 10,
        backgroundColor: 'white',
        borderBottomWidth: '1px',
        borderBottomStyle: 'solid',
        borderBottomColor: 'gray.200',
    }),
    inner: css({
        maxWidth: '4xl',
        marginInline: 'auto',
        paddingInline: { base: '4', md: '6' },
        paddingBlock: '4',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '2',
    }),
    nav: css({
        display: 'flex',
        gap: '1',
        overflowX: 'auto',
    }),
    title: css({
        fontSize: 'lg',
        fontWeight: 'bold',
        color: 'gray.900',
        letterSpacing: 'tight',
    }),
    tab: css({
        color: 'gray.700',
        textDecoration: 'none',
        padding: '0.5rem 0.75rem',
        whiteSpace: 'nowrap',
        borderRadius: 'md',
        fontSize: 'sm',
        fontWeight: 'bold',
        transition: 'background 0.2s',
        _hover: {
            background: 'gray.100',
        },
    }),
    activeTab: css({
        background: 'blue.100',
        color: 'blue.700',
        textDecoration: 'none',
        padding: '0.5rem 0.75rem',
        whiteSpace: 'nowrap',
        borderRadius: 'md',
        fontSize: 'sm',
        fontWeight: 'bold',
        transition: 'background 0.2s',
    }),
} as const;
