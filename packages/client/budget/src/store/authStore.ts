import { passkeyClient } from '@better-auth/passkey/client';
import { createAuthClient } from 'better-auth/client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const createClient = (apiUrl: string) =>
    createAuthClient({
        baseURL: `${apiUrl.replace(/\/$/, '')}/api/auth`,
        // セッションは API ドメインの httpOnly Cookie で持つ
        fetchOptions: { credentials: 'include' },
        plugins: [passkeyClient()],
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
 * クライアントは https://budget.<domain> で動き、API は https://<domain> にある。
 * 新しい端末でログインリンクから来たときに URL 設定を省けるよう、既定値を推測する。
 */
export const guessApiUrl = (location: Pick<Location, 'hostname'>) => {
    const match = /^(?:budget|portfolio)\.(.+)$/.exec(location.hostname);
    return match ? `https://${match[1]}` : '';
};

interface AuthState {
    apiUrl: string;
    /** オフラインでも UI を出し分けられるよう、最後に確認した状態を保持する */
    isAuthenticated: boolean;
    email: string | null;
    signInWithPasskey: () => Promise<void>;
    refreshSession: () => Promise<void>;
    logout: () => Promise<void>;
    markSignedOut: () => void;
    setApiUrl: (url: string) => void;
}

const requireApiUrl = (apiUrl: string): string => {
    if (!apiUrl) {
        throw new Error('APIのURLが設定されていません');
    }
    return apiUrl;
};

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            apiUrl:
                typeof window === 'undefined'
                    ? ''
                    : guessApiUrl(window.location),
            isAuthenticated: false,
            email: null,

            signInWithPasskey: async () => {
                const client = getAuthClient(requireApiUrl(get().apiUrl));
                const { error } = await client.signIn.passkey();
                if (error) {
                    throw new Error(
                        error.message ?? 'パスキーでのログインに失敗しました'
                    );
                }
                await get().refreshSession();
            },

            refreshSession: async () => {
                const { apiUrl } = get();
                if (!apiUrl) return;
                const { data, error } =
                    await getAuthClient(apiUrl).getSession();
                // 通信できないとき（オフラインなど）は状態を変えない
                if (error) return;
                set({
                    email: data?.user.email ?? null,
                    isAuthenticated: data != null,
                });
            },

            logout: async () => {
                const { apiUrl } = get();
                if (apiUrl) {
                    await getAuthClient(apiUrl)
                        .signOut()
                        .catch(() => undefined);
                }
                get().markSignedOut();
            },

            markSignedOut: () => {
                set({ email: null, isAuthenticated: false });
            },

            setApiUrl: (url: string) => {
                set({ apiUrl: url });
            },
        }),
        {
            name: 'budget-auth',
            version: 1,
            // v0 はアクセストークンとリフレッシュトークンを localStorage に保存していた。
            // パスキー方式では使わないので捨て、ログインし直してもらう
            migrate: (persisted) => {
                const old = (persisted ?? {}) as { apiUrl?: string };
                return {
                    apiUrl: old.apiUrl || guessApiUrl(window.location),
                    email: null,
                    isAuthenticated: false,
                } as AuthState;
            },
            partialize: (state) => ({
                apiUrl: state.apiUrl,
                email: state.email,
                isAuthenticated: state.isAuthenticated,
            }),
        }
    )
);
