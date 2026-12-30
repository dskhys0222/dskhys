import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useSyncTriggerStore } from '@/features/sync/syncTriggerStore';
import { moveItem } from '@/shared/reorder';
import { amountStorageKey, historyStorageKey } from '../storage';

export interface BudgetItem {
    id: string;
    name: string;
}

export interface BudgetStore {
    items: BudgetItem[];
    addItem: (name: string) => void;
    /** 項目を削除し、その残高と増減履歴も消す（同じ名前の項目が残るときは、共有しているので消さない） */
    removeItem: (id: string) => void;
    /** activeId の項目を overId の項目の位置へ移す */
    reorderItems: (activeId: string, overId: string) => void;
}

export const useBudgetStore = create<BudgetStore>()(
    persist(
        (set, get) => ({
            items: [],
            addItem: (name: string) => {
                set((state: BudgetStore) => ({
                    items: [
                        ...state.items,
                        {
                            id: crypto.randomUUID(),
                            name,
                        },
                    ],
                }));
                useSyncTriggerStore.getState().markChanged();
            },
            removeItem: (id: string) => {
                const removed = get().items.find((item) => item.id === id);
                set((state: BudgetStore) => ({
                    items: state.items.filter(
                        (item: BudgetItem) => item.id !== id
                    ),
                }));
                if (
                    removed &&
                    !get().items.some((item) => item.name === removed.name)
                ) {
                    localStorage.removeItem(amountStorageKey(removed.name));
                    localStorage.removeItem(historyStorageKey(removed.name));
                }
                useSyncTriggerStore.getState().markChanged();
            },
            reorderItems: (activeId: string, overId: string) => {
                set((state: BudgetStore) => ({
                    items: moveItem(state.items, activeId, overId),
                }));
                useSyncTriggerStore.getState().markChanged();
            },
        }),
        {
            name: 'budget-store',
        }
    )
);
