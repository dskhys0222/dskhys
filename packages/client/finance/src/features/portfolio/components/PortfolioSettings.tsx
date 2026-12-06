import { useEffect, useRef, useState } from 'react';
import {
    exportToJSON,
    importFromJSON,
} from '@/features/portfolio/utils/storage';
import { useAuthStore } from '@/shared/authStore';
import {
    useCustomAggregationsStore,
    useMFDataStore,
    useSettingsStore,
    useStocksStore,
} from '../stores';
import { usePortfolioSyncStore } from '../stores/usePortfolioSyncStore';
import { ApiKeySettings } from './AccountSettings';
import { settingsStyles } from './settings.styles';

/**
 * ポートフォリオの設定（データ管理・マネーフォワード同期・サーバー同期）。
 * API URL とログインは画面上部の共通設定で行う。
 */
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
    const encryptionKey = useMFDataStore((state) => state.encryptionKey);
    const mfData = useMFDataStore((state) => state.mfData);
    const setEncryptionKey = useMFDataStore((state) => state.setEncryptionKey);
    const apiUrl = useAuthStore((state) => state.apiUrl);
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

    const isSyncing = usePortfolioSyncStore((state) => state.isSyncing);
    const lastSyncedAt = usePortfolioSyncStore((state) => state.lastSyncedAt);
    const syncError = usePortfolioSyncStore((state) => state.syncError);
    const hasConflict = usePortfolioSyncStore((state) => state.hasConflict);
    const push = usePortfolioSyncStore((state) => state.push);
    const resolveConflict = usePortfolioSyncStore(
        (state) => state.resolveConflict
    );

    const [mfEncryptionKey, setMfEncryptionKey] = useState(encryptionKey);

    useEffect(() => {
        setMfEncryptionKey(encryptionKey);
    }, [encryptionKey]);

    const handleExport = () => {
        try {
            const data = {
                stocks,
                settings,
                customAggregations,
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
                }>(json);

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
                'ポートフォリオのデータをすべて削除しますか？この操作は取り消せません。'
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
            setMessage({
                type: 'success',
                text: 'ポートフォリオのデータを削除しました。',
            });
        }
    };

    const handleSaveMFConfig = () => {
        setEncryptionKey(mfEncryptionKey);
        setMessage({
            type: 'success',
            text: 'ポートフォリオの暗号化キーを保存しました。',
        });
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
                    マネーフォワードからデータを取得するための設定を行います。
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

                <div className={settingsStyles.mfConfigForm}>
                    <div className={settingsStyles.mfConfigGroup}>
                        <label
                            htmlFor="mf-encryption-key"
                            className={settingsStyles.mfConfigLabel}
                        >
                            暗号化キー
                        </label>
                        <input
                            id="mf-encryption-key"
                            type="password"
                            value={mfEncryptionKey}
                            onChange={(e) => setMfEncryptionKey(e.target.value)}
                            placeholder="暗号化キーを入力"
                            className={settingsStyles.mfConfigInput}
                        />
                        <p className={settingsStyles.mfConfigNote}>
                            mf-scraper
                            の設定ファイルと同じ暗号化キーを入力してください。ポートフォリオのサーバー同期にも使います。
                        </p>
                    </div>

                    <div>
                        <button
                            type="button"
                            onClick={handleSaveMFConfig}
                            className={`${settingsStyles.button} ${settingsStyles.exportButton}`}
                        >
                            💾 設定を保存
                        </button>
                    </div>
                </div>

                {isAuthenticated && apiUrl && (
                    <ApiKeySettings apiUrl={apiUrl} />
                )}
            </div>

            {/* ポートフォリオ同期 */}
            <div className={settingsStyles.section}>
                <h3 className={settingsStyles.sectionTitle}>
                    ポートフォリオ同期
                </h3>
                <p className={settingsStyles.sectionDescription}>
                    サーバーとポートフォリオデータを同期します。
                </p>

                <div className={settingsStyles.info}>
                    <p>
                        <span className={settingsStyles.infoLabel}>
                            最終同期:
                        </span>{' '}
                        {lastSyncedAt
                            ? new Date(lastSyncedAt).toLocaleString()
                            : 'なし'}
                    </p>
                    <p>
                        <span className={settingsStyles.infoLabel}>状態:</span>{' '}
                        {isSyncing
                            ? '同期中...'
                            : syncError
                              ? 'エラー'
                              : lastSyncedAt
                                ? '同期済み'
                                : '未同期'}
                    </p>
                </div>

                <div className={settingsStyles.buttonGroup}>
                    <button
                        type="button"
                        onClick={push}
                        disabled={
                            isSyncing || !isAuthenticated || !encryptionKey
                        }
                        className={`${settingsStyles.button} ${settingsStyles.exportButton}`}
                    >
                        {isSyncing ? '同期中...' : '🔄 今すぐ同期'}
                    </button>
                </div>

                {syncError && (
                    <div className={settingsStyles.errorMessage}>
                        {syncError}
                    </div>
                )}

                {hasConflict && (
                    <div className={settingsStyles.conflictBox}>
                        <p className={settingsStyles.conflictMessage}>
                            サーバーとローカルのデータが競合しています
                        </p>
                        <div className={settingsStyles.conflictButtonGroup}>
                            <button
                                type="button"
                                onClick={() => resolveConflict('local')}
                                className={settingsStyles.conflictLocalButton}
                            >
                                ローカルを使用
                            </button>
                            <button
                                type="button"
                                onClick={() => resolveConflict('server')}
                                className={settingsStyles.conflictServerButton}
                            >
                                サーバーを使用
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* 危険な操作 */}
            <div className={settingsStyles.section}>
                <h3 className={settingsStyles.sectionTitle}>
                    ポートフォリオデータの削除
                </h3>
                <p className={settingsStyles.sectionDescription}>
                    このデバイスのポートフォリオデータをすべて削除します。この操作は取り消せません。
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
