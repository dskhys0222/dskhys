import { TanStackDevtools } from '@tanstack/react-devtools';
import { createRootRoute, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';
import { useEffect } from 'react';
import { Header } from '@/components/Header';
import { SyncConflictDialog } from '@/features/sync/components/SyncConflictDialog';
import { useAutoSync } from '@/features/sync/useAutoSync';
import { useAuthStore } from '@/shared/authStore';
import { styles } from './styles';

function RootComponent() {
    useAutoSync();
    const apiUrl = useAuthStore((s) => s.apiUrl);
    const refreshSession = useAuthStore((s) => s.refreshSession);

    // ログインリンクから戻ってきたときなどに、サーバーのセッション状態に合わせる
    useEffect(() => {
        if (apiUrl) refreshSession();
    }, [apiUrl, refreshSession]);

    return (
        <div className={styles.app}>
            <Header />
            <main className={styles.main}>
                <Outlet />
            </main>
            <SyncConflictDialog />
            <TanStackDevtools
                config={{
                    // 下部はスマホのタブと重なるので、右端の中央に置く（開発時のみ表示される）
                    triggerMode: 'fixed',
                    position: 'middle-right',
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
