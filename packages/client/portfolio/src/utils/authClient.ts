import { apiKeyClient } from '@better-auth/api-key/client';
import { passkeyClient } from '@better-auth/passkey/client';
import { createAuthClient } from 'better-auth/client';

const createClient = (apiUrl: string) =>
    createAuthClient({
        baseURL: `${apiUrl.replace(/\/$/, '')}/api/auth`,
        // セッションは API ドメインの httpOnly Cookie で持つ
        fetchOptions: { credentials: 'include' },
        plugins: [passkeyClient(), apiKeyClient()],
    });

export type AuthClient = ReturnType<typeof createClient>;

const clients = new Map<string, AuthClient>();

/**
 * API URL ごとの Better Auth クライアント（URL は設定画面で変更できる）
 */
export const getAuthClient = (apiUrl: string): AuthClient => {
    let client = clients.get(apiUrl);
    if (!client) {
        client = createClient(apiUrl);
        clients.set(apiUrl, client);
    }
    return client;
};

/**
 * クライアントは https://portfolio.<domain> で動き、API は https://<domain> にある。
 * 新しい端末でログインリンクから来たときに URL 設定を省けるよう、既定値を推測する。
 */
export const guessApiUrl = (location: Pick<Location, 'hostname'>) => {
    const match = /^(?:budget|portfolio)\.(.+)$/.exec(location.hostname);
    return match ? `https://${match[1]}` : '';
};

/**
 * API を呼ぶ。セッション Cookie を送る。
 */
export const apiFetch = (
    apiUrl: string,
    path: string,
    init: RequestInit = {}
): Promise<Response> =>
    fetch(`${apiUrl}${path}`, { ...init, credentials: 'include' });
