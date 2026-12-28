import { apiKey } from '@better-auth/api-key';
import { passkey } from '@better-auth/passkey';
import { betterAuth } from 'better-auth';
import { getMigrations } from 'better-auth/db/migration';
import { magicLink } from 'better-auth/plugins';
import { getOne } from '../database/connection.js';
import { getDatabase } from '../database/db-instance.js';
import {
    AUTH_BASE_PATH,
    getAuthConfig,
    MAGIC_LINK_EXPIRES_IN_SECONDS,
} from './config.js';

const config = getAuthConfig();

/**
 * ログインリンクの発行は管理コマンドからだけ許す。
 * HTTP の /sign-in/magic-link は disabledPaths で塞いだうえで、
 * 万一呼ばれても受け取り手がいなければ失敗させる。
 */
const pendingLoginLinks = new Map<string, (url: string) => void>();

export const auth = betterAuth({
    appName: 'dskhys',
    baseURL: config.baseURL,
    basePath: AUTH_BASE_PATH,
    secret: config.secret,
    database: getDatabase(),
    trustedOrigins: config.trustedOrigins,
    // パスキーのみ。パスワード認証とサインアップは使わない
    emailAndPassword: { enabled: false },
    disabledPaths: ['/sign-in/magic-link'],
    user: {
        modelName: 'users',
        fields: {
            createdAt: 'created_at',
            emailVerified: 'email_verified',
            updatedAt: 'updated_at',
        },
    },
    session: {
        expiresIn: 60 * 60 * 24 * 30, // 30日
        updateAge: 60 * 60 * 24, // 1日ごとに期限を延長
    },
    advanced: {
        // 既存テーブルの user_id は INTEGER なので、ID は DB の連番を使う
        database: { generateId: 'serial' },
        crossSubDomainCookies: config.cookieDomain
            ? { domain: config.cookieDomain, enabled: true }
            : undefined,
        useSecureCookies: config.secureCookies,
        // nginx が付け直す X-Real-IP を使う（X-Forwarded-For は偽装できる）
        ipAddress: { ipAddressHeaders: ['x-real-ip'] },
    },
    plugins: [
        passkey({
            origin: config.passkeyOrigins,
            rpID: config.rpID,
            rpName: 'dskhys',
        }),
        magicLink({
            disableSignUp: true,
            expiresIn: MAGIC_LINK_EXPIRES_IN_SECONDS,
            sendMagicLink: ({ email, url }) => {
                const deliver = pendingLoginLinks.get(email.toLowerCase());
                if (!deliver) {
                    throw new Error('Login links can only be issued by admin');
                }
                deliver(url);
            },
            storeToken: 'hashed',
        }),
        // mf-scraper 用。キーで呼べるのは requireApiKey を付けたルートだけ
        apiKey({
            defaultPrefix: 'dskhys_',
            requireName: true,
            // 既定の「24時間に10回まで」は、最後の利用から24時間空かないと回数が戻らず、
            // 定期実行の mf-scraper が累計10回で止まってしまうので使わない。
            // ここで切れば、制限付きで発行済みのキーも発行し直さずに使える
            rateLimit: { enabled: false },
        }),
    ],
});

/**
 * Better Auth のテーブル（session / passkey / apikey など）を作成・更新する
 */
export const migrateAuthSchema = async (): Promise<void> => {
    const { runMigrations } = await getMigrations(auth.options);
    await runMigrations();
};

/**
 * 1回だけ使えるログインリンクを発行する（初回のパスキー登録や紛失時の復旧用）
 */
export const issueLoginLink = async (
    email: string,
    callbackURL: string
): Promise<string> => {
    // magic link 自体は未登録のメールにもリンクを出す（使う時点で弾く）ので、先に確かめる
    const user = await getOne<{ id: number }>(
        'SELECT id FROM users WHERE email = ? COLLATE NOCASE',
        [email]
    );
    if (user.isErr() || user.value == null) {
        throw new Error(`User not found: ${email}`);
    }

    const key = email.toLowerCase();
    let issued: string | undefined;
    pendingLoginLinks.set(key, (url) => {
        issued = url;
    });
    try {
        await auth.api.signInMagicLink({
            body: { callbackURL, email },
            headers: new Headers(),
        });
    } finally {
        pendingLoginLinks.delete(key);
    }
    if (!issued) {
        throw new Error(`User not found: ${email}`);
    }
    return issued;
};
