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
    useStocksStore,
} from '@/features/portfolio/stores';
import type { CustomAggregation, Stock } from '@/features/portfolio/types';

export interface HistoryEntry {
    id: string;
    at: string;
    kind: 'increase' | 'decrease';
    delta: number;
    after: number;
}

/** サーバーに暗号化して保存する Finance の全データ */
export interface FinanceSnapshot {
    version: 2;
    budget: BudgetData;
    portfolio: PortfolioData;
    exportedAt: string;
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

// ---------------------------------------------------------------------------
// 同期対象の定義
//
// 同期するデータはここに 1 項目ずつ書く。収集・反映・正規化・空判定はこの定義から作る。
// 同期しないもの（端末ごとの設定や mf-scraper がサーバーに直接保存するデータ）はここに書かない。
// ---------------------------------------------------------------------------

interface SyncTarget<T, Section> {
    /** このデバイスのデータを読む */
    collect: () => T;
    /** サーバーから届いた値を型どおりの値にする */
    normalize: (raw: unknown) => T;
    /**
     * 反映の前に、要らなくなった値を消す（section は正規化済みの区分全体）。
     * すべての対象の clear が終わってから apply するので、ある対象の削除が別の対象の書き込みを消すことはない
     */
    clear?: (section: Section) => void;
    /** このデバイスのデータを置き換える（section は正規化済みの区分全体） */
    apply: (value: T, section: Section) => void;
    /** 「この区分は空」の判定に使うか。予算の残高・履歴のように、ほかの項目に従属するものは数えない */
    countsForEmpty: boolean;
}

type SyncTargets<Section> = {
    [K in keyof Section]: SyncTarget<Section[K], Section>;
};

interface ItemsStore<T> {
    getState: () => { items: T[] };
    setState: (partial: { items: T[] }) => void;
}

/** items 配列を持つ zustand ストア（persist で localStorage に保存される）をそのまま同期する */
const itemsStoreTarget = <T, Section>(
    store: ItemsStore<T>
): SyncTarget<T[], Section> => ({
    collect: () => store.getState().items,
    normalize: (raw) => asArray(raw as T[]),
    apply: (items) => store.setState({ items }),
    countsForEmpty: true,
});

/**
 * 予算項目名をキーに localStorage に置いている値（残高・履歴）を同期する。
 * 反映時は、新しい予算項目にない名前の値を消し（clear）、新しい予算項目の値を書き込む（apply）。
 * 消す対象は今の予算項目から決める。clear はどの apply よりも先に走るので、予算項目の反映順には依存しない。
 */
const budgetByNameTarget = <T>(options: {
    storageKey: (name: string) => string;
    read: (name: string) => T;
    normalizeValue: (raw: unknown) => T;
    fallback: T;
    serialize: (value: T) => string;
}): SyncTarget<Record<string, T>, BudgetData> => ({
    collect: () => {
        const values = createDictionary<T>();
        for (const { name } of useBudgetStore.getState().items) {
            values[name] = options.read(name);
        }
        return values;
    },
    normalize: (raw) => {
        const values = createDictionary<T>();
        if (raw && typeof raw === 'object') {
            for (const [name, value] of Object.entries(raw)) {
                values[name] = options.normalizeValue(value);
            }
        }
        return values;
    },
    clear: ({ items }) => {
        const nextNames = new Set(items.map((item) => item.name));
        for (const { name } of useBudgetStore.getState().items) {
            if (!nextNames.has(name)) {
                localStorage.removeItem(options.storageKey(name));
            }
        }
    },
    apply: (values, { items }) => {
        for (const { name } of items) {
            localStorage.setItem(
                options.storageKey(name),
                options.serialize(getOwn(values, name) ?? options.fallback)
            );
        }
    },
    countsForEmpty: false,
});

/** localStorage に手動で保存しているポートフォリオのストアを同期する */
const portfolioStoreTarget = <T>(options: {
    read: () => T[];
    write: (value: T[]) => void;
}): SyncTarget<T[], PortfolioData> => ({
    collect: options.read,
    normalize: (raw) => asArray(raw as T[]),
    apply: options.write,
    countsForEmpty: true,
});

export interface BudgetData {
    /** 予算項目名 → 残高 */
    amounts: Record<string, number>;
    /** 予算項目名 → 増減履歴 */
    histories: Record<string, HistoryEntry[]>;
    /** 予算項目 */
    items: BudgetItem[];
    expenses: ExpenseItem[];
    incomes: IncomeItem[];
    activeSubscriptions: SubscriptionItem[];
    subscriptionCandidates: SubscriptionItem[];
}

export interface PortfolioData {
    stocks: Stock[];
    customAggregations: CustomAggregation[];
}

/** 家計簿の同期対象 */
const budgetTargets: SyncTargets<BudgetData> = {
    amounts: budgetByNameTarget({
        storageKey: amountStorageKey,
        read: readAmount,
        normalizeValue: (raw) =>
            typeof raw === 'number' && Number.isSafeInteger(raw) ? raw : 0,
        fallback: 0,
        serialize: String,
    }),
    histories: budgetByNameTarget<HistoryEntry[]>({
        storageKey: historyStorageKey,
        read: readHistory,
        normalizeValue: (raw) =>
            asArray(raw as HistoryEntry[]).filter(isHistoryEntry),
        fallback: [],
        serialize: (value) => JSON.stringify(value),
    }),
    items: itemsStoreTarget(useBudgetStore),
    expenses: itemsStoreTarget(useExpenseStore),
    incomes: itemsStoreTarget(useIncomeStore),
    activeSubscriptions: itemsStoreTarget(useActiveSubscriptionStore),
    subscriptionCandidates: itemsStoreTarget(useSubscriptionCandidateStore),
};

/** ポートフォリオの同期対象 */
const portfolioTargets: SyncTargets<PortfolioData> = {
    stocks: portfolioStoreTarget({
        read: () => useStocksStore.getState().stocks,
        write: (stocks) => {
            useStocksStore.setState({ stocks });
            useStocksStore.getState().saveStocks();
        },
    }),
    customAggregations: portfolioStoreTarget({
        read: () => useCustomAggregationsStore.getState().customAggregations,
        write: (customAggregations) => {
            useCustomAggregationsStore.setState({ customAggregations });
            useCustomAggregationsStore.getState().saveCustomAggregations();
        },
    }),
};

const targetEntries = <Section>(targets: SyncTargets<Section>) =>
    Object.entries(targets) as [
        keyof Section,
        SyncTarget<Section[keyof Section], Section>,
    ][];

const collectSection = <Section>(targets: SyncTargets<Section>): Section => {
    const section = {} as Section;
    for (const [key, target] of targetEntries(targets)) {
        section[key] = target.collect();
    }
    return section;
};

const normalizeSection = <Section>(
    targets: SyncTargets<Section>,
    raw: unknown
): Section => {
    const record =
        raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    const section = {} as Section;
    for (const [key, target] of targetEntries(targets)) {
        const name = key as string;
        section[key] = target.normalize(
            Object.hasOwn(record, name) ? record[name] : undefined
        );
    }
    return section;
};

const applySection = <Section>(
    targets: SyncTargets<Section>,
    section: Section
): void => {
    const entries = targetEntries(targets);
    for (const [, target] of entries) {
        target.clear?.(section);
    }
    for (const [key, target] of entries) {
        target.apply(section[key], section);
    }
};

const isSectionEmpty = <Section>(
    targets: SyncTargets<Section>,
    section: Section
): boolean =>
    targetEntries(targets).every(([key, target]) => {
        if (!target.countsForEmpty) return true;
        const value = section[key];
        return Array.isArray(value) && value.length === 0;
    });

// ---------------------------------------------------------------------------

/**
 * このデバイスの Finance 全データを集める
 */
export function collectSnapshot(): FinanceSnapshot {
    return {
        version: 2,
        budget: collectSection(budgetTargets),
        portfolio: collectSection(portfolioTargets),
        exportedAt: new Date().toISOString(),
    };
}

/**
 * スナップショットでこのデバイスの Finance 全データを置き換える。
 * 変更トリガーは鳴らさない（サーバーと同じ状態になるため）。
 */
export function applySnapshot(snapshot: FinanceSnapshot): void {
    applySection(budgetTargets, normalizeBudget(snapshot.budget));
    applySection(portfolioTargets, normalizePortfolio(snapshot.portfolio));
}

/** 同期対象にない項目（以前同期していたポートフォリオの設定・マッピングなど）は読み捨てる */
export const normalizeBudget = (raw: unknown): BudgetData =>
    normalizeSection(budgetTargets, raw);

export const normalizePortfolio = (raw: unknown): PortfolioData =>
    normalizeSection(portfolioTargets, raw);

export const isBudgetEmpty = (budget: BudgetData) =>
    isSectionEmpty(budgetTargets, budget);

export const isPortfolioEmpty = (portfolio: PortfolioData) =>
    isSectionEmpty(portfolioTargets, portfolio);

/** 同期対象のデータが何もないか */
export const isSnapshotEmpty = (snapshot: FinanceSnapshot) =>
    isBudgetEmpty(snapshot.budget) && isPortfolioEmpty(snapshot.portfolio);

/** exportedAt を除いて中身が同じか */
export const isSameContent = (a: FinanceSnapshot, b: FinanceSnapshot) =>
    JSON.stringify([a.budget, a.portfolio]) ===
    JSON.stringify([b.budget, b.portfolio]);
