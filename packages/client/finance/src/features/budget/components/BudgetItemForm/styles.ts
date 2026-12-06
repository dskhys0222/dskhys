import { css, cx } from '../../../../../styled-system/css';
import { button } from '../../../../shared/ui/button';

const control = css({
    width: '100%',
    paddingInline: '3',
    paddingBlock: '2',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'border.strong',
    borderRadius: 'lg',
    backgroundColor: 'bg.surface',
    fontSize: 'md',
    _focus: {
        outline: 'none',
        borderColor: 'focusRing',
        boxShadow: '0 0 0 1px token(colors.focusRing)',
    },
});

const controlError = css({
    borderColor: 'danger.solid',
    _focus: {
        borderColor: 'danger.solid',
        boxShadow: '0 0 0 1px token(colors.danger.solid)',
    },
});

const fill = css({ flex: 1 });

export const formStyles = {
    page: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '6',
    }),
    header: css({
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    }),
    title: css({
        fontSize: '2xl',
        fontWeight: 'bold',
        color: 'fg',
    }),
    closeButton: button({ variant: 'ghost', size: 'icon' }),
    form: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '8',
    }),
    fields: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '4',
    }),
    field: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '2',
    }),
    label: css({
        fontWeight: 'bold',
    }),
    required: css({
        color: 'danger.fg',
        marginLeft: '1',
    }),
    control: (hasError: boolean) => cx(control, hasError && controlError),
    error: css({
        fontSize: 'sm',
        color: 'danger.fg',
    }),
    buttons: css({
        display: 'flex',
        gap: '4',
    }),
    submitButton: cx(button({ variant: 'primary', size: 'lg' }), fill),
    cancelButton: cx(button({ variant: 'secondary', size: 'lg' }), fill),
};
