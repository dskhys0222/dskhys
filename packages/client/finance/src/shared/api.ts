import { useAuthStore } from '@/shared/authStore';

/**
 * API を呼ぶ。セッション Cookie を送り、401 ならログアウト状態にする。
 */
export const apiFetch = async (
    url: string,
    options: RequestInit = {}
): Promise<Response> => {
    const response = await fetch(url, { ...options, credentials: 'include' });
    if (response.status === 401) {
        useAuthStore.getState().markSignedOut();
    }
    return response;
};
