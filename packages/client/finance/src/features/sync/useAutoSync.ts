import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/shared/authStore';
import { useHasEncryptionKey } from '@/shared/encryptionKeyStore';
import { useFinanceSyncStore } from './syncStore';
import { useSyncTriggerStore } from './syncTriggerStore';

const DEBOUNCE_MS = 2000;

/**
 * Finance 全データの自動同期。
 * - ログイン済みで暗号化キーがあれば、起動時・画面復帰時・オンライン復帰時にサーバーと同期する
 * - データが変わったら debounce 後にサーバーへ送る
 */
export function useAutoSync(): void {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const hasKey = useHasEncryptionKey();
    const dataVersion = useSyncTriggerStore((s) => s.dataVersion);
    const ready = isAuthenticated && hasKey;

    // 起動時（同期できる状態になったとき）と、画面に戻ってきたときに同期
    useEffect(() => {
        if (!ready) return;
        const sync = () => useFinanceSyncStore.getState().sync();
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') sync();
        };

        sync();
        document.addEventListener('visibilitychange', onVisibilityChange);
        window.addEventListener('online', sync);
        return () => {
            document.removeEventListener(
                'visibilitychange',
                onVisibilityChange
            );
            window.removeEventListener('online', sync);
        };
    }, [ready]);

    // データ変更時に debounce して送信（初回レンダリング時の値では送らない）
    const initialVersionRef = useRef(dataVersion);
    useEffect(() => {
        if (!ready) return;
        if (dataVersion === initialVersionRef.current) return;
        const timer = setTimeout(() => {
            if (useSyncTriggerStore.getState().dirty) {
                useFinanceSyncStore.getState().push();
            }
        }, DEBOUNCE_MS);
        return () => clearTimeout(timer);
    }, [dataVersion, ready]);
}
