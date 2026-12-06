import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import { migrateLegacyAmountKeys } from './features/budget/storage';
import { useBudgetStore } from './features/budget/store/budgetStore';
import {
    useCustomAggregationsStore,
    useMFDataStore,
    useSettingsStore,
    useStocksStore,
} from './features/portfolio/stores';
import { routeTree } from './routeTree.gen';

// 予算の残高を旧形式のキー（項目名そのもの）から budget:amount:<項目名> に移す（端末ごとに一度だけ）
try {
    migrateLegacyAmountKeys(
        useBudgetStore.getState().items.map((item) => item.name)
    );
} catch (error) {
    // localStorage が使えない環境では移行しない（次回起動時にやり直す）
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
            <RouterProvider router={router} />
        </StrictMode>
    );
}
