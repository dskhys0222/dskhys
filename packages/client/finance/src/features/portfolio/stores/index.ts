import { create } from 'zustand';
import type {
    AppSettings,
    CustomAggregation,
    EncryptedPortfolioResponse,
    MFPortfolioData,
    Stock,
    StockMapping,
} from '@/features/portfolio/types';
import { createInitialMappings } from '@/features/portfolio/utils/mf-mapping';
import {
    loadFromLocalStorage,
    saveToLocalStorage,
} from '@/features/portfolio/utils/storage';
import { useSyncTriggerStore } from '@/features/sync/syncTriggerStore';
import { apiFetch } from '@/shared/api';
import { useAuthStore } from '@/shared/authStore';
import { decryptJson } from '@/shared/crypto';
import { getUsableEncryptionKey } from '@/shared/encryptionKeyStore';
import { moveItem } from '@/shared/reorder';

const STORAGE_KEY = 'portfolio-stocks';

interface StocksStore {
    stocks: Stock[];
    addStock: (stock: Omit<Stock, 'id' | 'createdAt' | 'updatedAt'>) => void;
    updateStock: (id: string, updates: Partial<Stock>) => void;
    deleteStock: (id: string) => void;
    /** activeId の銘柄を overId の銘柄の位置へ移す（手動の並び順） */
    reorderStocks: (activeId: string, overId: string) => void;
    loadStocks: () => void;
    saveStocks: () => void;
}

export const useStocksStore = create<StocksStore>((set, get) => ({
    stocks: [],

    addStock: (stock) => {
        const newStock: Stock = {
            ...stock,
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        set((state) => ({
            stocks: [...state.stocks, newStock],
        }));

        useSyncTriggerStore.getState().markChanged();
        get().saveStocks();
    },

    updateStock: (id, updates) => {
        const updatedStocks = get().stocks.map((stock) =>
            stock.id === id
                ? {
                      ...stock,
                      ...updates,
                      updatedAt: new Date().toISOString(),
                  }
                : stock
        );

        set({ stocks: updatedStocks });

        useSyncTriggerStore.getState().markChanged();
        saveToLocalStorage(STORAGE_KEY, updatedStocks);
    },

    deleteStock: (id) => {
        set((state) => ({
            stocks: state.stocks.filter((stock) => stock.id !== id),
        }));

        useSyncTriggerStore.getState().markChanged();
        get().saveStocks();
    },

    reorderStocks: (activeId, overId) => {
        set((state) => ({
            stocks: moveItem(state.stocks, activeId, overId),
        }));

        useSyncTriggerStore.getState().markChanged();
        get().saveStocks();
    },

    loadStocks: () => {
        const stocks = loadFromLocalStorage<Stock[]>(STORAGE_KEY, []);
        set({ stocks });
    },

    saveStocks: () => {
        const stocks = get().stocks;
        saveToLocalStorage(STORAGE_KEY, stocks);
    },
}));

const SETTINGS_STORAGE_KEY = 'portfolio-settings';

const defaultSettings: AppSettings = {
    version: '2.0.0',
};

interface SettingsStore {
    settings: AppSettings;
    loadSettings: () => void;
    saveSettings: () => void;
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
    settings: defaultSettings,

    loadSettings: () => {
        const settings = loadFromLocalStorage<AppSettings>(
            SETTINGS_STORAGE_KEY,
            defaultSettings
        );
        set({ settings });
    },

    saveSettings: () => {
        saveToLocalStorage(SETTINGS_STORAGE_KEY, get().settings);
    },
}));

// カスタム集計ストア
const CUSTOM_AGGREGATIONS_STORAGE_KEY = 'portfolio-custom-aggregations';

interface CustomAggregationsStore {
    customAggregations: CustomAggregation[];
    addCustomAggregation: (
        aggregation: Omit<CustomAggregation, 'id' | 'createdAt' | 'updatedAt'>
    ) => void;
    updateCustomAggregation: (
        id: string,
        updates: Partial<Omit<CustomAggregation, 'id' | 'createdAt'>>
    ) => void;
    deleteCustomAggregation: (id: string) => void;
    /** activeId の集計を overId の集計の位置へ移す */
    reorderCustomAggregations: (activeId: string, overId: string) => void;
    loadCustomAggregations: () => void;
    saveCustomAggregations: () => void;
}

export const useCustomAggregationsStore = create<CustomAggregationsStore>(
    (set, get) => ({
        customAggregations: [],

        addCustomAggregation: (aggregation) => {
            const newAggregation: CustomAggregation = {
                ...aggregation,
                id: crypto.randomUUID(),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };

            set((state) => ({
                customAggregations: [
                    ...state.customAggregations,
                    newAggregation,
                ],
            }));

            useSyncTriggerStore.getState().markChanged();
            get().saveCustomAggregations();
        },

        updateCustomAggregation: (id, updates) => {
            const updatedAggregations = get().customAggregations.map(
                (aggregation) =>
                    aggregation.id === id
                        ? {
                              ...aggregation,
                              ...updates,
                              updatedAt: new Date().toISOString(),
                          }
                        : aggregation
            );

            set({ customAggregations: updatedAggregations });
            useSyncTriggerStore.getState().markChanged();
            get().saveCustomAggregations();
        },

        deleteCustomAggregation: (id) => {
            set((state) => ({
                customAggregations: state.customAggregations.filter(
                    (a) => a.id !== id
                ),
            }));

            useSyncTriggerStore.getState().markChanged();
            get().saveCustomAggregations();
        },

        reorderCustomAggregations: (activeId, overId) => {
            set((state) => ({
                customAggregations: moveItem(
                    state.customAggregations,
                    activeId,
                    overId
                ),
            }));

            useSyncTriggerStore.getState().markChanged();
            get().saveCustomAggregations();
        },

        loadCustomAggregations: () => {
            const customAggregations = loadFromLocalStorage<
                CustomAggregation[]
            >(CUSTOM_AGGREGATIONS_STORAGE_KEY, []);
            set({ customAggregations });
        },

        saveCustomAggregations: () => {
            const customAggregations = get().customAggregations;
            saveToLocalStorage(
                CUSTOM_AGGREGATIONS_STORAGE_KEY,
                customAggregations
            );
        },
    })
);

// マネーフォワードデータストア
const MF_MAPPINGS_STORAGE_KEY = 'portfolio-mf-mappings';

interface MFDataStore {
    /** マネーフォワードから取得したポートフォリオデータ（復号済み） */
    mfData: MFPortfolioData | null;
    /** 読み込み中フラグ */
    isLoading: boolean;
    /** エラーメッセージ */
    error: string | null;
    /** MF銘柄とポートフォリオ銘柄のマッピング */
    mappings: StockMapping[];

    /** APIから暗号化データを取得して復号 */
    fetchAndDecrypt: () => Promise<void>;
    /** データをクリア */
    clearMFData: () => void;
    /** マッピングを読み込み */
    loadMappings: () => void;
    /** マッピングを保存 */
    saveMappings: () => void;
    /** 個別のマッピングを更新 */
    updateMapping: (
        mappingId: string,
        updates: Partial<Pick<StockMapping, 'stockId' | 'action'>>
    ) => void;
    /** MFデータから初期マッピングを生成 */
    generateMappings: (stocks: Stock[]) => void;
    /** マッピングに基づいて銘柄を更新 */
    applySync: (updateStock: (id: string, updates: Partial<Stock>) => void) => {
        updatedCount: number;
        skippedCount: number;
    };
}

export const useMFDataStore = create<MFDataStore>((set, get) => ({
    mfData: null,
    isLoading: false,
    error: null,
    mappings: [],

    fetchAndDecrypt: async () => {
        const encryptionKey = getUsableEncryptionKey();
        const { apiUrl } = useAuthStore.getState();

        if (!encryptionKey) {
            set({ error: '暗号化キーが設定されていません' });
            return;
        }

        set({ isLoading: true, error: null });

        try {
            if (!apiUrl) {
                throw new Error('APIのURLが設定されていません');
            }
            const response = await apiFetch(
                `${apiUrl}/api/portfolio/encrypted`
            );

            if (response.status === 401) {
                set({ mfData: null });
                throw new Error(
                    'ログインの有効期限が切れました。再度ログインしてください。'
                );
            }

            if (!response.ok) {
                if (response.status === 404) {
                    set({
                        mfData: null,
                        error: 'マネーフォワードデータが見つかりません',
                    });
                    return;
                }
                throw new Error(`API error: ${response.status}`);
            }

            const encryptedData: EncryptedPortfolioResponse =
                await response.json();

            const decryptedData = await decryptJson<MFPortfolioData>(
                encryptedData,
                encryptionKey
            );

            set({ mfData: decryptedData, error: null });
        } catch (e) {
            const errorMessage =
                e instanceof Error ? e.message : '復号に失敗しました';
            set({ error: errorMessage });
        } finally {
            set({ isLoading: false });
        }
    },

    clearMFData: () => {
        set({ mfData: null, error: null });
    },

    loadMappings: () => {
        const mappings = loadFromLocalStorage<StockMapping[]>(
            MF_MAPPINGS_STORAGE_KEY,
            []
        );
        set({ mappings });
    },

    saveMappings: () => {
        saveToLocalStorage(MF_MAPPINGS_STORAGE_KEY, get().mappings);
    },

    updateMapping: (mappingId, updates) => {
        const updatedMappings = get().mappings.map((mapping) =>
            mapping.id === mappingId
                ? {
                      ...mapping,
                      ...updates,
                      updatedAt: new Date().toISOString(),
                  }
                : mapping
        );
        set({ mappings: updatedMappings });
        useSyncTriggerStore.getState().markChanged();
        saveToLocalStorage(MF_MAPPINGS_STORAGE_KEY, updatedMappings);
    },

    generateMappings: (stocks: Stock[]) => {
        const { mfData, mappings: existingMappings } = get();
        if (!mfData) return;

        const newMappings = createInitialMappings(
            mfData.stocks,
            stocks,
            existingMappings
        );
        set({ mappings: newMappings });
        useSyncTriggerStore.getState().markChanged();
        saveToLocalStorage(MF_MAPPINGS_STORAGE_KEY, newMappings);
    },

    applySync: (updateStock) => {
        const { mfData } = get();
        if (!mfData) {
            return { updatedCount: 0, skippedCount: 0 };
        }

        // useStocksStore から現在の stocks を取得
        const stocks = useStocksStore.getState().stocks;

        let updatedCount = 0;
        let addedCount = 0;
        let deletedCount = 0;

        // 1. MFに存在しない、且つ source='mf' の銘柄を削除
        const mfStockIds = mfData.stocks.map((s) => s.id);
        const mfStocksToDelete = stocks.filter(
            (stock: Stock) =>
                stock.source === 'mf' && !mfStockIds.includes(stock.id)
        );

        for (const stock of mfStocksToDelete) {
            useStocksStore.getState().deleteStock(stock.id);
            deletedCount++;
        }

        // 2. MFの銘柄に対して、ポートフォリオで既存の mf 銘柄を更新
        // またはなければ新規追加
        for (const mfStock of mfData.stocks) {
            const existingStock = stocks.find(
                (s: Stock) => s.id === mfStock.id && s.source === 'mf'
            );

            if (existingStock) {
                // 既存の MF 銘柄を更新
                // ティッカーと属性は既に設定されていれば保持する
                updateStock(existingStock.id, {
                    name: mfStock.name,
                    value: mfStock.value,
                    units: mfStock.units,
                    currentPrice: mfStock.currentPrice,
                    averageCost: mfStock.averageCost,
                    dayChange: mfStock.dayChange,
                    // ティッカーは上書きしない
                });
                updatedCount++;
            } else {
                // 新規追加
                // MFStockのIDをそのまま使用して、既存の mf 銘柄を正しく認識できるようにする
                const newStock: Stock = {
                    id: mfStock.id,
                    source: 'mf',
                    name: mfStock.name,
                    ticker: '', // ティッカーはMFから取得できないため空
                    value: mfStock.value,
                    units: mfStock.units,
                    currentPrice: mfStock.currentPrice,
                    averageCost: mfStock.averageCost,
                    dayChange: mfStock.dayChange,
                    note: 'MoneyForwardから自動取得',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                };

                const currentStocks = useStocksStore.getState().stocks;
                useStocksStore.setState({
                    stocks: [...currentStocks, newStock],
                });
                useSyncTriggerStore.getState().markChanged();
                useStocksStore.getState().saveStocks();
                addedCount++;
            }
        }

        return {
            updatedCount: updatedCount + deletedCount + addedCount,
            skippedCount: 0,
        };
    },
}));
