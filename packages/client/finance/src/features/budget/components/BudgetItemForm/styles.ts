import { css, cx } from '../../../../../styled-system/css';

const control = css({
    width: '100%',
    paddingInline: '3',
    paddingBlock: '2',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: 'gray.300',
    borderRadius: 'lg',
    backgroundColor: 'white',
    fontSize: 'md',
    _focus: {
        outline: 'none',
        borderColor: 'blue.500',
        boxShadow: '0 0 0 1px var(--colors-blue-500)',
    },
});

const controlError = css({
    borderColor: 'red.500',
    _focus: {
        borderColor: 'red.500',
        boxShadow: '0 0 0 1px var(--colors-red-500)',
    },
});

const button = css({
    flex: 1,
    paddingBlock: '3',
    color: 'white',
    border: 'none',
    borderRadius: 'lg',
    fontWeight: 'bold',
    cursor: 'pointer',
    _disabled: {
        opacity: 0.6,
        cursor: 'not-allowed',
    },
});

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
    }),
    closeButton: css({
        paddingInline: '2',
        background: 'none',
        border: 'none',
        fontSize: 'xl',
        cursor: 'pointer',
    }),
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
        color: 'red.500',
        marginLeft: '1',
    }),
    control: (hasError: boolean) => cx(control, hasError && controlError),
    error: css({
        fontSize: 'sm',
        color: 'red.500',
    }),
    buttons: css({
        display: 'flex',
        gap: '4',
    }),
    submitButton: cx(
        button,
        css({
            backgroundColor: 'blue.500',
            _hover: { backgroundColor: 'blue.600' },
        })
    ),
    cancelButton: cx(
        button,
        css({
            backgroundColor: 'gray.400',
            _hover: { backgroundColor: 'gray.500' },
        })
    ),
};
