import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from './app.js';
import { runQuery } from './database/connection.js';
import { createTestUser, loginAs } from './test-utils/auth.js';

describe('Application Integration', () => {
    it('ヘルスチェックエンドポイントが正常に動作する', async () => {
        const response = await request(app).get('/health').expect(200);

        expect(response.body).toHaveProperty('status', 'OK');
        expect(response.body).toHaveProperty('timestamp');
        expect(typeof response.body.timestamp).toBe('string');
    });

    it('APIルートが正しくマウントされている', async () => {
        const response = await request(app).get('/api');

        // ルートエンドポイントは200を返す
        expect(response.status).toBe(200);
    });

    it('Finance スナップショットは既定の上限（100kb）を超える本文も受け付ける', async () => {
        // 家計簿・ポートフォリオの全データを1つで送るため。未認証なので 413 ではなく 401 になる
        const response = await request(app)
            .put('/api/finance/snapshot')
            .send({ data: 'a'.repeat(500 * 1024), iv: 'iv', tag: 'tag' });

        expect(response.status).toBe(401);
        expect(response.headers['content-type']).toMatch(/json/);
        expect(response.body.error.message).toBe('Not authenticated');
    });

    it('ログイン済みなら Finance スナップショットの大きな本文を保存できる', async () => {
        await runQuery('DELETE FROM finance_snapshots');
        await runQuery('DELETE FROM users');
        await createTestUser('large-body@example.com');
        const cookie = await loginAs('large-body@example.com');

        const response = await request(app)
            .put('/api/finance/snapshot')
            .set('Cookie', cookie)
            .send({ data: 'a'.repeat(500 * 1024), iv: 'iv', tag: 'tag' });

        expect(response.status).toBe(201);
        expect(response.headers['content-type']).toMatch(/json/);
        expect(response.body.revision).toBe(1);
    });

    it('Finance スナップショット以外は既定の上限を超える本文を受け付けない', async () => {
        const response = await request(app)
            .post('/api/item')
            .send({ data: 'a'.repeat(500 * 1024) });

        expect(response.status).toBe(413);
        expect(response.headers['content-type']).toMatch(/json/);
        expect(response.body.error.message).toEqual(expect.any(String));
    });

    it('存在しないエンドポイントは404を返す', async () => {
        const response = await request(app).get('/nonexistent');

        expect(response.status).toBe(404);
    });

    it('クライアントのサブドメインには Cookie 付きの CORS を許可する', async () => {
        const response = await request(app)
            .get('/health')
            .set('Origin', 'https://finance.example.test');

        expect(response.headers['access-control-allow-origin']).toBe(
            'https://finance.example.test'
        );
        expect(response.headers['access-control-allow-credentials']).toBe(
            'true'
        );
    });

    it('他のドメインには CORS を許可しない', async () => {
        const response = await request(app)
            .get('/health')
            .set('Origin', 'https://evil.example.com');

        expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });
});
