import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from './app.js';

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
