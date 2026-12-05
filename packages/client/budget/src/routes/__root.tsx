import { TanStackDevtools } from '@tanstack/react-devtools';
import { createRootRoute, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';
import { useEffect } from 'react';
import { Header } from '@/components/Header';
import { useAutoSync } from '@/hooks/useAutoSync';
import { useAuthStore } from '@/store/authStore';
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

export const Route = createRootRoute({
    component: RootComponent,
});
