import { Link, useLocation } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useAppUpdateStore } from '@/shared/appUpdate';
import {
    AssetsIcon,
    BudgetIcon,
    CashFlowIcon,
    SettingsIcon,
    StocksIcon,
    SubscriptionIcon,
} from './icons';
import { styles } from './styles';

type Tab = {
    to:
        | '/'
        | '/cash-flow'
        | '/subscription'
        | '/portfolio'
        | '/portfolio/summary';
    label: string;
    icon: ReactNode;
    /** このタブを選択中とみなすか */
    match: (pathname: string) => boolean;
};

const startsWith = (prefix: string) => (pathname: string) =>
    pathname === prefix || pathname.startsWith(`${prefix}/`);

export const TABS: Tab[] = [
    {
        to: '/',
        label: '予算',
        icon: <BudgetIcon />,
        match: (pathname) =>
            pathname === '/' || startsWith('/history')(pathname),
    },
    {
        to: '/cash-flow',
        label: '収支',
        icon: <CashFlowIcon />,
        match: startsWith('/cash-flow'),
    },
    {
        to: '/subscription',
        label: 'サブスク',
        icon: <SubscriptionIcon />,
        match: startsWith('/subscription'),
    },
    {
        to: '/portfolio',
        label: '銘柄',
        icon: <StocksIcon />,
        match: (pathname) =>
            startsWith('/portfolio')(pathname) &&
            !startsWith('/portfolio/summary')(pathname),
    },
    {
        to: '/portfolio/summary',
        label: '資産',
        icon: <AssetsIcon />,
        match: startsWith('/portfolio/summary'),
    },
];

/**
 * 上部のヘッダー（タイトル・更新・設定）と画面切り替えのタブ。
 * タブは PC・タブレットではヘッダー内に名前で、スマホでは画面下部にアイコンだけで表示する。
 */
export function Header() {
    const { pathname } = useLocation();
    const updateReady = useAppUpdateStore((s) => s.updateReady);
    const isSettings = startsWith('/settings')(pathname);
    return (
        <>
            <header className={styles.header}>
                <div className={styles.inner}>
                    <div className={styles.title}>Finance</div>
                    <nav className={styles.nav} aria-label="メイン">
                        {TABS.map((tab) => {
                            const active = tab.match(pathname);
                            return (
                                <Link
                                    key={tab.to}
                                    to={tab.to}
                                    aria-current={active ? 'page' : undefined}
                                    className={
                                        active ? styles.activeTab : styles.tab
                                    }
                                >
                                    {tab.label}
                                </Link>
                            );
                        })}
                    </nav>
                    {updateReady && (
                        <button
                            type="button"
                            title="最新版に更新"
                            className={styles.updateButton}
                            onClick={() => window.location.reload()}
                        >
                            更新
                        </button>
                    )}
                    <Link
                        to="/settings"
                        aria-label="設定"
                        title="設定"
                        aria-current={isSettings ? 'page' : undefined}
                        className={
                            isSettings
                                ? styles.activeSettingsLink
                                : styles.settingsLink
                        }
                    >
                        <SettingsIcon />
                    </Link>
                </div>
            </header>
            <nav className={styles.bottomNav} aria-label="メイン（下部）">
                {TABS.map((tab) => {
                    const active = tab.match(pathname);
                    return (
                        <Link
                            key={tab.to}
                            to={tab.to}
                            aria-label={tab.label}
                            title={tab.label}
                            aria-current={active ? 'page' : undefined}
                            className={
                                active
                                    ? styles.activeBottomTab
                                    : styles.bottomTab
                            }
                        >
                            {tab.icon}
                        </Link>
                    );
                })}
            </nav>
        </>
    );
}
