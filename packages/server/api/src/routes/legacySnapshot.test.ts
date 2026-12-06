import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { runQuery } from '../database/connection.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { createTestUser, loginAs } from '../test-utils/auth.js';
import { budgetRoutes } from './budget.js';
import { portfolioRoutes } from './portfolio.js';

const app = express();
app.use(express.json());
app.use('/api/budget', budgetRoutes);
app.use('/api/portfolio', portfolioRoutes);
app.use(errorHandler);

const testUser = {
    email: 'legacy-snapshot-test@example.com',
    name: 'Legacy Snapshot Test User',
};

const payload = {
    iv: 'dGVzdC1pdi1iYXNlNjQ=',
    data: 'ZW5jcnlwdGVkLWRhdGE=',
    tag: 'YXV0aC10YWctYmFzZTY0',
};

const exec = async (sql: string, params: unknown[] = []): Promise<void> => {
    await runQuery(sql, params).match(
        () => {},
        (error) => {
            throw error;
        }
    );
};

let testCookie: string;
let userId: number;

// 旧形式のスナップショットは Finance スナップショットへの移行のために読み出しだけ残している
describe.each([
    { table: 'budget_snapshots', path: '/api/budget/snapshot' },
    { table: 'portfolio_snapshots', path: '/api/portfolio/snapshot' },
])('旧形式スナップショット $path', ({ table, path }) => {
    beforeEach(async () => {
        await exec(`DELETE FROM ${table}`);
        await exec('DELETE FROM users');
        userId = await createTestUser(testUser.email, testUser.name);
        testCookie = await loginAs(testUser.email);
    });

    it('未認証のGETは401を返す', async () => {
        const response = await request(app).get(path);
        expect(response.status).toBe(401);
        expect(response.headers['content-type']).toMatch(/json/);
        expect(response.body.error.message).toBe('Not authenticated');
    });

    it('データなしのGETは404を返す', async () => {
        const response = await request(app).get(path).set('Cookie', testCookie);
        expect(response.status).toBe(404);
        expect(response.headers['content-type']).toMatch(/json/);
        expect(response.body.error.message).toMatch(/not found/i);
    });

    it('データありのGETは200とデータを返す', async () => {
        await exec(
            `INSERT INTO ${table} (user_id, iv, encrypted_data, auth_tag) VALUES (?, ?, ?, ?)`,
            [userId, payload.iv, payload.data, payload.tag]
        );

        const response = await request(app).get(path).set('Cookie', testCookie);

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toMatch(/json/);
        expect(response.body).toMatchObject(payload);
        expect(response.body.updatedAt).toBeDefined();
    });

    it('書き込み API（PUT・DELETE）は廃止されている', async () => {
        const put = await request(app)
            .put(path)
            .set('Cookie', testCookie)
            .send(payload);
        expect(put.status).toBe(404);

        const del = await request(app).delete(path).set('Cookie', testCookie);
        expect(del.status).toBe(404);
    });
});
