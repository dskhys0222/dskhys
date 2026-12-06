import { css, cx } from '../../styled-system/css';
import { button } from '../shared/ui/button';

export const styles = {
    app: css({
        minHeight: '100dvh',
        backgroundColor: 'bg.canvas',
        color: 'fg',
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
        color: 'fg.muted',
    }),
    pageTitle: css({
        fontSize: '2xl',
        fontWeight: 'bold',
        color: 'fg',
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
        borderColor: 'border.strong',
        borderRadius: 'md',
        backgroundColor: 'bg.surface',
        _focus: {
            outline: 'none',
            borderColor: 'focusRing',
            boxShadow: '0 0 0 1px token(colors.focusRing)',
        },
        _invalid: {
            borderColor: 'danger.solid',
        },
    }),
    addItemButton: button({ variant: 'primary' }),
    addItemError: css({
        fontSize: 'sm',
        color: 'danger.fg',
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
        backgroundColor: 'danger.solid',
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
        backgroundColor: 'bg.canvas',
        '& > fieldset': {
            flex: 1,
            minWidth: 0,
        },
    }),
    dragHandle: css({
        alignSelf: 'stretch',
    }),
    deleteButton: cx(
        button({ variant: 'danger', size: 'sm' }),
        css({
            position: 'absolute',
            bottom: '2',
            right: '2',
            flexShrink: 0,
        })
    ),
    totalSummary: css({
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingInline: '4',
        paddingBlock: '3',
        backgroundColor: 'bg.surface',
        borderRadius: 'md',
        boxShadow: 'sm',
        fontWeight: 'bold',
        fontSize: 'lg',
    }),
} as const;
