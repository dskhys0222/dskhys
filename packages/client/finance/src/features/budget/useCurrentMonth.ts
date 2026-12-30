import { useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => {
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
};

const getCurrentMonth = () => new Date().getMonth() + 1;

/**
 * 端末の日付での今月（1〜12）。
 * PWA を開いたまま月が変わっても、画面に戻ったときに更新する
 */
export const useCurrentMonth = (): number =>
    useSyncExternalStore(subscribe, getCurrentMonth);
