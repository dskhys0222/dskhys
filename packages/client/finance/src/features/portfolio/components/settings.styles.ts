import { css } from '../../../../styled-system/css';
import { button } from '../../../shared/ui/button';

export const settingsStyles = {
    page: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
    }),
    title: css({
        fontSize: '1.25rem',
        fontWeight: 'bold',
        color: 'fg',
        margin: 0,
    }),
    section: css({
        backgroundColor: 'bg.surface',
        borderRadius: 'lg',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'border',
        padding: '6',
    }),
    sectionTitle: css({
        fontSize: 'lg',
        fontWeight: 'semibold',
        color: 'fg',
        marginBottom: '1rem',
        paddingBottom: '0.5rem',
        borderBottomWidth: '1px',
        borderBottomStyle: 'solid',
        borderBottomColor: 'border',
    }),
    sectionDescription: css({
        fontSize: 'sm',
        color: 'fg.muted',
        marginBottom: '1rem',
    }),
    buttonGroup: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        sm: {
            flexDirection: 'row',
        },
    }),
    exportButton: button({ variant: 'primary' }),
    importButton: button({ variant: 'secondary' }),
    dangerButton: button({ variant: 'danger' }),
    fileInput: css({
        display: 'none',
    }),
    info: css({
        fontSize: 'sm',
        color: 'fg.muted',
        padding: '1rem',
        backgroundColor: 'bg.subtle',
        borderRadius: 'md',
        marginTop: '1rem',
    }),
    infoLabel: css({
        fontWeight: 'medium',
        color: 'fg.secondary',
    }),
    successMessage: css({
        backgroundColor: 'success.subtle',
        color: 'success.fg',
        padding: '0.75rem 1rem',
        borderRadius: 'md',
        fontSize: 'sm',
        marginTop: '1rem',
    }),
    errorMessage: css({
        backgroundColor: 'danger.subtle',
        color: 'danger.fg',
        padding: '0.75rem 1rem',
        borderRadius: 'md',
        fontSize: 'sm',
        marginTop: '1rem',
    }),
    mfDataInfo: css({
        marginBottom: '1rem',
        padding: '0.75rem 1rem',
        backgroundColor: 'success.subtle',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'success.border',
        borderRadius: '0.375rem',
        fontSize: '0.875rem',
        color: 'success.fg',
    }),
    mfDataInfoPrimary: css({
        margin: 0,
    }),
    mfDataInfoSecondary: css({
        margin: '0.25rem 0 0 0',
    }),
    mfLogoutButton: button({ variant: 'danger', size: 'sm' }),
    mfLoginButton: button({ variant: 'primary' }),
    mfConfigForm: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
    }),
    mfConfigLabel: css({
        display: 'block',
        marginBottom: '0.5rem',
        fontWeight: 500,
        fontSize: '0.875rem',
    }),
    mfConfigNote: css({
        fontSize: '0.75rem',
        color: 'fg.muted',
        marginTop: '0.25rem',
    }),
};
