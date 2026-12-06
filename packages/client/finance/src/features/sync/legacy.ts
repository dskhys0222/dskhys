import type { BudgetItem } from '@/features/budget/store/budgetStore';
import type { ExpenseItem } from '@/features/budget/store/expenseStore';
import type { IncomeItem } from '@/features/budget/store/incomeStore';
import type { SubscriptionItem } from '@/features/budget/store/subscriptionStore';
import type {
    AppSettings,
    CustomAggregation,
    Stock,
    StockMapping,
} from '@/features/portfolio/types';
import {
    type BudgetData,
    type FinanceSnapshot,
    type HistoryEntry,
    isBudgetEmpty,
    isPortfolioEmpty,
    normalizeBudget,
    normalizePortfolio,
    type PortfolioData,
} from './snapshot';

/** 旧形式: /api/budget/snapshot に保存していた家計簿データ */
export interface LegacyBudgetSnapshot {
    version: number;
    budgetItems?: BudgetItem[];
    expenseItems?: ExpenseItem[];
    incomeItems?: IncomeItem[];
    activeSubscriptions?: SubscriptionItem[];
    subscriptionCandidates?: SubscriptionItem[];
    budgetAmounts?: Record<string, number>;
    budgetHistories?: Record<string, HistoryEntry[]>;
    exportedAt?: string;
}

/** 旧形式: /api/portfolio/snapshot に保存していたポートフォリオデータ */
export interface LegacyPortfolioSnapshot {
    version: string;
    stocks?: Stock[];
    customAggregations?: CustomAggregation[];
    settings?: AppSettings;
    mfMappings?: StockMapping[];
    exportedAt?: string;
}

export const budgetFromLegacy = (legacy: LegacyBudgetSnapshot): BudgetData =>
    normalizeBudget({
        items: legacy.budgetItems,
        amounts: legacy.budgetAmounts,
        histories: legacy.budgetHistories,
        expenses: legacy.expenseItems,
        incomes: legacy.incomeItems,
        activeSubscriptions: legacy.activeSubscriptions,
        subscriptionCandidates: legacy.subscriptionCandidates,
    });

export const portfolioFromLegacy = (
    legacy: LegacyPortfolioSnapshot
): PortfolioData => normalizePortfolio(legacy);

/**
 * 旧形式のサーバーデータから Finance スナップショットへ移行する。
 * このデバイスにデータがある部分はローカルを優先し、空の部分だけ旧サーバーデータで埋める。
 */
export function mergeLegacyIntoLocal(
    local: FinanceSnapshot,
    legacy: {
        budget: LegacyBudgetSnapshot | null;
        portfolio: LegacyPortfolioSnapshot | null;
    }
): FinanceSnapshot {
    const budget =
        legacy.budget && isBudgetEmpty(local.budget)
            ? budgetFromLegacy(legacy.budget)
            : local.budget;
    const portfolio =
        legacy.portfolio && isPortfolioEmpty(local.portfolio)
            ? portfolioFromLegacy(legacy.portfolio)
            : local.portfolio;
    return { ...local, budget, portfolio };
}
