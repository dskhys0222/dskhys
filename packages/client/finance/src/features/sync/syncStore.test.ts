import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useBudgetStore } from '@/features/budget/store/budgetStore';
import { useExpenseStore } from '@/features/budget/store/expenseStore';
import { useIncomeStore } from '@/features/budget/store/incomeStore';
import {
    useActiveSubscriptionStore,
    useSubscriptionCandidateStore,
} from '@/features/budget/store/subscriptionStore';
import {
    useCustomAggregationsStore,
    useMFDataStore,
    useSettingsStore,
    useStocksStore,
} from '@/features/portfolio/stores';
import type { Stock } from '@/features/portfolio/types';
import { useAuthStore } from '@/shared/authStore';
import {
    decryptJson,
    type EncryptedPayload,
    encryptData,
} from '@/shared/crypto';
import { useEncryptionKeyStore } from '@/shared/encryptionKeyStore';
import type { FinanceSnapshot } from './snapshot';
import { useFinanceSyncStore } from './syncStore';
import { useSyncTriggerStore } from './syncTriggerStore';

const KEY = 'ab'.repeat(32);
const API = 'https://example.com';

const stock: Stock = {
    id: 's1',
    source: 'manual',
    name: 'オルカン',
    ticker: 'ACWI',
    value: 1000,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
};

type Stored = EncryptedPayload & { revision: number };

/** サーバーの /api/finance/snapshot と旧エンドポイントの挙動をまねる */
const createFakeServer = () => {
    const state: {
        finance: Stored | null;
        legacyBudget: EncryptedPayload | null;
        legacyPortfolio: EncryptedPayload | null;
        puts: Array<{ baseRevision: number | null; snapshot: unknown }>;
    } = { finance: null, legacyBudget: null, legacyPortfolio: null, puts: [] };

    const json = (body: unknown, status = 200) =>
        new Response(JSON.stringify(body), {
            status,
            headers: { 'Content-Type': 'application/json' },
        });

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
        const path = url.replace(API, '');
        const method = init?.method ?? 'GET';
        if (path === '/api/budget/snapshot') {
            return state.legacyBudget
                ? json(state.legacyBudget)
                : json({}, 404);
        }
        if (path === '/api/portfolio/snapshot') {
            return state.legacyPortfolio
                ? json(state.legacyPortfolio)
                : json({}, 404);
        }
        if (path === '/api/finance/snapshot/revision') {
            return state.finance
                ? json({ revision: state.finance.revision })
                : json({}, 404);
        }
        if (path !== '/api/finance/snapshot') return json({}, 404);

        if (method === 'GET') {
            return state.finance ? json(state.finance) : json({}, 404);
        }

        const body = JSON.parse(String(init?.body)) as EncryptedPayload & {
            baseRevision: number | null;
        };
        state.puts.push({
            baseRevision: body.baseRevision,
            snapshot: await decryptJson(body, KEY),
        });
        const current = state.finance?.revision ?? null;
        if (state.finance && body.baseRevision !== current) {
            return json(state.finance, 409);
        }
        const revision = (current ?? 0) + 1;
        state.finance = {
            iv: body.iv,
            data: body.data,
            tag: body.tag,
            revision,
        };
        return json({ success: true, revision }, revision === 1 ? 201 : 200);
    });

    const setFinance = async (snapshot: FinanceSnapshot, revision: number) => {
        state.finance = {
            ...(await encryptData(JSON.stringify(snapshot), KEY)),
            revision,
        };
    };

    return { state, fetchMock, setFinance };
};

const emptySnapshot = (): FinanceSnapshot => ({
    version: 2,
    budget: {
        items: [],
        amounts: {},
        histories: {},
        expenses: [],
        incomes: [],
        activeSubscriptions: [],
        subscriptionCandidates: [],
    },
    portfolio: {
        stocks: [],
        customAggregations: [],
    },
    exportedAt: '2026-12-01T00:00:00.000Z',
});

let server: ReturnType<typeof createFakeServer>;

describe('useFinanceSyncStore', () => {
    beforeEach(() => {
        localStorage.clear();
        server = createFakeServer();
        vi.stubGlobal('fetch', server.fetchMock);

        useEncryptionKeyStore.setState({ encryptionKey: KEY });
        useAuthStore.setState({ apiUrl: API, isAuthenticated: true });
        useFinanceSyncStore.setState({
            isSyncing: false,
            lastSyncedAt: null,
            lastPullAt: null,
            syncError: null,
            revision: null,
            revisionApiUrl: null,
            hasConflict: false,
            serverSnapshot: null,
            conflictApiUrl: null,
            pushQueued: false,
            syncQueued: false,
        });
        useSyncTriggerStore.setState({ dataVersion: 0, dirty: false });

        useBudgetStore.setState({ items: [] });
        useExpenseStore.setState({ items: [] });
        useIncomeStore.setState({ items: [] });
        useActiveSubscriptionStore.setState({ items: [] });
        useSubscriptionCandidateStore.setState({ items: [] });
        useStocksStore.setState({ stocks: [] });
        useCustomAggregationsStore.setState({ customAggregations: [] });
        useSettingsStore.setState({ settings: { version: '2.0.0' } });
        useMFDataStore.setState({ mappings: [] });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('家計簿・ポートフォリオの同期対象を1つのスナップショットで送る', async () => {
        useBudgetStore.setState({ items: [{ id: 'b1', name: '食費' }] });
        localStorage.setItem('budget:amount:食費', '3000');
        localStorage.setItem(
            'budget:history:食費',
            JSON.stringify([
                {
                    id: 'h1',
                    at: '2026-12-01T00:00:00.000Z',
                    kind: 'increase',
                    delta: 3000,
                    after: 3000,
                },
            ])
        );
        const flow = {
            id: 'e1',
            category: '住居',
            name: '家賃',
            pricePerMonth: 1,
            pricePerYear: 12,
        };
        useExpenseStore.setState({ items: [flow] });
        useIncomeStore.setState({ items: [{ ...flow, id: 'i1' }] });
        useActiveSubscriptionStore.setState({ items: [{ ...flow, id: 'a1' }] });
        useSubscriptionCandidateStore.setState({
            items: [{ ...flow, id: 'c1' }],
        });
        useStocksStore.setState({ stocks: [stock] });
        useCustomAggregationsStore.setState({
            customAggregations: [
                {
                    id: 'g1',
                    name: 'コア',
                    attributes: [],
                    stockAssignments: [],
                    createdAt: '',
                    updatedAt: '',
                },
            ],
        });
        useMFDataStore.setState({
            mappings: [
                {
                    id: 'm1',
                    mfStockId: 'mf1',
                    stockId: 's1',
                    action: 'update',
                    createdAt: '',
                    updatedAt: '',
                },
            ],
        });
        useSyncTriggerStore.getState().markChanged();

        await useFinanceSyncStore.getState().push();

        expect(server.state.puts).toHaveLength(1);
        const sent = server.state.puts[0]?.snapshot as FinanceSnapshot;
        expect(sent.version).toBe(2);
        expect(sent.budget.items).toHaveLength(1);
        expect(sent.budget.amounts).toEqual({ 食費: 3000 });
        expect(sent.budget.histories.食費).toHaveLength(1);
        expect(sent.budget.expenses).toHaveLength(1);
        expect(sent.budget.incomes).toHaveLength(1);
        expect(sent.budget.activeSubscriptions).toHaveLength(1);
        expect(sent.budget.subscriptionCandidates).toHaveLength(1);
        expect(sent.portfolio.stocks).toEqual([stock]);
        expect(sent.portfolio.customAggregations).toHaveLength(1);
        // 設定・マッピングは同期対象ではない
        expect(Object.keys(sent.portfolio)).toEqual([
            'stocks',
            'customAggregations',
        ]);

        expect(useFinanceSyncStore.getState().revision).toBe(1);
        expect(useSyncTriggerStore.getState().dirty).toBe(false);
    });

    it('新しいデバイスではサーバーのデータを取り込む', async () => {
        const snapshot = emptySnapshot();
        snapshot.budget.items = [{ id: 'b1', name: '食費' }];
        snapshot.budget.amounts = { 食費: 500 };
        snapshot.portfolio.stocks = [stock];
        await server.setFinance(snapshot, 4);

        await useFinanceSyncStore.getState().sync();

        expect(useFinanceSyncStore.getState().syncError).toBeNull();
        expect(useBudgetStore.getState().items).toEqual(snapshot.budget.items);
        expect(localStorage.getItem('budget:amount:食費')).toBe('500');
        expect(useStocksStore.getState().stocks).toEqual([stock]);
        expect(useFinanceSyncStore.getState().revision).toBe(4);
        expect(useFinanceSyncStore.getState().lastPullAt).not.toBeNull();
        expect(server.state.puts).toHaveLength(0);
    });

    it('以前のスナップショットにある設定・マッピングは読み捨て、この端末の値を変えない', async () => {
        const mapping = {
            id: 'm1',
            mfStockId: 'mf1',
            stockId: 's1',
            action: 'update' as const,
            createdAt: '',
            updatedAt: '',
        };
        useMFDataStore.setState({ mappings: [mapping] });
        useSettingsStore.setState({ settings: { version: 'local' } });
        const snapshot = {
            ...emptySnapshot(),
            portfolio: {
                stocks: [stock],
                customAggregations: [],
                settings: { version: 'server' },
                mfMappings: [],
            },
        };
        await server.setFinance(snapshot, 1);

        await useFinanceSyncStore.getState().sync();

        expect(useStocksStore.getState().stocks).toEqual([stock]);
        expect(useMFDataStore.getState().mappings).toEqual([mapping]);
        expect(useSettingsStore.getState().settings).toEqual({
            version: 'local',
        });
        // 読み捨てた項目のせいで内容が違うと判定し、送り直したりしない
        expect(server.state.puts).toHaveLength(0);
    });

    it('未送信の変更がなく、サーバーが新しければ取り込む', async () => {
        useStocksStore.setState({ stocks: [stock] });
        useFinanceSyncStore.setState({ revision: 1, revisionApiUrl: API });
        const snapshot = emptySnapshot();
        snapshot.portfolio.stocks = [{ ...stock, value: 2000 }];
        await server.setFinance(snapshot, 2);

        await useFinanceSyncStore.getState().sync();

        expect(useStocksStore.getState().stocks[0]?.value).toBe(2000);
        expect(useFinanceSyncStore.getState().hasConflict).toBe(false);
    });

    it('同じリビジョンで未送信の変更があれば送る', async () => {
        await server.setFinance(emptySnapshot(), 1);
        useFinanceSyncStore.setState({ revision: 1, revisionApiUrl: API });
        useStocksStore.getState().addStock({
            source: 'manual',
            name: 'A',
            ticker: 'A',
            value: 1,
        });

        await useFinanceSyncStore.getState().sync();

        expect(server.state.puts).toHaveLength(1);
        expect(server.state.puts[0]?.baseRevision).toBe(1);
        expect(useFinanceSyncStore.getState().revision).toBe(2);
    });

    it('両方で変更されていれば競合にし、ローカルを選ぶとサーバーの版を前提に上書きする', async () => {
        await server.setFinance(emptySnapshot(), 3);
        useFinanceSyncStore.setState({ revision: 2, revisionApiUrl: API });
        useStocksStore.setState({ stocks: [stock] });
        useSyncTriggerStore.getState().markChanged();

        await useFinanceSyncStore.getState().sync();
        expect(useFinanceSyncStore.getState().hasConflict).toBe(true);
        expect(useStocksStore.getState().stocks).toEqual([stock]);

        await useFinanceSyncStore.getState().resolveConflict('local');

        expect(server.state.puts.at(-1)?.baseRevision).toBe(3);
        expect(useFinanceSyncStore.getState().hasConflict).toBe(false);
        expect(useFinanceSyncStore.getState().revision).toBe(4);
    });

    it('送信が 409 なら競合にし、サーバーを選ぶとサーバーのデータを取り込む', async () => {
        const snapshot = emptySnapshot();
        snapshot.portfolio.stocks = [{ ...stock, name: 'サーバー' }];
        await server.setFinance(snapshot, 5);
        useFinanceSyncStore.setState({ revision: 4, revisionApiUrl: API });
        useStocksStore.setState({ stocks: [stock] });
        useSyncTriggerStore.getState().markChanged();

        await useFinanceSyncStore.getState().push();
        expect(useFinanceSyncStore.getState().hasConflict).toBe(true);

        await useFinanceSyncStore.getState().resolveConflict('server');

        expect(useStocksStore.getState().stocks[0]?.name).toBe('サーバー');
        expect(useFinanceSyncStore.getState().revision).toBe(5);
        expect(useSyncTriggerStore.getState().dirty).toBe(false);
    });

    it('旧形式のデータしかなければ、ローカルの空の部分を埋めて新形式で保存する', async () => {
        server.state.legacyBudget = await encryptData(
            JSON.stringify({
                version: 1,
                budgetItems: [{ id: 'b1', name: '食費' }],
                expenseItems: [],
                incomeItems: [],
                activeSubscriptions: [],
                subscriptionCandidates: [],
                budgetAmounts: { 食費: 1200 },
                budgetHistories: { 食費: [] },
            }),
            KEY
        );
        server.state.legacyPortfolio = await encryptData(
            JSON.stringify({
                version: '1.0',
                stocks: [{ ...stock, name: '旧サーバー' }],
                customAggregations: [],
                settings: { version: '2.0.0' },
                mfMappings: [],
            }),
            KEY
        );
        // ポートフォリオはこのデバイスにあるのでローカルを優先する
        useStocksStore.setState({ stocks: [stock] });

        await useFinanceSyncStore.getState().sync();

        expect(useBudgetStore.getState().items).toEqual([
            { id: 'b1', name: '食費' },
        ]);
        expect(localStorage.getItem('budget:amount:食費')).toBe('1200');
        expect(useStocksStore.getState().stocks).toEqual([stock]);

        const sent = server.state.puts[0];
        expect(sent?.baseRevision).toBeNull();
        const sentSnapshot = sent?.snapshot as FinanceSnapshot | undefined;
        expect(sentSnapshot?.budget.amounts).toEqual({
            食費: 1200,
        });
        expect(useFinanceSyncStore.getState().revision).toBe(1);
    });

    it('取り込み時、サーバーにない予算項目の残高・履歴は消す', async () => {
        useBudgetStore.setState({ items: [{ id: 'old', name: '旧項目' }] });
        localStorage.setItem('budget:amount:旧項目', '100');
        localStorage.setItem('budget:history:旧項目', '[]');
        await server.setFinance(emptySnapshot(), 1);

        await useFinanceSyncStore.getState().restoreFromServer();

        expect(useBudgetStore.getState().items).toEqual([]);
        expect(localStorage.getItem('budget:amount:旧項目')).toBeNull();
        expect(localStorage.getItem('budget:history:旧項目')).toBeNull();
    });

    it('古い項目の履歴キーと新しい項目の残高キーが同じでも、新しい残高を消さない', async () => {
        useBudgetStore.setState({ items: [{ id: 'old', name: '食費' }] });
        localStorage.setItem('budget:amount:食費', '100');
        localStorage.setItem('budget:history:食費', '[]');
        const snapshot = emptySnapshot();
        snapshot.budget.items = [{ id: 'new', name: 'budget:history:食費' }];
        snapshot.budget.amounts = { 'budget:history:食費': 700 };
        await server.setFinance(snapshot, 1);

        await useFinanceSyncStore.getState().restoreFromServer();

        expect(localStorage.getItem('budget:amount:食費')).toBeNull();
        expect(localStorage.getItem('budget:history:食費')).toBeNull();
        expect(localStorage.getItem('budget:amount:budget:history:食費')).toBe(
            '700'
        );
    });

    it('401 ならログアウト状態にしてエラーを表示する', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(new Response('{}', { status: 401 }))
        );

        await useFinanceSyncStore.getState().sync();

        expect(useAuthStore.getState().isAuthenticated).toBe(false);
        expect(useFinanceSyncStore.getState().syncError).toContain(
            '再度ログイン'
        );
    });

    it('未ログインなら送信しない', async () => {
        useAuthStore.setState({ isAuthenticated: false });

        await useFinanceSyncStore.getState().push();

        expect(server.fetchMock).not.toHaveBeenCalled();
        expect(useFinanceSyncStore.getState().syncError).toBe(
            '認証されていません'
        );
    });

    it('旧形式の読み出しが失敗したら移行を中止し、新形式を作らない', async () => {
        const base = server.fetchMock.getMockImplementation();
        server.fetchMock.mockImplementation(async (url, init) =>
            url.endsWith('/api/budget/snapshot')
                ? new Response('{}', { status: 500 })
                : (base?.(url, init) ?? new Response('{}', { status: 404 }))
        );
        useStocksStore.setState({ stocks: [stock] });

        await useFinanceSyncStore.getState().sync();

        expect(server.state.puts).toHaveLength(0);
        expect(server.state.finance).toBeNull();
        expect(useFinanceSyncStore.getState().syncError).toContain('旧形式');
    });

    it('全件削除した未送信の変更があれば、サーバーが新しくても上書きせず競合にする', async () => {
        const snapshot = emptySnapshot();
        snapshot.portfolio.stocks = [stock];
        await server.setFinance(snapshot, 3);
        useFinanceSyncStore.setState({ revision: 2, revisionApiUrl: API });
        useSyncTriggerStore.getState().markChanged();

        await useFinanceSyncStore.getState().sync();

        expect(useFinanceSyncStore.getState().hasConflict).toBe(true);
        expect(useStocksStore.getState().stocks).toEqual([]);
    });

    it('まだ同期していなければ、送信の前に旧形式からの移行を行う', async () => {
        server.state.legacyBudget = await encryptData(
            JSON.stringify({
                version: 1,
                budgetItems: [{ id: 'b1', name: '食費' }],
                budgetAmounts: { 食費: 800 },
            }),
            KEY
        );
        useStocksStore.setState({ stocks: [stock] });
        useSyncTriggerStore.getState().markChanged();

        await useFinanceSyncStore.getState().push();

        // 未送信の変更があるので、旧データで埋めるかは選ばせる（直接は送らない）
        expect(server.state.puts).toHaveLength(0);
        expect(useFinanceSyncStore.getState().hasConflict).toBe(true);

        await useFinanceSyncStore.getState().resolveConflict('server');

        const sent = server.state.puts[0]?.snapshot as
            | FinanceSnapshot
            | undefined;
        expect(sent?.budget.amounts).toEqual({ 食費: 800 });
        expect(sent?.portfolio.stocks).toEqual([stock]);
    });

    it('API URL を変えたら、以前のリビジョンでは送信しない', async () => {
        const snapshot = emptySnapshot();
        snapshot.portfolio.stocks = [{ ...stock, name: '別サーバー' }];
        await server.setFinance(snapshot, 1);
        useFinanceSyncStore.setState({
            revision: 1,
            revisionApiUrl: 'https://old.example.com',
        });
        useStocksStore.setState({ stocks: [stock] });
        useSyncTriggerStore.getState().markChanged();

        await useFinanceSyncStore.getState().push();

        expect(server.state.puts).toHaveLength(0);
        expect(useFinanceSyncStore.getState().hasConflict).toBe(true);
    });

    it.each(['local', 'server'] as const)(
        '競合中に API URL を変えたら、以前のサーバーの競合情報を使わず照合し直す（%s）',
        async (strategy) => {
            // 新しいサーバーには、たまたま同じリビジョン番号で別のデータがある
            const snapshot = emptySnapshot();
            snapshot.portfolio.stocks = [{ ...stock, name: '新サーバー' }];
            await server.setFinance(snapshot, 3);
            const oldServer = emptySnapshot();
            oldServer.portfolio.stocks = [{ ...stock, name: '旧サーバー' }];
            useFinanceSyncStore.setState({
                revision: 2,
                revisionApiUrl: 'https://old.example.com',
                hasConflict: true,
                serverSnapshot: { snapshot: oldServer, revision: 3 },
                conflictApiUrl: 'https://old.example.com',
            });
            useStocksStore.setState({ stocks: [stock] });
            useSyncTriggerStore.getState().markChanged();

            await useFinanceSyncStore.getState().resolveConflict(strategy);

            // 上書きも旧サーバーのデータの取り込みもせず、新しいサーバーとの競合として選び直させる
            expect(server.state.puts).toHaveLength(0);
            expect(useStocksStore.getState().stocks).toEqual([stock]);
            const state = useFinanceSyncStore.getState();
            expect(state.hasConflict).toBe(true);
            expect(state.conflictApiUrl).toBe(API);
            expect(
                state.serverSnapshot?.snapshot.portfolio.stocks[0]?.name
            ).toBe('新サーバー');

            await useFinanceSyncStore.getState().resolveConflict(strategy);

            expect(useFinanceSyncStore.getState().hasConflict).toBe(false);
            if (strategy === 'local') {
                expect(server.state.puts.at(-1)?.baseRevision).toBe(3);
                expect(useFinanceSyncStore.getState().revision).toBe(4);
            } else {
                expect(useStocksStore.getState().stocks[0]?.name).toBe(
                    '新サーバー'
                );
                expect(useFinanceSyncStore.getState().revision).toBe(3);
            }
        }
    );

    it('同期中に要求された同期は、終わってからもう一度実行する', async () => {
        await server.setFinance(emptySnapshot(), 1);

        const first = useFinanceSyncStore.getState().sync();
        await useFinanceSyncStore.getState().sync();
        await first;

        const gets = server.fetchMock.mock.calls.filter(
            ([url, init]) =>
                url.endsWith('/api/finance/snapshot') &&
                (init?.method ?? 'GET') === 'GET'
        );
        expect(gets).toHaveLength(2);
        expect(useFinanceSyncStore.getState().syncQueued).toBe(false);
    });

    it('"__proto__" という名前の予算項目も残高を同期できる', async () => {
        useBudgetStore.setState({ items: [{ id: 'p', name: '__proto__' }] });
        localStorage.setItem('budget:amount:__proto__', '700');
        useSyncTriggerStore.getState().markChanged();

        await useFinanceSyncStore.getState().push();
        localStorage.setItem('budget:amount:__proto__', '0');
        await useFinanceSyncStore.getState().restoreFromServer();

        expect(localStorage.getItem('budget:amount:__proto__')).toBe('700');
    });

    it('初回同期前に全件削除していたら、旧形式データで勝手に復活させず競合にする', async () => {
        server.state.legacyPortfolio = await encryptData(
            JSON.stringify({ version: '1.0', stocks: [stock] }),
            KEY
        );
        useSyncTriggerStore.getState().markChanged();

        await useFinanceSyncStore.getState().sync();

        expect(useFinanceSyncStore.getState().hasConflict).toBe(true);
        expect(useStocksStore.getState().stocks).toEqual([]);
        expect(server.state.puts).toHaveLength(0);

        // 旧データで埋める方を選んだら、取り込んで新形式で保存する
        await useFinanceSyncStore.getState().resolveConflict('server');
        expect(useStocksStore.getState().stocks).toEqual([stock]);
        expect(server.state.puts.at(-1)?.baseRevision).toBeNull();
        expect(useFinanceSyncStore.getState().revision).toBe(1);
    });

    it('初回同期前の全件削除を残す方を選んだら、空のまま新形式で保存する', async () => {
        server.state.legacyPortfolio = await encryptData(
            JSON.stringify({ version: '1.0', stocks: [stock] }),
            KEY
        );
        useSyncTriggerStore.getState().markChanged();
        await useFinanceSyncStore.getState().sync();

        await useFinanceSyncStore.getState().resolveConflict('local');

        const sent = server.state.puts.at(-1)?.snapshot as
            | FinanceSnapshot
            | undefined;
        expect(sent?.portfolio.stocks).toEqual([]);
        expect(useFinanceSyncStore.getState().hasConflict).toBe(false);
    });

    it('旧形式の競合で旧データを選んだとき、競合後の編集は残し空の部分だけ埋める', async () => {
        server.state.legacyBudget = await encryptData(
            JSON.stringify({
                version: 1,
                budgetItems: [{ id: 'b1', name: '食費' }],
                budgetAmounts: { 食費: 800 },
            }),
            KEY
        );
        server.state.legacyPortfolio = await encryptData(
            JSON.stringify({ version: '1.0', stocks: [stock] }),
            KEY
        );
        useSyncTriggerStore.getState().markChanged();
        await useFinanceSyncStore.getState().sync();
        expect(useFinanceSyncStore.getState().hasConflict).toBe(true);

        // 競合中にポートフォリオを編集
        const added = { ...stock, id: 's2', name: '競合後に追加' };
        useStocksStore.setState({ stocks: [added] });
        useSyncTriggerStore.getState().markChanged();

        await useFinanceSyncStore.getState().resolveConflict('server');

        expect(useStocksStore.getState().stocks).toEqual([added]);
        expect(useBudgetStore.getState().items).toEqual([
            { id: 'b1', name: '食費' },
        ]);
        const sent = server.state.puts.at(-1)?.snapshot as
            | FinanceSnapshot
            | undefined;
        expect(sent?.portfolio.stocks).toEqual([added]);
        expect(useSyncTriggerStore.getState().dirty).toBe(false);
    });

    it('旧データを選んだ後の保存が失敗したら、未送信の状態を残す', async () => {
        server.state.legacyPortfolio = await encryptData(
            JSON.stringify({ version: '1.0', stocks: [stock] }),
            KEY
        );
        useSyncTriggerStore.getState().markChanged();
        await useFinanceSyncStore.getState().sync();

        const base = server.fetchMock.getMockImplementation();
        server.fetchMock.mockImplementation(async (url, init) =>
            init?.method === 'PUT'
                ? new Response('{}', { status: 500 })
                : (base?.(url, init) ?? new Response('{}', { status: 404 }))
        );
        await useFinanceSyncStore.getState().resolveConflict('server');

        expect(useStocksStore.getState().stocks).toEqual([stock]);
        expect(useSyncTriggerStore.getState().dirty).toBe(true);
        expect(useFinanceSyncStore.getState().lastSyncedAt).toBeNull();
        expect(useFinanceSyncStore.getState().syncError).toContain('500');
    });

    it('旧形式のデータを復号した中身が不正なら移行を中止する', async () => {
        server.state.legacyBudget = await encryptData('null', KEY);
        useStocksStore.setState({ stocks: [stock] });

        await useFinanceSyncStore.getState().sync();

        expect(server.state.puts).toHaveLength(0);
        expect(useFinanceSyncStore.getState().syncError).toContain(
            '旧形式のデータ形式'
        );
    });

    describe('checkForUpdates（定期的な更新確認）', () => {
        const snapshotGets = () =>
            server.fetchMock.mock.calls.filter(
                ([url, init]) =>
                    url === `${API}/api/finance/snapshot` &&
                    (init?.method ?? 'GET') === 'GET'
            );

        it('サーバーのリビジョンが同じで未送信の変更もなければ、本体を取得しない', async () => {
            await server.setFinance(emptySnapshot(), 3);
            useFinanceSyncStore.setState({
                revision: 3,
                revisionApiUrl: API,
            });

            await useFinanceSyncStore.getState().checkForUpdates();

            expect(snapshotGets()).toHaveLength(0);
            expect(server.state.puts).toHaveLength(0);
        });

        it('サーバーが更新されていれば取り込む', async () => {
            const remote = emptySnapshot();
            remote.portfolio.stocks = [stock];
            await server.setFinance(remote, 4);
            useFinanceSyncStore.setState({
                revision: 3,
                revisionApiUrl: API,
            });

            await useFinanceSyncStore.getState().checkForUpdates();

            expect(useStocksStore.getState().stocks).toEqual([stock]);
            expect(useFinanceSyncStore.getState().revision).toBe(4);
            expect(useFinanceSyncStore.getState().hasConflict).toBe(false);
        });

        it('サーバーが更新されていて未送信の変更もあれば競合にする', async () => {
            const remote = emptySnapshot();
            remote.portfolio.stocks = [stock];
            await server.setFinance(remote, 4);
            useFinanceSyncStore.setState({
                revision: 3,
                revisionApiUrl: API,
            });
            useBudgetStore.setState({ items: [{ id: 'b1', name: '食費' }] });
            useSyncTriggerStore.getState().markChanged();

            await useFinanceSyncStore.getState().checkForUpdates();

            expect(useFinanceSyncStore.getState().hasConflict).toBe(true);
            expect(
                useFinanceSyncStore.getState().serverSnapshot?.revision
            ).toBe(4);
        });

        it('リビジョンが同じでも未送信の変更があれば送る', async () => {
            await server.setFinance(emptySnapshot(), 3);
            useFinanceSyncStore.setState({
                revision: 3,
                revisionApiUrl: API,
            });
            useStocksStore.setState({ stocks: [stock] });
            useSyncTriggerStore.getState().markChanged();

            await useFinanceSyncStore.getState().checkForUpdates();

            expect(server.state.puts).toHaveLength(1);
            expect(server.state.puts[0]?.baseRevision).toBe(3);
            expect(useSyncTriggerStore.getState().dirty).toBe(false);
        });

        it('一度も同期していないデバイスにデータがあれば、サーバーになくても同期を再試行する', async () => {
            useStocksStore.setState({ stocks: [stock] });

            await useFinanceSyncStore.getState().checkForUpdates();

            expect(server.state.puts).toHaveLength(1);
            expect(useFinanceSyncStore.getState().revision).toBe(1);
        });

        it('競合中は確認しない', async () => {
            useFinanceSyncStore.setState({ hasConflict: true });

            await useFinanceSyncStore.getState().checkForUpdates();

            expect(server.fetchMock).not.toHaveBeenCalled();
        });

        it('通信に失敗してもエラーを表示しない', async () => {
            server.fetchMock.mockImplementation(async () => {
                throw new TypeError('Failed to fetch');
            });

            await useFinanceSyncStore.getState().checkForUpdates();

            expect(useFinanceSyncStore.getState().syncError).toBeNull();
        });
    });
});
