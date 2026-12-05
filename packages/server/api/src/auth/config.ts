export const AUTH_BASE_PATH = '/api/auth';
export const MAGIC_LINK_EXPIRES_IN_SECONDS = 10 * 60;

/** クライアントのサブドメイン（https://<sub>.<ALLOWED_DOMAIN>） */
const CLIENT_SUBDOMAINS = ['budget', 'portfolio'];

export interface AuthConfig {
    secret: string;
    baseURL: string;
    /** パスキーの Relying Party ID（クライアントと API の共通の親ドメイン） */
    rpID: string;
    /** パスキーの登録・認証を許すオリジン */
    passkeyOrigins: string[];
    /** CSRF チェックやリダイレクト先として信頼するオリジン */
    trustedOrigins: string[];
    /** サブドメイン間で共有する Cookie のドメイン（localhost では使わない） */
    cookieDomain: string | undefined;
    secureCookies: boolean;
}

/**
 * 環境変数から認証設定を組み立てる。
 *
 * - AUTH_SECRET（必須）: セッションなどの署名・暗号化に使う秘密値
 * - ALLOWED_DOMAIN: 例 example.com。API は https://example.com、
 *   クライアントは https://budget.example.com などで動く前提
 * - AUTH_BASE_URL: API のオリジン。省略時は https://<ALLOWED_DOMAIN>
 * - CORS_WHITELIST: 追加で信頼するオリジン（カンマ区切り。開発用など）
 */
export const getAuthConfig = (
    env: NodeJS.ProcessEnv = process.env
): AuthConfig => {
    const secret = env.AUTH_SECRET;
    if (!secret) {
        throw new Error('AUTH_SECRET is not set');
    }
    if (secret.length < 32) {
        throw new Error('AUTH_SECRET must be at least 32 characters');
    }

    const domain = env.ALLOWED_DOMAIN || 'localhost';
    const baseURL = (env.AUTH_BASE_URL || `https://${domain}`).replace(
        /\/$/,
        ''
    );
    const whitelist = (env.CORS_WHITELIST || '')
        .split(',')
        .map((origin) => origin.trim().replace(/\/$/, ''))
        .filter(Boolean);
    const clientOrigins = CLIENT_SUBDOMAINS.map(
        (sub) => `https://${sub}.${domain}`
    );
    const origins = [...new Set([...clientOrigins, ...whitelist])];
    const isLocalhost = domain === 'localhost';

    return {
        baseURL,
        cookieDomain: isLocalhost ? undefined : domain,
        passkeyOrigins: origins,
        rpID: domain,
        secret,
        secureCookies: baseURL.startsWith('https://'),
        trustedOrigins: [...new Set([baseURL, ...origins])],
    };
};
