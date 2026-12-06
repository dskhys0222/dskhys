import { TanStackDevtools } from '@tanstack/react-devtools';
import { createRootRoute, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';
import { useEffect, useRef } from 'react';
import { Header } from '@/components/Header';
import { useAutoSync as useBudgetAutoSync } from '@/features/budget/hooks/useAutoSync';
import { useAutoSync as usePortfolioAutoSync } from '@/features/portfolio/hooks/useAutoSync';
import { useMFDataStore } from '@/features/portfolio/stores';
import { usePortfolioSyncStore } from '@/features/portfolio/stores/usePortfolioSyncStore';
import { useAuthStore } from '@/shared/authStore';
import { styles } from './styles';

function RootComponent() {
    useBudgetAutoSync();
    usePortfolioAutoSync();
    const apiUrl = useAuthStore((s) => s.apiUrl);
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const refreshSession = useAuthStore((s) => s.refreshSession);
    const portfolioKey = useMFDataStore((s) => s.encryptionKey);
    const pullPortfolio = usePortfolioSyncStore((s) => s.pull);
    const hasPulledPortfolioRef = useRef(false);

    // ログインリンクから戻ってきたときなどに、サーバーのセッション状態に合わせる
    useEffect(() => {
        if (apiUrl) refreshSession();
    }, [apiUrl, refreshSession]);

    // 起動時に一度だけ、サーバーのポートフォリオを取り込む
    useEffect(() => {
        if (hasPulledPortfolioRef.current) return;
        if (!isAuthenticated || !portfolioKey) return;
        hasPulledPortfolioRef.current = true;
        pullPortfolio();
    }, [isAuthenticated, portfolioKey, pullPortfolio]);

    return (
        <div className={styles.app}>
            <Header />
            <main className={styles.main}>
                <Outlet />
            </main>
            <TanStackDevtools
                config={{
                    position: 'bottom-right',
                }}
                plugins={[
                    {
                        name: 'Tanstack Router',
                        render: <TanStackRouterDevtoolsPanel />,
                    },
                ]}
            />
        </div>
    );
}

function NotFound() {
    return (
        <div className={styles.notFound}>
            <p>ページが見つかりません</p>
        </div>
    );
}

export const Route = createRootRoute({
    component: RootComponent,
    notFoundComponent: NotFound,
});
