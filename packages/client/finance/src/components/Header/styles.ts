import { css } from '../../../styled-system/css';
import { button } from '../../shared/ui/button';

const tabBase = {
    textDecoration: 'none',
    padding: '0.5rem 0.75rem',
    whiteSpace: 'nowrap',
    borderRadius: 'md',
    fontSize: 'sm',
    fontWeight: 'bold',
    transition: 'background 0.2s',
} as const;

const iconLinkBase = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '10',
    height: '10',
    flexShrink: 0,
    borderRadius: 'full',
    transition: 'background 0.2s',
} as const;

const bottomTabBase = {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '14',
    transition: 'color 0.2s',
} as const;

export const styles = {
    header: css({
        position: 'sticky',
        top: 0,
        zIndex: 10,
        backgroundColor: 'bg.surface',
        borderBottomWidth: '1px',
        borderBottomStyle: 'solid',
        borderBottomColor: 'border',
    }),
    inner: css({
        maxWidth: '4xl',
        marginInline: 'auto',
        paddingInline: { base: '4', md: '6' },
        paddingBlock: { base: '2', md: '4' },
        display: 'flex',
        alignItems: 'center',
        gap: '2',
    }),
    title: css({
        fontSize: 'lg',
        fontWeight: 'bold',
        color: 'fg',
        letterSpacing: 'tight',
        // スマホではタブがないので、設定を右端に寄せる
        marginRight: 'auto',
    }),
    /** PC・タブレット用のタブ。スマホでは下部のタブを使う */
    nav: css({
        display: { base: 'none', md: 'flex' },
        gap: '1',
        overflowX: 'auto',
    }),
    tab: css({
        ...tabBase,
        color: 'fg.secondary',
        _hover: {
            background: 'bg.muted',
        },
    }),
    activeTab: css({
        ...tabBase,
        background: 'accent.muted',
        color: 'accent.fg',
    }),
    /** 新しい版があるときだけ出すボタン */
    updateButton: button({ variant: 'primary', size: 'sm' }),
    settingsLink: css({
        ...iconLinkBase,
        color: 'fg.muted',
        _hover: {
            background: 'bg.muted',
        },
    }),
    activeSettingsLink: css({
        ...iconLinkBase,
        background: 'accent.muted',
        color: 'accent.fg',
    }),
    /** スマホ用の下部タブ（アイコンのみ） */
    bottomNav: css({
        display: { base: 'flex', md: 'none' },
        position: 'fixed',
        insetInline: 0,
        bottom: 0,
        zIndex: 10,
        backgroundColor: 'bg.surface',
        borderTopWidth: '1px',
        borderTopStyle: 'solid',
        borderTopColor: 'border',
        paddingBottom: 'env(safe-area-inset-bottom)',
    }),
    bottomTab: css({
        ...bottomTabBase,
        color: 'fg.muted',
    }),
    activeBottomTab: css({
        ...bottomTabBase,
        color: 'accent.fg',
    }),
} as const;
