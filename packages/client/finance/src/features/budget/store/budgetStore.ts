import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useSyncTriggerStore } from '@/features/sync/syncTriggerStore';
import { moveItem } from '@/shared/reorder';

export interface BudgetItem {
    id: string;
    name: string;
}

export interface BudgetStore {
    items: BudgetItem[];
    addItem: (name: string) => void;
    removeItem: (id: string) => void;
    /** activeId の項目を overId の項目の位置へ移す */
    reorderItems: (activeId: string, overId: string) => void;
}

export const useBudgetStore = create<BudgetStore>()(
    persist(
        (set) => ({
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
                set((state: BudgetStore) => ({
                    items: state.items.filter(
                        (item: BudgetItem) => item.id !== id
                    ),
                }));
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
