import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import { StorageMigrationError } from './components/StorageMigrationError';
import { migrateLegacyAmountKeysExclusively } from './features/budget/storage';
import { useBudgetStore } from './features/budget/store/budgetStore';
import {
    useCustomAggregationsStore,
    useMFDataStore,
    useSettingsStore,
    useStocksStore,
} from './features/portfolio/stores';
import { routeTree } from './routeTree.gen';
import { initAppUpdate } from './shared/appUpdate';
import { initTheme } from './shared/theme';

// ライト・ダークの設定を反映する（端末の設定の変化にも追従する）
initTheme();

// 新しい版を取り込んだら、ヘッダーに「更新」ボタンを出す
initAppUpdate();

// ポートフォリオのストアを localStorage から初期化
useStocksStore.getState().loadStocks();
useSettingsStore.getState().loadSettings();
useCustomAggregationsStore.getState().loadCustomAggregations();
useMFDataStore.getState().loadMappings();

// Create a new router instance
const router = createRouter({
    routeTree,
    context: {},
    defaultPreload: 'intent',
    scrollRestoration: true,
    defaultStructuralSharing: true,
    defaultPreloadStaleTime: 0,
});

// Register the router instance for type safety
declare module '@tanstack/react-router' {
    interface Register {
        router: typeof router;
    }
}

/**
 * 予算の残高を旧形式のキー（項目名そのもの）から budget:amount:<項目名> に移す（端末ごとに一度だけ）。
 * ほかのタブと同時に走らないよう排他にし、終わるまで画面を出さない。
 * 書き込みに失敗したら通常の画面は出さない（新しいキーにない残高を 0 として表示・編集してしまうため）
 */
async function migrateBudgetAmountKeys(): Promise<boolean> {
    try {
        await migrateLegacyAmountKeysExclusively(() =>
            useBudgetStore.getState().items.map((item) => item.name)
        );
        return true;
    } catch (error) {
        console.error('Failed to migrate budget amount keys:', error);
        return false;
    }
}

// Render the app
const rootElement = document.getElementById('app');
if (rootElement && !rootElement.innerHTML) {
    const root = ReactDOM.createRoot(rootElement);
    void migrateBudgetAmountKeys().then((migrated) => {
        root.render(
            <StrictMode>
                {migrated ? (
                    <RouterProvider router={router} />
                ) : (
                    <StorageMigrationError />
                )}
            </StrictMode>
        );
    });
}
