import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useSyncTriggerStore } from '@/features/sync/syncTriggerStore';
import { moveItem } from '@/shared/reorder';

export interface ExpenseItem {
    id: string;
    category: string;
    name: string;
    pricePerMonth: number;
    pricePerYear: number;
    remark?: string;
}

export interface ExpenseStore {
    items: ExpenseItem[];
    addItem: (item: Omit<ExpenseItem, 'id'>) => void;
    updateItem: (id: string, item: Partial<ExpenseItem>) => void;
    removeItem: (id: string) => void;
    getTotalMonthly: () => number;
    getTotalYearly: () => number;
    /** activeId の項目を overId の項目の位置へ移す */
    reorderItems: (activeId: string, overId: string) => void;
}

export const useExpenseStore = create<ExpenseStore>()(
    persist(
        (set, get) => ({
            items: [],
            addItem: (item: Omit<ExpenseItem, 'id'>) => {
                set((state: ExpenseStore) => ({
                    items: [
                        ...state.items,
                        {
                            ...item,
                            id: crypto.randomUUID(),
                        },
                    ],
                }));
                useSyncTriggerStore.getState().markChanged();
            },
            updateItem: (id: string, item: Partial<ExpenseItem>) => {
                set((state: ExpenseStore) => ({
                    items: state.items.map((i) =>
                        i.id === id ? { ...i, ...item } : i
                    ),
                }));
                useSyncTriggerStore.getState().markChanged();
            },
            removeItem: (id: string) => {
                set((state: ExpenseStore) => ({
                    items: state.items.filter((i) => i.id !== id),
                }));
                useSyncTriggerStore.getState().markChanged();
            },
            reorderItems: (activeId: string, overId: string) => {
                set((state: ExpenseStore) => ({
                    items: moveItem(state.items, activeId, overId),
                }));
                useSyncTriggerStore.getState().markChanged();
            },
            getTotalMonthly: () => {
                return get().items.reduce(
                    (sum, item) => sum + item.pricePerMonth,
                    0
                );
            },
            getTotalYearly: () => {
                return get().items.reduce(
                    (sum, item) => sum + item.pricePerYear,
                    0
                );
            },
        }),
        {
            name: 'expense-store',
        }
    )
);
