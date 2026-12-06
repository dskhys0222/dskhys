import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import { StorageMigrationError } from './components/StorageMigrationError';
import { migrateLegacyAmountKeys } from './features/budget/storage';
import { useBudgetStore } from './features/budget/store/budgetStore';
import {
    useCustomAggregationsStore,
    useMFDataStore,
    useSettingsStore,
    useStocksStore,
} from './features/portfolio/stores';
import { routeTree } from './routeTree.gen';

// 予算の残高を旧形式のキー（項目名そのもの）から budget:amount:<項目名> に移す（端末ごとに一度だけ）。
// 書き込みに失敗したら通常の画面は出さない（新しいキーにない残高を 0 として表示・編集してしまうため）
let migrationFailed = false;
try {
    migrateLegacyAmountKeys(
        useBudgetStore.getState().items.map((item) => item.name)
    );
} catch (error) {
    migrationFailed = true;
    console.error('Failed to migrate budget amount keys:', error);
}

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

// Render the app
const rootElement = document.getElementById('app');
if (rootElement && !rootElement.innerHTML) {
    const root = ReactDOM.createRoot(rootElement);
    root.render(
        <StrictMode>
            {migrationFailed ? (
                <StorageMigrationError />
            ) : (
                <RouterProvider router={router} />
            )}
        </StrictMode>
    );
}
