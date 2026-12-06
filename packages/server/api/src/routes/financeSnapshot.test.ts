import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { runQuery } from '../database/connection.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { createTestUser, loginAs } from '../test-utils/auth.js';
import { financeRoutes } from './finance.js';

const app = express();
app.use(express.json());
app.use('/api/finance', financeRoutes);
app.use(errorHandler);

const testUser = {
    email: 'finance-snapshot-test@example.com',
    name: 'Finance Snapshot Test User',
};

let testCookie: string;

const cleanTestDatabase = async (): Promise<void> => {
    for (const sql of ['DELETE FROM finance_snapshots', 'DELETE FROM users']) {
        await runQuery(sql).match(
            () => {},
            (error) => {
                throw error;
            }
        );
    }
};

const payload = {
    iv: 'dGVzdC1pdi1iYXNlNjQ=',
    data: 'ZW5jcnlwdGVkLWRhdGE=',
    tag: 'YXV0aC10YWctYmFzZTY0',
};

describe('Finance Snapshot Routes', () => {
    beforeEach(async () => {
        await cleanTestDatabase();
        await createTestUser(testUser.email, testUser.name);
        testCookie = await loginAs(testUser.email);
    });

    const put = (body: object) =>
        request(app)
            .put('/api/finance/snapshot')
            .set('Cookie', testCookie)
            .send(body);

    it('未認証でのアクセスは401を返す', async () => {
        expect((await request(app).get('/api/finance/snapshot')).status).toBe(
            401
        );
        expect(
            (await request(app).put('/api/finance/snapshot').send(payload))
                .status
        ).toBe(401);
    });

    it('データなしのGETは404を返す', async () => {
        const response = await request(app)
            .get('/api/finance/snapshot')
            .set('Cookie', testCookie);
        expect(response.status).toBe(404);
    });

    it('初回作成は revision 1 で、GET で取得できる', async () => {
        const created = await put({ ...payload, baseRevision: null });
        expect(created.status).toBe(201);
        expect(created.body.revision).toBe(1);

        const response = await request(app)
            .get('/api/finance/snapshot')
            .set('Cookie', testCookie);
        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({ ...payload, revision: 1 });
        expect(response.body.updatedAt).toBeDefined();
    });

    it('revision API はリビジョンと更新日時だけを返し、なければ404', async () => {
        const revision = () =>
            request(app)
                .get('/api/finance/snapshot/revision')
                .set('Cookie', testCookie);

        expect((await revision()).status).toBe(404);

        await put(payload);
        await put({ ...payload, data: 'c2Vjb25k', baseRevision: 1 });

        const response = await revision();
        expect(response.status).toBe(200);
        expect(response.body.revision).toBe(2);
        expect(response.body.updatedAt).toBeDefined();
        expect(response.body.data).toBeUndefined();
    });

    it('revision API も未認証なら401を返す', async () => {
        const response = await request(app).get(
            '/api/finance/snapshot/revision'
        );
        expect(response.status).toBe(401);
    });

    it('baseRevision が一致すれば更新して revision を増やす', async () => {
        await put(payload);
        const response = await put({
            ...payload,
            data: 'dXBkYXRlZA==',
            baseRevision: 1,
        });
        expect(response.status).toBe(200);
        expect(response.body.revision).toBe(2);
    });

    it('baseRevision が古ければ 409 とサーバーの最新データを返す', async () => {
        await put(payload);
        await put({ ...payload, data: 'c2Vjb25k', baseRevision: 1 });

        const response = await put({
            ...payload,
            data: 'c3RhbGU=',
            baseRevision: 1,
        });
        expect(response.status).toBe(409);
        expect(response.body).toMatchObject({ data: 'c2Vjb25k', revision: 2 });
    });

    it('既にあるのに baseRevision なしで作成しようとすると 409', async () => {
        await put(payload);
        const response = await put({ ...payload, data: 'bmV3' });
        expect(response.status).toBe(409);
        expect(response.body.revision).toBe(1);
    });

    it('サーバーにないのに baseRevision 付きで保存しようとすると 409', async () => {
        const response = await put({ ...payload, baseRevision: 3 });
        expect(response.status).toBe(409);
        expect(response.body.revision).toBeUndefined();

        const get = await request(app)
            .get('/api/finance/snapshot')
            .set('Cookie', testCookie);
        expect(get.status).toBe(404);
    });

    it('スナップショットを削除する API はない', async () => {
        await put(payload);
        const response = await request(app)
            .delete('/api/finance/snapshot')
            .set('Cookie', testCookie);
        expect(response.status).toBe(404);
    });

    it('必須フィールドが欠けている場合は400を返す', async () => {
        const response = await put({ iv: 'test-iv' });
        expect(response.status).toBe(400);
    });
});
