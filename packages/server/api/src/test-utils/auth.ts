import { auth, issueLoginLink, migrateAuthSchema } from '../auth/auth.js';
import { runQuery } from '../database/connection.js';

/**
 * テスト用ユーザーを作成して id を返す
 */
export const createTestUser = async (
    email: string,
    name = 'Test User'
): Promise<number> => {
    await migrateAuthSchema();
    const result = await runQuery<{ lastID: number }>(
        'INSERT INTO users (name, email) VALUES (?, ?)',
        [name, email]
    );
    if (result.isErr()) {
        throw result.error;
    }
    return result.value.lastID;
};

/**
 * 管理コマンドと同じ経路（ログインリンク）でログインし、
 * リクエストに付ける Cookie ヘッダーの値を返す
 */
export const loginAs = async (email: string): Promise<string> => {
    const url = await issueLoginLink(email, 'https://finance.example.test/');
    const response = await auth.handler(new Request(url));
    const cookies = response.headers
        .getSetCookie()
        .map((cookie) => cookie.split(';')[0]);
    if (!cookies.some((cookie) => cookie.includes('session_token'))) {
        throw new Error(`Login failed: ${response.status}`);
    }
    return cookies.join('; ');
};
