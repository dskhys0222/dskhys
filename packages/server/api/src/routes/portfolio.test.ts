import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { runQuery } from '../database/connection.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { createTestUser, loginAs } from '../test-utils/auth.js';
import { portfolioRoutes } from './portfolio.js';

const app = express();
app.use(express.json());
app.use('/api/portfolio', portfolioRoutes);
app.use(errorHandler);

// テスト用のユーザーデータ
const testUser = {
    email: 'portfolio-test@example.com',
    name: 'Portfolio Test User',
};

let testCookie: string;

/**
 * テスト用データベースのクリーンアップ
 */
const cleanTestDatabase = async (): Promise<void> => {
    await runQuery('DELETE FROM encrypted_portfolios').match(
        () => {},
        (error) => {
            throw error;
        }
    );
    await runQuery('DELETE FROM users').match(
        () => {},
        (error) => {
            throw error;
        }
    );
};

describe('Portfolio Routes', () => {
    beforeEach(async () => {
        // 各テスト前にデータベースをクリーンアップ
        await cleanTestDatabase();

        await createTestUser(testUser.email, testUser.name);
        testCookie = await loginAs(testUser.email);
    });

    describe('POST /api/portfolio/encrypted', () => {
        const validPayload = {
            iv: 'dGVzdC1pdi1iYXNlNjQ=', // test-iv-base64
            data: 'ZW5jcnlwdGVkLWRhdGE=', // encrypted-data
            tag: 'YXV0aC10YWctYmFzZTY0', // auth-tag-base64
            scrapedAt: '2026-01-13T07:00:00.000Z',
        };

        it('認証済みユーザーが暗号化データを登録できる', async () => {
            const response = await request(app)
                .post('/api/portfolio/encrypted')
                .set('Cookie', testCookie)
                .send(validPayload);

            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe(
                'Portfolio data saved successfully'
            );
        });

        it('同じユーザーが再度登録すると上書きされる', async () => {
            // 1回目の登録
            await request(app)
                .post('/api/portfolio/encrypted')
                .set('Cookie', testCookie)
                .send(validPayload);

            // 2回目の登録（上書き）
            const updatedPayload = {
                ...validPayload,
                data: 'dXBkYXRlZC1kYXRh', // updated-data
                scrapedAt: '2026-01-14T07:00:00.000Z',
            };

            const response = await request(app)
                .post('/api/portfolio/encrypted')
                .set('Cookie', testCookie)
                .send(updatedPayload);

            expect(response.status).toBe(201);
            expect(response.body.success).toBe(true);

            // 取得して確認
            const getResponse = await request(app)
                .get('/api/portfolio/encrypted')
                .set('Cookie', testCookie);

            expect(getResponse.body.data).toBe(updatedPayload.data);
            expect(getResponse.body.scrapedAt).toBe(updatedPayload.scrapedAt);
        });

        it('認証なしでは401エラーを返す', async () => {
            const response = await request(app)
                .post('/api/portfolio/encrypted')
                .send(validPayload);

            expect(response.status).toBe(401);
        });

        it('ivが空の場合は400エラーを返す', async () => {
            const response = await request(app)
                .post('/api/portfolio/encrypted')
                .set('Cookie', testCookie)
                .send({ ...validPayload, iv: '' });

            expect(response.status).toBe(400);
        });

        it('dataが空の場合は400エラーを返す', async () => {
            const response = await request(app)
                .post('/api/portfolio/encrypted')
                .set('Cookie', testCookie)
                .send({ ...validPayload, data: '' });

            expect(response.status).toBe(400);
        });

        it('tagが空の場合は400エラーを返す', async () => {
            const response = await request(app)
                .post('/api/portfolio/encrypted')
                .set('Cookie', testCookie)
                .send({ ...validPayload, tag: '' });

            expect(response.status).toBe(400);
        });

        it('scrapedAtが不正な日時形式の場合は400エラーを返す', async () => {
            const response = await request(app)
                .post('/api/portfolio/encrypted')
                .set('Cookie', testCookie)
                .send({ ...validPayload, scrapedAt: 'invalid-date' });

            expect(response.status).toBe(400);
        });
    });

    describe('GET /api/portfolio/encrypted', () => {
        const validPayload = {
            iv: 'dGVzdC1pdi1iYXNlNjQ=',
            data: 'ZW5jcnlwdGVkLWRhdGE=',
            tag: 'YXV0aC10YWctYmFzZTY0',
            scrapedAt: '2026-01-13T07:00:00.000Z',
        };

        it('登録済みデータを取得できる', async () => {
            // 事前にデータを登録
            await request(app)
                .post('/api/portfolio/encrypted')
                .set('Cookie', testCookie)
                .send(validPayload);

            const response = await request(app)
                .get('/api/portfolio/encrypted')
                .set('Cookie', testCookie);

            expect(response.status).toBe(200);
            expect(response.body.iv).toBe(validPayload.iv);
            expect(response.body.data).toBe(validPayload.data);
            expect(response.body.tag).toBe(validPayload.tag);
            expect(response.body.scrapedAt).toBe(validPayload.scrapedAt);
            expect(response.body.updatedAt).toBeDefined();
        });

        it('データが存在しない場合は404エラーを返す', async () => {
            const response = await request(app)
                .get('/api/portfolio/encrypted')
                .set('Cookie', testCookie);

            expect(response.status).toBe(404);
            expect(response.body.error.message).toBe(
                'Portfolio data not found'
            );
        });

        it('認証なしでは401エラーを返す', async () => {
            const response = await request(app).get('/api/portfolio/encrypted');

            expect(response.status).toBe(401);
        });

        it('他のユーザーのデータは取得できない', async () => {
            // 最初のユーザーでデータを登録
            await request(app)
                .post('/api/portfolio/encrypted')
                .set('Cookie', testCookie)
                .send(validPayload);

            // 別のユーザーを作成
            await createTestUser('other@example.com', 'Other User');
            const otherCookie = await loginAs('other@example.com');

            // 別のユーザーで取得を試みる
            const response = await request(app)
                .get('/api/portfolio/encrypted')
                .set('Cookie', otherCookie);

            expect(response.status).toBe(404);
        });
    });
});
