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
const REVISION_PATH = '/api/finance/snapshot/revision';
const LEGACY_BUDGET_PATH = '/api/budget/snapshot';
const LEGACY_PORTFOLIO_PATH = '/api/portfolio/snapshot';

const SESSION_EXPIRED_MESSAGE =
    'ログインの有効期限が切れました。再度ログインしてください。';

interface LegacySnapshots {
    budget: LegacyBudgetSnapshot | null;
    portfolio: LegacyPortfolioSnapshot | null;
}

export interface ServerSnapshot {
    snapshot: FinanceSnapshot;
    /** null は旧形式から移行する候補（サーバーにまだ新形式がない） */
    revision: number | null;
    /** 旧形式から移行する候補のときの旧データ（選んだ時点のローカルに補完し直すため） */
    legacy?: LegacySnapshots;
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
    /** revision を取得・保存したときの API URL（URL を変えたらリビジョンは使わない） */
    revisionApiUrl: string | null;
    hasConflict: boolean;
    serverSnapshot: ServerSnapshot | null;
    /** 競合を検出したときの API URL（URL を変えたら競合を判定し直す） */
    conflictApiUrl: string | null;
    /** 同期中に要求された push（終わったらもう一度送る） */
    pushQueued: boolean;
    /** 同期中に要求された sync（終わったらもう一度同期する） */
    syncQueued: boolean;

    /** サーバーと同期する（新しければ取り込み、未送信の変更があれば送る） */
    sync: () => Promise<void>;
    /** 未送信の変更をサーバーに送る */
    push: () => Promise<void>;
    /**
     * サーバーのリビジョンだけを軽く確かめ、変わっていれば（または未送信の変更があれば）同期する。
     * 定期的な確認用。確認自体の失敗（オフラインなど）はエラーにしない
     */
    checkForUpdates: () => Promise<void>;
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

/**
 * 旧形式（家計簿・ポートフォリオ別々）のスナップショットを取得する。
 * null を返すのはサーバーにないと確認できた（404）ときだけ。読めなかったときは移行を止めるため例外にする。
 */
const fetchLegacySnapshot = async <T>(
    ctx: Context,
    path: string
): Promise<T | null> => {
    const response = await request(ctx, path);
    if (response.status === 404) return null;
    if (!response.ok) {
        throw new SyncError(
            `旧形式のデータを取得できませんでした（サーバーエラー: ${response.status}）`
        );
    }
    const body = (await response.json().catch(() => null)) as unknown;
    if (!isEncryptedPayload(body)) {
        throw new SyncError('旧形式のデータ形式が正しくありません');
    }
    let decrypted: unknown;
    try {
        decrypted = await decryptJson<unknown>(body, ctx.encryptionKey);
    } catch {
        throw new SyncError(
            '旧形式のデータを復号できませんでした。暗号化キーが他のデバイスと同じか確認してください。'
        );
    }
    if (
        !decrypted ||
        typeof decrypted !== 'object' ||
        Array.isArray(decrypted)
    ) {
        throw new SyncError('旧形式のデータ形式が正しくありません');
    }
    return decrypted as T;
};

/**
 * サーバーのリビジョンを取得する。null はサーバーにまだスナップショットがないとき。
 * 取得できなかったときは undefined
 */
const fetchServerRevision = async (
    ctx: Context
): Promise<number | null | undefined> => {
    const response = await request(ctx, REVISION_PATH);
    if (response.status === 404) return null;
    if (!response.ok) return undefined;
    const body = (await response.json().catch(() => null)) as {
        revision?: unknown;
    } | null;
    return typeof body?.revision === 'number' ? body.revision : undefined;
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

/** リビジョンを、それを取得・保存した API URL と一緒に記録する */
const revisionState = (revision: number | null, apiUrl: string) => ({
    revision,
    revisionApiUrl: revision === null ? null : apiUrl,
});

export const useFinanceSyncStore = create<FinanceSyncState>()(
    persist(
        (set, get) => {
            /** この API URL に対して有効なリビジョン（別のサーバーのものなら null） */
            const currentRevision = (ctx: Context) => {
                const { revision, revisionApiUrl } = get();
                return revisionApiUrl === ctx.apiUrl ? revision : null;
            };

            /** サーバーのデータを取り込む */
            const adopt = (
                ctx: Context,
                { snapshot, revision }: ServerSnapshot
            ) => {
                applySnapshot(snapshot);
                useSyncTriggerStore.getState().markClean();
                const now = new Date().toISOString();
                set({
                    ...revisionState(revision, ctx.apiUrl),
                    hasConflict: false,
                    serverSnapshot: null,
                    lastSyncedAt: now,
                    lastPullAt: now,
                });
            };

            const enterConflict = (
                ctx: Context,
                server: ServerSnapshot | null
            ) => {
                set({
                    hasConflict: true,
                    serverSnapshot: server,
                    conflictApiUrl: ctx.apiUrl,
                });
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
                        ctx,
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
                    ...revisionState(body.revision ?? null, ctx.apiUrl),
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
                    // 未送信の変更（全件削除を含む）があるなら、旧データで勝手に埋めずに選ばせる
                    if (useSyncTriggerStore.getState().dirty) {
                        enterConflict(ctx, {
                            snapshot: merged,
                            revision: null,
                            legacy: { budget, portfolio },
                        });
                        return;
                    }
                    applySnapshot(merged);
                    set({ lastPullAt: new Date().toISOString() });
                }
                await upload(ctx, null);
            };

            /**
             * 旧形式からの移行で「旧データで埋める」を選んだとき。
             * 選んだ時点のローカルの空の部分だけを旧データで埋め、新形式で保存する。
             * 未送信の状態は保存に成功するまで解除しない。
             */
            const fillFromLegacy = async (
                ctx: Context,
                legacy: LegacySnapshots
            ) => {
                const local = collectSnapshot();
                const merged = mergeLegacyIntoLocal(local, legacy);
                set({ hasConflict: false, serverSnapshot: null });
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
                // sync は未送信の変更も送るので、両方待っていれば sync だけでよい
                if (get().syncQueued) {
                    set({ syncQueued: false, pushQueued: false });
                    await get().sync();
                } else if (get().pushQueued) {
                    set({ pushQueued: false });
                    await get().push();
                }
            };

            /** サーバーと突き合わせる（取り込み・送信・移行・競合の判定） */
            const reconcile = async (ctx: Context) => {
                if (get().hasConflict) return;
                const server = await fetchServerSnapshot(ctx);
                const { dirty } = useSyncTriggerStore.getState();

                if (!server) {
                    await migrateAndUpload(ctx);
                    return;
                }

                const revision = currentRevision(ctx);
                if (server.revision === revision) {
                    if (dirty) await upload(ctx, revision);
                    return;
                }

                const local = collectSnapshot();
                if (isSameContent(local, server.snapshot)) {
                    useSyncTriggerStore.getState().markClean();
                    set({
                        ...revisionState(server.revision, ctx.apiUrl),
                        lastSyncedAt: new Date().toISOString(),
                    });
                    return;
                }

                // 未送信の変更がなければサーバーを取り込む。
                // 一度も同期したことがないデバイスのデータは未送信の変更として扱う。
                // 空でも未送信の変更（削除）があれば勝手に上書きしない。
                const hasLocalChanges =
                    dirty || (revision === null && !isSnapshotEmpty(local));
                if (!hasLocalChanges) {
                    adopt(ctx, server);
                    return;
                }
                enterConflict(ctx, server);
            };

            return {
                isSyncing: false,
                lastSyncedAt: null,
                lastPullAt: null,
                syncError: null,
                revision: null,
                hasConflict: false,
                serverSnapshot: null,
                conflictApiUrl: null,
                revisionApiUrl: null,
                pushQueued: false,
                syncQueued: false,

                sync: async () => {
                    if (get().isSyncing) {
                        set({ syncQueued: true });
                        return;
                    }
                    await run(reconcile, '同期に失敗しました');
                },

                push: async () => {
                    if (get().isSyncing) {
                        set({ pushQueued: true });
                        return;
                    }
                    await run(async (ctx) => {
                        if (get().hasConflict) return;
                        const revision = currentRevision(ctx);
                        // まだこのサーバーと同期したことがなければ、移行や取り込みの判定を先にする
                        if (revision === null) {
                            await reconcile(ctx);
                            return;
                        }
                        await upload(ctx, revision);
                    }, 'アップロードに失敗しました');
                },

                checkForUpdates: async () => {
                    const state = get();
                    if (state.isSyncing || state.hasConflict) return;
                    let ctx: Context;
                    try {
                        ctx = getContext();
                    } catch {
                        return;
                    }
                    let serverRevision: number | null | undefined;
                    try {
                        serverRevision = await fetchServerRevision(ctx);
                    } catch (e) {
                        // ログイン切れは知らせる。通信エラー（オフラインなど）は次の確認に任せる
                        if (e instanceof SyncError) {
                            set({ syncError: e.message });
                        }
                        return;
                    }
                    if (serverRevision === undefined) return;
                    const { dirty } = useSyncTriggerStore.getState();
                    const revision = currentRevision(ctx);
                    // 一度も同期していないデバイスのデータは未送信の変更として扱う（初回同期の失敗を再試行する）
                    const neverSynced =
                        revision === null &&
                        !isSnapshotEmpty(collectSnapshot());
                    if (serverRevision !== revision || dirty || neverSynced) {
                        await get().sync();
                    }
                },

                restoreFromServer: () =>
                    run(async (ctx) => {
                        const server = await fetchServerSnapshot(ctx);
                        if (!server) {
                            throw new SyncError(
                                'サーバーにデータが見つかりません'
                            );
                        }
                        adopt(ctx, server);
                    }, '復元に失敗しました'),

                resolveConflict: (strategy) =>
                    run(
                        async (ctx) => {
                            const { serverSnapshot, conflictApiUrl } = get();
                            // 競合を見つけた後に API URL が変わったら、その競合情報（リビジョン）は
                            // 別のサーバーのものなので使わず、今のサーバーと照合し直す
                            if (conflictApiUrl !== ctx.apiUrl) {
                                set({
                                    hasConflict: false,
                                    serverSnapshot: null,
                                });
                                await reconcile(ctx);
                                return;
                            }
                            if (strategy === 'server') {
                                if (serverSnapshot?.legacy) {
                                    await fillFromLegacy(
                                        ctx,
                                        serverSnapshot.legacy
                                    );
                                    return;
                                }
                                const server =
                                    serverSnapshot ??
                                    (await fetchServerSnapshot(ctx));
                                if (!server) {
                                    throw new SyncError(
                                        'サーバーにデータが見つかりません'
                                    );
                                }
                                adopt(ctx, server);
                                return;
                            }
                            // ローカルを優先: サーバーの最新リビジョンを前提に上書き保存する
                            set({ hasConflict: false, serverSnapshot: null });
                            await upload(ctx, serverSnapshot?.revision ?? null);
                        },
                        strategy === 'server'
                            ? '取り込みに失敗しました'
                            : 'アップロードに失敗しました'
                    ),

                clearError: () => set({ syncError: null }),
            };
        },
        {
            name: 'finance-sync',
            partialize: (state) => ({
                lastSyncedAt: state.lastSyncedAt,
                revision: state.revision,
                revisionApiUrl: state.revisionApiUrl,
            }),
        }
    )
);
