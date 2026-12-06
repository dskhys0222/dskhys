import type { BudgetItem } from '@/features/budget/store/budgetStore';
import type { ExpenseItem } from '@/features/budget/store/expenseStore';
import type { IncomeItem } from '@/features/budget/store/incomeStore';
import type { SubscriptionItem } from '@/features/budget/store/subscriptionStore';

export interface HistoryEntry {
    id: string;
    at: string;
    kind: 'increase' | 'decrease';
    delta: number;
    after: number;
}

export interface BudgetSnapshot {
    version: number;
    budgetItems: BudgetItem[];
    expenseItems: ExpenseItem[];
    incomeItems: IncomeItem[];
    activeSubscriptions: SubscriptionItem[];
    subscriptionCandidates: SubscriptionItem[];
    budgetAmounts: Record<string, number>;
    budgetHistories: Record<string, HistoryEntry[]>;
    exportedAt: string;
}
