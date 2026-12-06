import {
    type BudgetItem,
    useBudgetStore,
} from '@/features/budget/store/budgetStore';
import {
    type ExpenseItem,
    useExpenseStore,
} from '@/features/budget/store/expenseStore';
import {
    type IncomeItem,
    useIncomeStore,
} from '@/features/budget/store/incomeStore';
import {
    type SubscriptionItem,
    useActiveSubscriptionStore,
    useSubscriptionCandidateStore,
} from '@/features/budget/store/subscriptionStore';
import {
    useCustomAggregationsStore,
    useMFDataStore,
    useSettingsStore,
    useStocksStore,
} from '@/features/portfolio/stores';
import type {
    AppSettings,
    CustomAggregation,
    Stock,
    StockMapping,
} from '@/features/portfolio/types';

export interface HistoryEntry {
    id: string;
    at: string;
    kind: 'increase' | 'decrease';
    delta: number;
    after: number;
}

export interface BudgetData {
    /** 予算項目 */
    items: BudgetItem[];
    /** 予算項目名 → 残高 */
    amounts: Record<string, number>;
    /** 予算項目名 → 増減履歴 */
    histories: Record<string, HistoryEntry[]>;
    expenses: ExpenseItem[];
    incomes: IncomeItem[];
    activeSubscriptions: SubscriptionItem[];
    subscriptionCandidates: SubscriptionItem[];
}

export interface PortfolioData {
    stocks: Stock[];
    customAggregations: CustomAggregation[];
    settings: AppSettings;
    mfMappings: StockMapping[];
}

/** サーバーに暗号化して保存する Finance の全データ */
export interface FinanceSnapshot {
    version: 2;
    budget: BudgetData;
    portfolio: PortfolioData;
    exportedAt: string;
}

const defaultSettings: AppSettings = { version: '2.0.0' };

export const amountStorageKey = (name: string) => name;
export const historyStorageKey = (name: string) => `budget:history:${name}`;

const readAmount = (name: string): number => {
    const raw = localStorage.getItem(amountStorageKey(name));
    if (raw === null) return 0;
    const parsed = Number(raw);
    return Number.isSafeInteger(parsed) ? parsed : 0;
};

const readHistory = (name: string): HistoryEntry[] => {
    const raw = localStorage.getItem(historyStorageKey(name));
    if (raw === null) return [];
    try {
        const parsed = JSON.parse(raw) as unknown;
        return Array.isArray(parsed) ? parsed.filter(isHistoryEntry) : [];
    } catch {
        return [];
    }
};

export function isHistoryEntry(value: unknown): value is HistoryEntry {
    if (!value || typeof value !== 'object') return false;
    const record = value as Record<string, unknown>;
    return (
        typeof record.id === 'string' &&
        typeof record.at === 'string' &&
        (record.kind === 'increase' || record.kind === 'decrease') &&
        typeof record.delta === 'number' &&
        Number.isSafeInteger(record.delta) &&
        record.delta > 0 &&
        typeof record.after === 'number' &&
        Number.isSafeInteger(record.after)
    );
}

/**
 * このデバイスの Finance 全データを集める
 */
export function collectSnapshot(): FinanceSnapshot {
    const items = useBudgetStore.getState().items;
    const amounts = createDictionary<number>();
    const histories = createDictionary<HistoryEntry[]>();
    for (const { name } of items) {
        amounts[name] = readAmount(name);
        histories[name] = readHistory(name);
    }

    return {
        version: 2,
        budget: {
            items,
            amounts,
            histories,
            expenses: useExpenseStore.getState().items,
            incomes: useIncomeStore.getState().items,
            activeSubscriptions: useActiveSubscriptionStore.getState().items,
            subscriptionCandidates:
                useSubscriptionCandidateStore.getState().items,
        },
        portfolio: {
            stocks: useStocksStore.getState().stocks,
            customAggregations:
                useCustomAggregationsStore.getState().customAggregations,
            settings: useSettingsStore.getState().settings,
            mfMappings: useMFDataStore.getState().mappings,
        },
        exportedAt: new Date().toISOString(),
    };
}

/**
 * スナップショットでこのデバイスの Finance 全データを置き換える。
 * 変更トリガーは鳴らさない（サーバーと同じ状態になるため）。
 */
export function applySnapshot(snapshot: FinanceSnapshot): void {
    const budget = normalizeBudget(snapshot.budget);
    const portfolio = normalizePortfolio(snapshot.portfolio);

    // 予算: 残高・履歴は項目名をキーに localStorage に入っている
    const nextNames = new Set(budget.items.map((item) => item.name));
    for (const { name } of useBudgetStore.getState().items) {
        if (!nextNames.has(name)) {
            localStorage.removeItem(amountStorageKey(name));
            localStorage.removeItem(historyStorageKey(name));
        }
    }
    for (const name of nextNames) {
        localStorage.setItem(
            amountStorageKey(name),
            String(getOwn(budget.amounts, name) ?? 0)
        );
        localStorage.setItem(
            historyStorageKey(name),
            JSON.stringify(getOwn(budget.histories, name) ?? [])
        );
    }

    useBudgetStore.setState({ items: budget.items });
    useExpenseStore.setState({ items: budget.expenses });
    useIncomeStore.setState({ items: budget.incomes });
    useActiveSubscriptionStore.setState({ items: budget.activeSubscriptions });
    useSubscriptionCandidateStore.setState({
        items: budget.subscriptionCandidates,
    });

    useStocksStore.setState({ stocks: portfolio.stocks });
    useStocksStore.getState().saveStocks();
    useCustomAggregationsStore.setState({
        customAggregations: portfolio.customAggregations,
    });
    useCustomAggregationsStore.getState().saveCustomAggregations();
    useSettingsStore.setState({ settings: portfolio.settings });
    useSettingsStore.getState().saveSettings();
    useMFDataStore.setState({ mappings: portfolio.mfMappings });
    useMFDataStore.getState().saveMappings();
}

const asArray = <T>(value: T[] | undefined | null): T[] =>
    Array.isArray(value) ? value : [];

/**
 * 予算項目名をキーにする辞書。"__proto__" などの名前も普通のキーとして扱えるよう、プロトタイプを持たせない
 */
const createDictionary = <T>(): Record<string, T> =>
    Object.create(null) as Record<string, T>;

const getOwn = <T>(
    dictionary: Record<string, T>,
    key: string
): T | undefined =>
    Object.hasOwn(dictionary, key) ? dictionary[key] : undefined;

export function normalizeBudget(budget: Partial<BudgetData> | undefined) {
    const histories = createDictionary<HistoryEntry[]>();
    for (const [name, entries] of Object.entries(budget?.histories ?? {})) {
        histories[name] = asArray(entries).filter(isHistoryEntry);
    }
    const amounts = createDictionary<number>();
    for (const [name, amount] of Object.entries(budget?.amounts ?? {})) {
        amounts[name] = Number.isSafeInteger(amount) ? amount : 0;
    }
    return {
        items: asArray(budget?.items),
        amounts,
        histories,
        expenses: asArray(budget?.expenses),
        incomes: asArray(budget?.incomes),
        activeSubscriptions: asArray(budget?.activeSubscriptions),
        subscriptionCandidates: asArray(budget?.subscriptionCandidates),
    } satisfies BudgetData;
}

export function normalizePortfolio(
    portfolio: Partial<PortfolioData> | undefined
) {
    return {
        stocks: asArray(portfolio?.stocks),
        customAggregations: asArray(portfolio?.customAggregations),
        settings: portfolio?.settings ?? defaultSettings,
        mfMappings: asArray(portfolio?.mfMappings),
    } satisfies PortfolioData;
}

export const isBudgetEmpty = (budget: BudgetData) =>
    budget.items.length === 0 &&
    budget.expenses.length === 0 &&
    budget.incomes.length === 0 &&
    budget.activeSubscriptions.length === 0 &&
    budget.subscriptionCandidates.length === 0;

export const isPortfolioEmpty = (portfolio: PortfolioData) =>
    portfolio.stocks.length === 0 &&
    portfolio.customAggregations.length === 0 &&
    portfolio.mfMappings.length === 0;

/** 同期対象のデータが何もないか */
export const isSnapshotEmpty = (snapshot: FinanceSnapshot) =>
    isBudgetEmpty(snapshot.budget) && isPortfolioEmpty(snapshot.portfolio);

/** exportedAt を除いて中身が同じか */
export const isSameContent = (a: FinanceSnapshot, b: FinanceSnapshot) =>
    JSON.stringify([a.budget, a.portfolio]) ===
    JSON.stringify([b.budget, b.portfolio]);
