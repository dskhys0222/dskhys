import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    initAppUpdate,
    UPDATE_CHECK_INTERVAL_MS,
    useAppUpdateStore,
} from './appUpdate';

const createServiceWorker = (controller: object | null) => {
    const update = vi.fn().mockResolvedValue(undefined);
    const container = Object.assign(new EventTarget(), {
        controller,
        getRegistration: vi.fn().mockResolvedValue({ update }),
    });
    return {
        container: container as unknown as ServiceWorkerContainer,
        update,
        takeOver: () => container.dispatchEvent(new Event('controllerchange')),
    };
};

describe('initAppUpdate', () => {
    let stop = () => {};

    beforeEach(() => {
        vi.useFakeTimers();
        useAppUpdateStore.setState({ updateReady: false });
    });

    afterEach(() => {
        stop();
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('should report an update when a new service worker takes over', () => {
        const sw = createServiceWorker({});
        stop = initAppUpdate(sw.container);
        expect(useAppUpdateStore.getState().updateReady).toBe(false);

        sw.takeOver();

        expect(useAppUpdateStore.getState().updateReady).toBe(true);
    });

    it('should not report an update when the first service worker takes over', () => {
        const sw = createServiceWorker(null);
        stop = initAppUpdate(sw.container);

        sw.takeOver();
        expect(useAppUpdateStore.getState().updateReady).toBe(false);

        sw.takeOver();
        expect(useAppUpdateStore.getState().updateReady).toBe(true);
    });

    it('should check for updates when the app becomes visible and periodically', async () => {
        const sw = createServiceWorker({});
        stop = initAppUpdate(sw.container);

        document.dispatchEvent(new Event('visibilitychange'));
        await vi.advanceTimersByTimeAsync(0);
        expect(sw.update).toHaveBeenCalledTimes(1);

        await vi.advanceTimersByTimeAsync(UPDATE_CHECK_INTERVAL_MS);
        expect(sw.update).toHaveBeenCalledTimes(2);

        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        await vi.advanceTimersByTimeAsync(UPDATE_CHECK_INTERVAL_MS);
        expect(sw.update).toHaveBeenCalledTimes(2);
    });

    it('should ignore a failed check when offline', async () => {
        const sw = createServiceWorker({});
        sw.update.mockRejectedValue(new TypeError('offline'));
        stop = initAppUpdate(sw.container);

        document.dispatchEvent(new Event('visibilitychange'));
        await vi.advanceTimersByTimeAsync(0);

        expect(sw.update).toHaveBeenCalledTimes(1);
        expect(useAppUpdateStore.getState().updateReady).toBe(false);
    });

    it('should do nothing when service workers are not available', () => {
        expect(() => initAppUpdate(undefined)()).not.toThrow();
    });
});
