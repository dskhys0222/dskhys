import { Link, useLocation } from '@tanstack/react-router';
import { styles } from './styles';

type Tab = {
    to:
        | '/'
        | '/cash-flow'
        | '/subscription'
        | '/portfolio'
        | '/portfolio/summary'
        | '/settings';
    label: string;
    /** このタブを選択中とみなすか */
    match: (pathname: string) => boolean;
};

const startsWith = (prefix: string) => (pathname: string) =>
    pathname === prefix || pathname.startsWith(`${prefix}/`);

const TABS: Tab[] = [
    {
        to: '/',
        label: 'ホーム',
        match: (pathname) =>
            pathname === '/' || startsWith('/history')(pathname),
    },
    { to: '/cash-flow', label: '収支', match: startsWith('/cash-flow') },
    {
        to: '/subscription',
        label: 'サブスク',
        match: startsWith('/subscription'),
    },
    {
        to: '/portfolio',
        label: '資産',
        match: (pathname) =>
            startsWith('/portfolio')(pathname) &&
            !startsWith('/portfolio/summary')(pathname),
    },
    {
        to: '/portfolio/summary',
        label: '集計',
        match: startsWith('/portfolio/summary'),
    },
    { to: '/settings', label: '設定', match: startsWith('/settings') },
];

export function Header() {
    const { pathname } = useLocation();
    return (
        <header className={styles.header}>
            <div className={styles.inner}>
                <div className={styles.title}>Finance</div>
                <nav className={styles.nav}>
                    {TABS.map((tab) => (
                        <Link
                            key={tab.to}
                            to={tab.to}
                            className={
                                tab.match(pathname)
                                    ? styles.activeTab
                                    : styles.tab
                            }
                        >
                            {tab.label}
                        </Link>
                    ))}
                </nav>
            </div>
        </header>
    );
}
