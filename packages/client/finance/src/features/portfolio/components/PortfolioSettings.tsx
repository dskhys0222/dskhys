import { useRef, useState } from 'react';
import type { StockMapping } from '@/features/portfolio/types';
import {
    exportToJSON,
    importFromJSON,
} from '@/features/portfolio/utils/storage';
import { useSyncTriggerStore } from '@/features/sync/syncTriggerStore';
import { useAuthStore } from '@/shared/authStore';
import { useHasEncryptionKey } from '@/shared/encryptionKeyStore';
import {
    useCustomAggregationsStore,
    useMFDataStore,
    useSettingsStore,
    useStocksStore,
} from '../stores';
import { ApiKeySettings } from './AccountSettings';
import { settingsStyles } from './settings.styles';

/**
 * ポートフォリオの設定（データ管理・マネーフォワード同期）。
 * API URL・ログイン・サーバー同期は画面上部の共通設定で行う。
 */
const MAPPING_ACTIONS: ReadonlyArray<StockMapping['action']> = [
    'update',
    'skip',
    'new',
];

const isStockMapping = (value: unknown): value is StockMapping => {
    if (typeof value !== 'object' || value === null) return false;
    const m = value as Record<string, unknown>;
    return (
        typeof m.id === 'string' &&
        typeof m.mfStockId === 'string' &&
        (typeof m.stockId === 'string' || m.stockId === null) &&
        MAPPING_ACTIONS.includes(m.action as StockMapping['action']) &&
        typeof m.createdAt === 'string' &&
        typeof m.updatedAt === 'string'
    );
};

export function PortfolioSettings() {
    const stocks = useStocksStore((state) => state.stocks);
    const settings = useSettingsStore((state) => state.settings);
    const customAggregations = useCustomAggregationsStore(
        (state) => state.customAggregations
    );
    const [message, setMessage] = useState<{
        type: 'success' | 'error';
        text: string;
    } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // MF同期設定
    const hasEncryptionKey = useHasEncryptionKey();
    const mfData = useMFDataStore((state) => state.mfData);
    const mappings = useMFDataStore((state) => state.mappings);
    const apiUrl = useAuthStore((state) => state.apiUrl);
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const markChanged = useSyncTriggerStore((state) => state.markChanged);

    const handleExport = () => {
        try {
            const data = {
                stocks,
                settings,
                customAggregations,
                mappings,
                exportedAt: new Date().toISOString(),
                version: '1.0.0',
            };
            const json = exportToJSON(data);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `portfolio-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            setMessage({
                type: 'success',
                text: 'データをエクスポートしました。',
            });
        } catch (_error) {
            setMessage({
                type: 'error',
                text: 'エクスポートに失敗しました。',
            });
        }
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const json = e.target?.result as string;
                const data = importFromJSON<{
                    stocks: typeof stocks;
                    settings: typeof settings;
                    customAggregations: typeof customAggregations;
                    mappings?: unknown;
                }>(json);

                // 壊れたマッピングを読み込むと後の操作で落ちるので、何も変えずに失敗にする
                if (
                    data.mappings !== undefined &&
                    !(
                        Array.isArray(data.mappings) &&
                        data.mappings.every(isStockMapping)
                    )
                ) {
                    throw new Error('Invalid mappings');
                }

                if (data.stocks && Array.isArray(data.stocks)) {
                    useStocksStore.setState({ stocks: data.stocks });
                    useStocksStore.getState().saveStocks();
                }

                if (data.settings) {
                    useSettingsStore.setState({ settings: data.settings });
                    useSettingsStore.getState().saveSettings();
                }

                if (
                    data.customAggregations &&
                    Array.isArray(data.customAggregations)
                ) {
                    useCustomAggregationsStore.setState({
                        customAggregations: data.customAggregations,
                    });
                    useCustomAggregationsStore
                        .getState()
                        .saveCustomAggregations();
                }

                // マッピングを含まない旧形式のバックアップでは、今のマッピングを残す
                if (Array.isArray(data.mappings)) {
                    useMFDataStore.setState({ mappings: data.mappings });
                    useMFDataStore.getState().saveMappings();
                }

                markChanged();
                setMessage({
                    type: 'success',
                    text: `${data.stocks?.length || 0}件の銘柄データと${data.customAggregations?.length || 0}件のカスタム集計をインポートしました。`,
                });
            } catch (_error) {
                setMessage({
                    type: 'error',
                    text: 'インポートに失敗しました。ファイル形式を確認してください。',
                });
            }
        };
        reader.readAsText(file);

        // ファイル選択をリセット
        event.target.value = '';
    };

    const handleClearData = () => {
        if (
            confirm(
                'ポートフォリオのデータをすべて削除しますか？サーバーと同期している場合は、サーバーと他のデバイスからも削除されます。この操作は取り消せません。'
            )
        ) {
            useStocksStore.setState({ stocks: [] });
            useStocksStore.getState().saveStocks();
            useSettingsStore.setState({
                settings: {
                    version: '2.0.0',
                },
            });
            useSettingsStore.getState().saveSettings();
            useCustomAggregationsStore.setState({ customAggregations: [] });
            useCustomAggregationsStore.getState().saveCustomAggregations();
            useMFDataStore.setState({ mappings: [] });
            useMFDataStore.getState().saveMappings();
            markChanged();
            setMessage({
                type: 'success',
                text: 'ポートフォリオのデータを削除しました。',
            });
        }
    };

    return (
        <div className={settingsStyles.page}>
            <h2 className={settingsStyles.title}>ポートフォリオ</h2>

            {/* データ管理 */}
            <div className={settingsStyles.section}>
                <h3 className={settingsStyles.sectionTitle}>データ管理</h3>
                <p className={settingsStyles.sectionDescription}>
                    ポートフォリオデータのバックアップと復元ができます。
                </p>

                <div className={settingsStyles.buttonGroup}>
                    <button
                        type="button"
                        onClick={handleExport}
                        className={`${settingsStyles.button} ${settingsStyles.exportButton}`}
                    >
                        📤 エクスポート
                    </button>
                    <button
                        type="button"
                        onClick={handleImportClick}
                        className={`${settingsStyles.button} ${settingsStyles.importButton}`}
                    >
                        📥 インポート
                    </button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json"
                        onChange={handleImport}
                        className={settingsStyles.fileInput}
                    />
                </div>

                <div className={settingsStyles.info}>
                    <p>
                        <span className={settingsStyles.infoLabel}>
                            登録銘柄数:
                        </span>{' '}
                        {stocks.length}件
                    </p>
                    <p>
                        <span className={settingsStyles.infoLabel}>
                            カスタム集計数:
                        </span>{' '}
                        {customAggregations.length}個
                    </p>
                </div>

                {message && (
                    <div
                        className={
                            message.type === 'success'
                                ? settingsStyles.successMessage
                                : settingsStyles.errorMessage
                        }
                    >
                        {message.text}
                    </div>
                )}
            </div>

            {/* マネーフォワード同期設定 */}
            <div className={settingsStyles.section}>
                <h3 className={settingsStyles.sectionTitle}>
                    マネーフォワード同期
                </h3>
                <p className={settingsStyles.sectionDescription}>
                    マネーフォワードからデータを取得するための設定を行います。暗号化キーは画面上部の共通設定のものを使います。
                </p>

                {/* 最終更新情報 */}
                {mfData && (
                    <div className={settingsStyles.mfDataInfo}>
                        <p className={settingsStyles.mfDataInfoPrimary}>
                            <strong>最終更新:</strong>{' '}
                            {new Date(mfData.scrapedAt).toLocaleString()}
                        </p>
                        <p className={settingsStyles.mfDataInfoSecondary}>
                            <strong>登録銘柄数:</strong> {mfData.stocks.length}
                        </p>
                    </div>
                )}

                {!hasEncryptionKey && (
                    <p className={settingsStyles.mfConfigNote}>
                        画面上部の共通設定で暗号化キーを設定してください。mf-scraper
                        の設定ファイルにも同じキーを設定します。
                    </p>
                )}

                {isAuthenticated && apiUrl && (
                    <ApiKeySettings apiUrl={apiUrl} />
                )}
            </div>

            {/* 危険な操作 */}
            <div className={settingsStyles.section}>
                <h3 className={settingsStyles.sectionTitle}>
                    ポートフォリオデータの削除
                </h3>
                <p className={settingsStyles.sectionDescription}>
                    ポートフォリオデータをすべて削除します。サーバーと同期している場合は、サーバーと他のデバイスからも削除されます。この操作は取り消せません。
                </p>

                <div className={settingsStyles.buttonGroup}>
                    <button
                        type="button"
                        onClick={handleClearData}
                        className={`${settingsStyles.button} ${settingsStyles.dangerButton}`}
                    >
                        🗑️ ポートフォリオデータを削除
                    </button>
                </div>
            </div>
        </div>
    );
}
