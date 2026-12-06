import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { apiFetch } from '@/shared/api';
import { useAuthStore } from '@/shared/authStore';
import {
    decryptJson,
    type EncryptedPayload,
    encryptData,
} from '@/shared/crypto';
import { getUsableEncryptionKey } from '@/shared/encryptionKeyStore';
import {
    type LegacyBudgetSnapshot,
    type LegacyPortfolioSnapshot,
    mergeLegacyIntoLocal,
} from './legacy';
import {
    applySnapshot,
    collectSnapshot,
    type FinanceSnapshot,
    isSameContent,
    isSnapshotEmpty,
    normalizeBudget,
    normalizePortfolio,
} from './snapshot';
import { useSyncTriggerStore } from './syncTriggerStore';

const SNAPSHOT_PATH = '/api/finance/snapshot';
const LEGACY_BUDGET_PATH = '/api/budget/snapshot';
const LEGACY_PORTFOLIO_PATH = '/api/portfolio/snapshot';

const SESSION_EXPIRED_MESSAGE =
    'ログインの有効期限が切れました。再度ログインしてください。';

interface ServerSnapshot {
    snapshot: FinanceSnapshot;
    revision: number;
}

interface Context {
    apiUrl: string;
    encryptionKey: string;
}

interface FinanceSyncState {
    isSyncing: boolean;
    lastSyncedAt: string | null;
    /** サーバーのデータを取り込んだ時刻（画面に localStorage を読み直させるきっかけ） */
    lastPullAt: string | null;
    syncError: string | null;
    /** このデバイスが最後に取得・保存したサーバーのリビジョン */
    revision: number | null;
    hasConflict: boolean;
    serverSnapshot: ServerSnapshot | null;
    /** 同期中に要求された push（終わったらもう一度送る） */
    pushQueued: boolean;

    /** サーバーと同期する（新しければ取り込み、未送信の変更があれば送る） */
    sync: () => Promise<void>;
    /** 未送信の変更をサーバーに送る */
    push: () => Promise<void>;
    /** サーバーのデータでこのデバイスを上書きする */
    restoreFromServer: () => Promise<void>;
    resolveConflict: (strategy: 'local' | 'server') => Promise<void>;
    clearError: () => void;
}

class SyncError extends Error {}

const normalizeSnapshot = (raw: Partial<FinanceSnapshot>): FinanceSnapshot => ({
    version: 2,
    budget: normalizeBudget(raw.budget),
    portfolio: normalizePortfolio(raw.portfolio),
    exportedAt: raw.exportedAt ?? new Date(0).toISOString(),
});

const isEncryptedPayload = (value: unknown): value is EncryptedPayload => {
    if (!value || typeof value !== 'object') return false;
    const record = value as Record<string, unknown>;
    return (
        typeof record.iv === 'string' &&
        typeof record.data === 'string' &&
        typeof record.tag === 'string'
    );
};

const request = async (
    { apiUrl }: Context,
    path: string,
    init?: RequestInit
): Promise<Response> => {
    const response = await apiFetch(`${apiUrl}${path}`, init);
    if (response.status === 401) {
        throw new SyncError(SESSION_EXPIRED_MESSAGE);
    }
    return response;
};

const decryptServerSnapshot = async (
    body: unknown,
    encryptionKey: string
): Promise<ServerSnapshot | null> => {
    if (!isEncryptedPayload(body)) return null;
    const revision = (body as { revision?: unknown }).revision;
    if (typeof revision !== 'number') return null;
    try {
        const raw = await decryptJson<Partial<FinanceSnapshot>>(
            body,
            encryptionKey
        );
        return { snapshot: normalizeSnapshot(raw), revision };
    } catch {
        throw new SyncError(
            'サーバーのデータを復号できませんでした。暗号化キーが他のデバイスと同じか確認してください。'
        );
    }
};

const fetchServerSnapshot = async (
    ctx: Context
): Promise<ServerSnapshot | null> => {
    const response = await request(ctx, SNAPSHOT_PATH);
    if (response.status === 404) return null;
    if (!response.ok) {
        throw new SyncError(`サーバーエラー: ${response.status}`);
    }
    const snapshot = await decryptServerSnapshot(
        await response.json(),
        ctx.encryptionKey
    );
    if (!snapshot) {
        throw new SyncError('サーバーのデータ形式が正しくありません');
    }
    return snapshot;
};

/** 旧形式（家計簿・ポートフォリオ別々）のスナップショットを取得する。なければ null */
const fetchLegacySnapshot = async <T>(
    ctx: Context,
    path: string
): Promise<T | null> => {
    try {
        const response = await request(ctx, path);
        if (!response.ok) return null;
        const body = (await response.json()) as unknown;
        if (!isEncryptedPayload(body)) return null;
        return await decryptJson<T>(body, ctx.encryptionKey);
    } catch (e) {
        if (e instanceof SyncError) throw e;
        return null;
    }
};

const getContext = (): Context => {
    const encryptionKey = getUsableEncryptionKey();
    const { apiUrl, isAuthenticated } = useAuthStore.getState();
    if (!encryptionKey) throw new SyncError('暗号化キーが設定されていません');
    if (!isAuthenticated) throw new SyncError('認証されていません');
    if (!apiUrl) throw new SyncError('APIのURLが設定されていません');
    return { apiUrl, encryptionKey };
};

const toMessage = (e: unknown, fallback: string) =>
    e instanceof SyncError
        ? e.message
        : e instanceof Error
          ? e.message
          : fallback;

export const useFinanceSyncStore = create<FinanceSyncState>()(
    persist(
        (set, get) => {
            /** サーバーのデータを取り込む */
            const adopt = ({ snapshot, revision }: ServerSnapshot) => {
                applySnapshot(snapshot);
                useSyncTriggerStore.getState().markClean();
                const now = new Date().toISOString();
                set({
                    revision,
                    hasConflict: false,
                    serverSnapshot: null,
                    lastSyncedAt: now,
                    lastPullAt: now,
                });
            };

            const enterConflict = (server: ServerSnapshot | null) => {
                set({ hasConflict: true, serverSnapshot: server });
            };

            /** このデバイスのデータを baseRevision を前提にサーバーへ保存する */
            const upload = async (
                ctx: Context,
                baseRevision: number | null
            ) => {
                const version = useSyncTriggerStore.getState().dataVersion;
                const encrypted = await encryptData(
                    JSON.stringify(collectSnapshot()),
                    ctx.encryptionKey
                );
                const response = await request(ctx, SNAPSHOT_PATH, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ ...encrypted, baseRevision }),
                });

                if (response.status === 409) {
                    const body = await response.json().catch(() => null);
                    enterConflict(
                        await decryptServerSnapshot(body, ctx.encryptionKey)
                    );
                    return;
                }
                if (!response.ok) {
                    throw new SyncError(`サーバーエラー: ${response.status}`);
                }

                const body = (await response.json()) as { revision?: number };
                useSyncTriggerStore.getState().markSynced(version);
                set({
                    revision: body.revision ?? null,
                    hasConflict: false,
                    serverSnapshot: null,
                    lastSyncedAt: new Date().toISOString(),
                });
            };

            /** 旧形式からの初回移行。ローカルの空の部分を旧サーバーデータで埋めてから保存する */
            const migrateAndUpload = async (ctx: Context) => {
                const [budget, portfolio] = await Promise.all([
                    fetchLegacySnapshot<LegacyBudgetSnapshot>(
                        ctx,
                        LEGACY_BUDGET_PATH
                    ),
                    fetchLegacySnapshot<LegacyPortfolioSnapshot>(
                        ctx,
                        LEGACY_PORTFOLIO_PATH
                    ),
                ]);
                const local = collectSnapshot();
                const merged = mergeLegacyIntoLocal(local, {
                    budget,
                    portfolio,
                });
                if (!isSameContent(merged, local)) {
                    applySnapshot(merged);
                    set({ lastPullAt: new Date().toISOString() });
                }
                await upload(ctx, null);
            };

            /** isSyncing の間に重ならないよう実行する */
            const run = async (
                task: (ctx: Context) => Promise<void>,
                fallback: string
            ) => {
                if (get().isSyncing) return;
                set({ isSyncing: true, syncError: null });
                try {
                    await task(getContext());
                } catch (e) {
                    set({ syncError: toMessage(e, fallback) });
                } finally {
                    set({ isSyncing: false });
                }
                if (get().pushQueued) {
                    set({ pushQueued: false });
                    await get().push();
                }
            };

            return {
                isSyncing: false,
                lastSyncedAt: null,
                lastPullAt: null,
                syncError: null,
                revision: null,
                hasConflict: false,
                serverSnapshot: null,
                pushQueued: false,

                sync: () =>
                    run(async (ctx) => {
                        if (get().hasConflict) return;
                        const server = await fetchServerSnapshot(ctx);
                        const { dirty } = useSyncTriggerStore.getState();

                        if (!server) {
                            await migrateAndUpload(ctx);
                            return;
                        }

                        const { revision } = get();
                        if (server.revision === revision) {
                            if (dirty) await upload(ctx, revision);
                            return;
                        }

                        const local = collectSnapshot();
                        if (isSameContent(local, server.snapshot)) {
                            useSyncTriggerStore.getState().markClean();
                            set({
                                revision: server.revision,
                                lastSyncedAt: new Date().toISOString(),
                            });
                            return;
                        }

                        // 未送信の変更がない（またはローカルが空）ならサーバーを取り込む。
                        // 一度も同期したことがないデバイスのデータは未送信の変更として扱う。
                        const hasLocalChanges =
                            dirty ||
                            (revision === null && !isSnapshotEmpty(local));
                        if (!hasLocalChanges || isSnapshotEmpty(local)) {
                            adopt(server);
                            return;
                        }
                        enterConflict(server);
                    }, '同期に失敗しました'),

                push: async () => {
                    if (get().isSyncing) {
                        set({ pushQueued: true });
                        return;
                    }
                    await run(async (ctx) => {
                        if (get().hasConflict) return;
                        await upload(ctx, get().revision);
                    }, 'アップロードに失敗しました');
                },

                restoreFromServer: () =>
                    run(async (ctx) => {
                        const server = await fetchServerSnapshot(ctx);
                        if (!server) {
                            throw new SyncError(
                                'サーバーにデータが見つかりません'
                            );
                        }
                        adopt(server);
                    }, '復元に失敗しました'),

                resolveConflict: async (strategy) => {
                    const { serverSnapshot } = get();
                    if (strategy === 'server') {
                        if (serverSnapshot) {
                            adopt(serverSnapshot);
                        } else {
                            set({ hasConflict: false });
                            await get().restoreFromServer();
                        }
                        return;
                    }
                    // ローカルを優先: サーバーの最新リビジョンを前提に上書き保存する
                    set({ hasConflict: false, serverSnapshot: null });
                    await run(
                        (ctx) => upload(ctx, serverSnapshot?.revision ?? null),
                        'アップロードに失敗しました'
                    );
                },

                clearError: () => set({ syncError: null }),
            };
        },
        {
            name: 'finance-sync',
            partialize: (state) => ({
                lastSyncedAt: state.lastSyncedAt,
                revision: state.revision,
            }),
        }
    )
);
