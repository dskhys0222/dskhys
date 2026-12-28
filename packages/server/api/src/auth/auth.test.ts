import { DatabaseSync } from 'node:sqlite';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { app } from '../app.js';
import { migrateLegacyAuthSchema } from '../database/connection.js';
import { createTestUser, loginAs } from '../test-utils/auth.js';
import { auth, issueLoginLink } from './auth.js';
import { getAuthConfig } from './config.js';

const ORIGIN = 'https://finance.example.test';

describe('認証（Better Auth）', () => {
    let userId: number;
    let cookie: string;

    beforeAll(async () => {
        userId = await createTestUser('owner@example.test', 'Owner');
        cookie = await loginAs('owner@example.test');
    });

    describe('ログインリンク', () => {
        it('既存ユーザーのセッションが既存の users.id で作られる', async () => {
            const res = await request(app)
                .get('/api/auth/get-session')
                .set('Cookie', cookie)
                .expect(200);

            expect(Number(res.body.user.id)).toBe(userId);
            expect(res.body.user.email).toBe('owner@example.test');
        });

        it('セッション Cookie は httpOnly・Secure・親ドメイン共有', async () => {
            const url = await issueLoginLink(
                'owner@example.test',
                `${ORIGIN}/`
            );
            const res = await auth.handler(new Request(url));
            const sessionCookie = res.headers
                .getSetCookie()
                .find((c) => c.includes('session_token'));

            expect(sessionCookie).toMatch(/HttpOnly/i);
            expect(sessionCookie).toMatch(/Secure/i);
            expect(sessionCookie).toMatch(/Domain=example\.test/i);
        });

        it('ログインリンクは1回しか使えない', async () => {
            const url = await issueLoginLink(
                'owner@example.test',
                `${ORIGIN}/`
            );
            await auth.handler(new Request(url));
            const second = await auth.handler(new Request(url));

            expect(
                second.headers
                    .getSetCookie()
                    .some((c) => /session_token=[^;]/.test(c))
            ).toBe(false);
        });

        it('存在しないユーザーにはリンクを発行しない（サインアップ不可）', async () => {
            await expect(
                issueLoginLink('nobody@example.test', `${ORIGIN}/`)
            ).rejects.toThrow();
        });

        it('HTTP からログインリンクは要求できない', async () => {
            const res = await request(app)
                .post('/api/auth/sign-in/magic-link')
                .set('Origin', ORIGIN)
                .send({ email: 'owner@example.test' });

            expect(res.status).toBe(404);
        });
    });

    describe('パスワード認証は無効', () => {
        it.each(['/api/auth/sign-in/email', '/api/auth/sign-up/email'])(
            '%s は使えない',
            async (path) => {
                const res = await request(app)
                    .post(path)
                    .set('Origin', ORIGIN)
                    .send({
                        email: 'owner@example.test',
                        name: 'x',
                        password: 'password123',
                    });

                expect(res.status).toBeGreaterThanOrEqual(400);
                expect(res.headers['set-cookie']).toBeUndefined();
            }
        );
    });

    describe('パスキー', () => {
        it('ログイン中なら登録オプションを取得できる', async () => {
            const res = await request(app)
                .get('/api/auth/passkey/generate-register-options')
                .set('Cookie', cookie)
                .expect(200);

            expect(res.body.rp).toEqual({ id: 'example.test', name: 'dskhys' });
            expect(res.body.challenge).toEqual(expect.any(String));
        });

        it('未ログインでは登録できない', async () => {
            const res = await request(app).get(
                '/api/auth/passkey/generate-register-options'
            );

            expect(res.status).toBe(401);
        });
    });

    describe('保護されたルート', () => {
        it('セッション Cookie で呼べる', async () => {
            await request(app)
                .get('/api/budget/snapshot')
                .set('Cookie', cookie)
                .expect((res) => expect(res.status).not.toBe(401));
        });

        it('Cookie がなければ 401', async () => {
            await request(app).get('/api/budget/snapshot').expect(401);
        });

        it('旧方式の Bearer トークンは受け付けない', async () => {
            await request(app)
                .get('/api/budget/snapshot')
                .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiJ9.e30.x')
                .expect(401);
        });
    });

    describe('API キー（mf-scraper 用）', () => {
        let key: string;

        beforeAll(async () => {
            const res = await request(app)
                .post('/api/auth/api-key/create')
                .set('Cookie', cookie)
                .set('Origin', ORIGIN)
                .send({ name: 'mf-scraper' })
                .expect(200);
            key = res.body.key;
        });

        const payload = {
            data: 'ZW5jcnlwdGVkLWRhdGE=',
            iv: 'dGVzdC1pdi1iYXNlNjQ=',
            scrapedAt: '2026-12-01T00:00:00.000Z',
            tag: 'YXV0aC10YWc=',
        };

        it('ポートフォリオのアップロードには使える', async () => {
            await request(app)
                .post('/api/portfolio/encrypted')
                .set('x-api-key', key)
                .send(payload)
                .expect(201);
        });

        it('回数制限なく繰り返し使える（定期実行で止まらない）', async () => {
            // Better Auth の既定は「24時間に10回まで」なので、それを超えて呼ぶ
            for (let i = 0; i < 12; i++) {
                await request(app)
                    .post('/api/portfolio/encrypted')
                    .set('x-api-key', key)
                    .send(payload)
                    .expect(201);
            }
        });

        it('他のルートには使えない', async () => {
            await request(app)
                .get('/api/portfolio/encrypted')
                .set('x-api-key', key)
                .expect(401);
        });

        it('不正なキーは 401', async () => {
            await request(app)
                .post('/api/portfolio/encrypted')
                .set('x-api-key', 'dskhys_invalid')
                .send(payload)
                .expect(401);
        });
    });
});

describe('getAuthConfig', () => {
    const base = { AUTH_SECRET: 'x'.repeat(32) };

    it('AUTH_SECRET がなければ例外', () => {
        expect(() => getAuthConfig({})).toThrow('AUTH_SECRET');
    });

    it('AUTH_SECRET が短すぎれば例外', () => {
        expect(() => getAuthConfig({ AUTH_SECRET: 'short' })).toThrow();
    });

    it('本番ドメインから各オリジンを組み立てる', () => {
        const config = getAuthConfig({
            ...base,
            ALLOWED_DOMAIN: 'example.com',
        });

        expect(config.baseURL).toBe('https://example.com');
        expect(config.rpID).toBe('example.com');
        expect(config.cookieDomain).toBe('example.com');
        expect(config.passkeyOrigins).toEqual(['https://finance.example.com']);
        expect(config.trustedOrigins).toContain('https://example.com');
    });

    it('localhost では Cookie ドメインを付けず、ホワイトリストを足す', () => {
        const config = getAuthConfig({
            ...base,
            AUTH_BASE_URL: 'http://localhost:3000/',
            CORS_WHITELIST: 'https://localhost:5173, https://localhost:5174/',
        });

        expect(config.baseURL).toBe('http://localhost:3000');
        expect(config.cookieDomain).toBeUndefined();
        expect(config.secureCookies).toBe(false);
        expect(config.passkeyOrigins).toContain('https://localhost:5173');
        expect(config.passkeyOrigins).toContain('https://localhost:5174');
    });
});

describe('migrateLegacyAuthSchema', () => {
    it('旧スキーマのユーザーを id を保ったまま移行する', () => {
        const legacy = new DatabaseSync(':memory:');
        legacy.exec(`
            CREATE TABLE users (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              name TEXT NOT NULL,
              email TEXT UNIQUE NOT NULL,
              password_hash TEXT NOT NULL,
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE refresh_tokens (id INTEGER PRIMARY KEY, token TEXT);
            INSERT INTO users (id, name, email, password_hash)
              VALUES (7, 'Owner', 'Owner@Example.com', '$2b$10$hash');
        `);

        migrateLegacyAuthSchema(legacy);
        // 2回目も失敗しない
        migrateLegacyAuthSchema(legacy);

        const columns = legacy
            .prepare('SELECT name FROM pragma_table_info(?)')
            .all('users')
            .map((row) => row.name);
        expect(columns).toContain('email_verified');
        expect(columns).toContain('image');
        expect(columns).not.toContain('password_hash');
        expect(
            legacy.prepare('SELECT id, email FROM users').get()
        ).toMatchObject({ email: 'owner@example.com', id: 7 });
        expect(
            legacy
                .prepare(
                    "SELECT 1 FROM sqlite_master WHERE name = 'refresh_tokens'"
                )
                .get()
        ).toBeUndefined();
    });
});
