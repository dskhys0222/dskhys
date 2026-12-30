import { create } from 'zustand';

/** 画面を表示している間に、新しい版がないか確かめる間隔 */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

interface AppUpdateStore {
    /** 新しい版の取り込みが終わり、読み直せば切り替わる状態か */
    updateReady: boolean;
}

export const useAppUpdateStore = create<AppUpdateStore>()(() => ({
    updateReady: false,
}));

/**
 * アプリの新しい版を見つけて、更新できるようになったら知らせる。
 *
 * 画面は Service Worker が保存している版から表示するため、リロード直後は古い版のことがある。
 * 新しい版は裏で取り込まれ、終わると新しい Service Worker がこのページを引き継ぐ（controllerchange）。
 * それ以降に読み直せば新しい版が表示される。
 *
 * @returns 監視をやめる関数
 */
export function initAppUpdate(
    serviceWorker: ServiceWorkerContainer | undefined = navigator.serviceWorker
): () => void {
    if (!serviceWorker) return () => {};

    // 初回アクセスでは引き継ぎ前の Service Worker がなく、最初の引き継ぎは更新ではない
    let hadController = serviceWorker.controller !== null;
    const onControllerChange = () => {
        if (hadController) useAppUpdateStore.setState({ updateReady: true });
        hadController = true;
    };

    // ブラウザはページの読み込み時にしか確かめないので、開いたままでも気付けるようにする
    const checkForUpdate = async () => {
        if (document.visibilityState !== 'visible') return;
        try {
            const registration = await serviceWorker.getRegistration();
            await registration?.update();
        } catch {
            // オフラインなど。次の機会に確かめる
        }
    };

    serviceWorker.addEventListener('controllerchange', onControllerChange);
    document.addEventListener('visibilitychange', checkForUpdate);
    const timer = setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL_MS);
    return () => {
        serviceWorker.removeEventListener(
            'controllerchange',
            onControllerChange
        );
        document.removeEventListener('visibilitychange', checkForUpdate);
        clearInterval(timer);
    };
}
