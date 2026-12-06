import { css } from '../../styled-system/css';

export const styles = {
    app: css({
        minHeight: '100dvh',
        backgroundColor: 'gray.50',
        color: 'gray.900',
    }),
    main: css({
        maxWidth: '4xl',
        marginInline: 'auto',
        paddingInline: { base: '4', md: '6' },
        paddingTop: { base: '4', md: '6' },
        // スマホでは下部のタブに隠れないよう、その高さぶん空ける
        paddingBottom: {
            base: 'calc(3.5rem + 1rem + env(safe-area-inset-bottom))',
            md: '6',
        },
    }),
    notFound: css({
        textAlign: 'center',
        padding: '12',
        color: 'gray.500',
    }),
    pageStack: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '4',
    }),
    addItemForm: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '1',
        marginBottom: '4',
    }),
    addItemRow: css({
        display: 'flex',
        gap: '2',
    }),
    addItemInput: css({
        flex: 1,
        minWidth: 0,
        paddingInline: '3',
        paddingBlock: '2',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'gray.300',
        borderRadius: 'md',
        backgroundColor: 'white',
        _focus: {
            outline: 'none',
            borderColor: 'blue.500',
            boxShadow: '0 0 0 1px var(--colors-blue-500)',
        },
        _invalid: {
            borderColor: 'red.500',
        },
    }),
    addItemButton: css({
        paddingInline: '4',
        paddingBlock: '2',
        backgroundColor: 'blue.500',
        color: 'white',
        border: 'none',
        borderRadius: 'md',
        fontWeight: 'bold',
        cursor: 'pointer',
        _hover: {
            backgroundColor: 'blue.600',
        },
    }),
    addItemError: css({
        fontSize: 'sm',
        color: 'red.500',
    }),
    itemWrapperContainer: css({
        position: 'relative',
        display: 'flex',
        borderRadius: 'md',
        overflow: 'hidden',
    }),
    itemWrapperDesktop: css({
        display: 'flex',
    }),
    itemWrapperPcContainer: css({
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: '1',
        flex: 1,
        '& > fieldset': {
            flex: 1,
            minWidth: 0,
        },
    }),
    deleteBackground: css({
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        paddingRight: '3',
        fontSize: 'xl',
        pointerEvents: 'none',
        zIndex: 0,
        backgroundColor: 'red.500',
        borderRadius: 'md',
    }),
    itemWrapper: css({
        display: 'flex',
        alignItems: 'center',
        gap: '1',
        flex: 1,
        position: 'relative',
        zIndex: 1,
        // スワイプ中、つまみの後ろに削除の背景が見えないようにする
        backgroundColor: 'gray.50',
        '& > fieldset': {
            flex: 1,
            minWidth: 0,
        },
    }),
    dragHandle: css({
        alignSelf: 'stretch',
    }),
    deleteButton: css({
        position: 'absolute',
        bottom: '2',
        right: '2',
        paddingInline: '3',
        paddingBlock: '2',
        backgroundColor: 'red.500',
        color: 'white',
        border: 'none',
        borderRadius: 'md',
        cursor: 'pointer',
        flexShrink: 0,
        _hover: {
            backgroundColor: 'red.600',
        },
    }),
    totalSummary: css({
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingInline: '4',
        paddingBlock: '3',
        backgroundColor: 'white',
        borderRadius: 'md',
        boxShadow: 'sm',
        fontWeight: 'bold',
        fontSize: 'lg',
    }),
} as const;
