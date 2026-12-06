import { useEffect, useRef } from 'react';
import { useAutoSyncTriggerStore } from '@/features/portfolio/stores/useAutoSyncTriggerStore';
import { usePortfolioSyncStore } from '@/features/portfolio/stores/usePortfolioSyncStore';
import { useAuthStore } from '@/shared/authStore';
import { useHasEncryptionKey } from '@/shared/encryptionKeyStore';

const DEBOUNCE_MS = 2000;

let autoSyncTimer: ReturnType<typeof setTimeout> | null = null;
let autoSyncScheduledVersion: string | null = null;

/**
 * データ変更時に自動同期するフック。
 * 変更トリガーが増えたときだけ debounce 後に push を実行する。
 */
export function useAutoSync(): void {
    const dataVersion = useAutoSyncTriggerStore((s) => s.dataVersion);
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const push = usePortfolioSyncStore((s) => s.push);
    const isSyncing = usePortfolioSyncStore((s) => s.isSyncing);

    const hasKey = useHasEncryptionKey();

    const hasMountedRef = useRef(false);

    useEffect(() => {
        if (!hasMountedRef.current) {
            hasMountedRef.current = true;
            autoSyncScheduledVersion = String(dataVersion);
            return;
        }

        if (!isAuthenticated || !hasKey || isSyncing) {
            if (autoSyncTimer !== null) {
                clearTimeout(autoSyncTimer);
                autoSyncTimer = null;
            }
            autoSyncScheduledVersion = null;
            return;
        }

        const triggerKey = String(dataVersion);
        if (autoSyncScheduledVersion === triggerKey) {
            return;
        }

        if (autoSyncTimer !== null) {
            clearTimeout(autoSyncTimer);
            autoSyncTimer = null;
        }

        autoSyncScheduledVersion = triggerKey;
        autoSyncTimer = setTimeout(() => {
            autoSyncTimer = null;
            autoSyncScheduledVersion = null;
            push();
        }, DEBOUNCE_MS);
    }, [dataVersion, isAuthenticated, hasKey, isSyncing, push]);

    useEffect(() => {
        return () => {
            if (autoSyncTimer !== null) {
                clearTimeout(autoSyncTimer);
                autoSyncTimer = null;
            }
            autoSyncScheduledVersion = null;
        };
    }, []);
}
