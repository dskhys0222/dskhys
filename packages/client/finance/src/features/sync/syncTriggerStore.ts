import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SyncTriggerState {
    /** データが変わるたびに増えるカウンタ（自動同期のきっかけ。保存しない） */
    dataVersion: number;
    /** サーバーにまだ送っていない変更があるか（リロードしても残す） */
    dirty: boolean;
    /** 家計簿・ポートフォリオのデータを変更したときに呼ぶ */
    markChanged: () => void;
    /** dataVersion 時点までの変更をサーバーに送れたら呼ぶ */
    markSynced: (syncedVersion: number) => void;
    /** サーバーのデータで置き換えたときに呼ぶ */
    markClean: () => void;
}

/**
 * Finance 全体（家計簿・ポートフォリオ）で共通の変更トラッカー
 */
export const useSyncTriggerStore = create<SyncTriggerState>()(
    persist(
        (set, get) => ({
            dataVersion: 0,
            dirty: false,
            markChanged: () =>
                set((state) => ({
                    dataVersion: state.dataVersion + 1,
                    dirty: true,
                })),
            markSynced: (syncedVersion) => {
                if (get().dataVersion === syncedVersion) {
                    set({ dirty: false });
                }
            },
            markClean: () => set({ dirty: false }),
        }),
        {
            name: 'finance-sync-dirty',
            partialize: (state) => ({ dirty: state.dirty }),
        }
    )
);
