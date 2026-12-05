import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { runQuery } from '../database/connection.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { createTestUser, loginAs } from '../test-utils/auth.js';
import { itemRoutes } from './item.js';

const app = express();
app.use(express.json());
app.use('/api/item', itemRoutes);
app.use(errorHandler);

// テスト用のユーザーデータ
const testUser = {
    email: 'test@example.com',
    name: 'Test User',
};

let testCookie: string;

/**
 * テスト用データベースのクリーンアップ
 */
const cleanTestDatabase = async (): Promise<void> => {
    await runQuery('DELETE FROM list_items').match(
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

describe('Item Routes', () => {
    beforeEach(async () => {
        // 各テスト前にデータベースをクリーンアップ
        await cleanTestDatabase();

        await createTestUser(testUser.email, testUser.name);
        testCookie = await loginAs(testUser.email);
    });

    describe('POST /api/item/create', () => {
        it('should create a new list item successfully', async () => {
            const newItem = {
                data: 'test data',
            };

            const response = await request(app)
                .post('/api/item/create')
                .set('Cookie', testCookie)
                .send(newItem)
                .expect(201);

            expect(response.body).toMatchObject({
                data: newItem.data,
            });
            expect(response.body.key).toBeDefined();
            expect(response.body.owner_id).toBeUndefined();
            expect(response.body.id).toBeUndefined();
        });

        it('should fail without authentication', async () => {
            const newItem = {
                data: 'test data',
            };

            const response = await request(app)
                .post('/api/item/create')
                .send(newItem)
                .expect(401);

            expect(response.body.error.message).toContain('Not authenticated');
        });

        it('should fail with missing data', async () => {
            const newItem = {};

            const response = await request(app)
                .post('/api/item/create')
                .set('Cookie', testCookie)
                .send(newItem)
                .expect(400);

            expect(response.body.error.message).toBeDefined();
        });
    });

    describe('GET /api/item/findOne', () => {
        it('should get a list item by key successfully', async () => {
            const newItem = {
                data: 'test data',
            };

            // アイテムを作成
            const createResponse = await request(app)
                .post('/api/item/create')
                .set('Cookie', testCookie)
                .send(newItem);

            const key = createResponse.body.key;

            // アイテムを取得
            const response = await request(app)
                .get('/api/item/findOne')
                .query({ key })
                .set('Cookie', testCookie)
                .expect(200);

            expect(response.body).toMatchObject({
                data: newItem.data,
                key,
            });
            expect(response.body.owner_id).toBeUndefined();
            expect(response.body.id).toBeUndefined();
        });

        it('should fail to get non-existent item', async () => {
            const response = await request(app)
                .get('/api/item/findOne')
                .query({ key: 'non-existent-key' })
                .set('Cookie', testCookie)
                .expect(404);

            expect(response.body.error.message).toContain(
                'List item not found'
            );
        });

        it('should fail without authentication', async () => {
            const response = await request(app)
                .get('/api/item/findOne')
                .query({ key: 'test-key' })
                .expect(401);

            expect(response.body.error.message).toContain('Not authenticated');
        });

        it('should fail with missing key', async () => {
            const response = await request(app)
                .get('/api/item/findOne')
                .set('Cookie', testCookie)
                .expect(400);

            expect(response.body.error.message).toBeDefined();
        });
    });

    describe('GET /api/item/findAll', () => {
        it('should get all list items for the user', async () => {
            const items = [
                { data: 'data1' },
                { data: 'data2' },
                { data: 'data3' },
            ];

            // 複数のアイテムを作成
            for (const item of items) {
                await request(app)
                    .post('/api/item/create')
                    .set('Cookie', testCookie)
                    .send(item);
            }

            // 全アイテムを取得
            const response = await request(app)
                .get('/api/item/findAll')
                .set('Cookie', testCookie)
                .expect(200);

            expect(response.body).toHaveLength(3);
            expect(response.body[0]).toHaveProperty('key');
            expect(response.body[0]).toHaveProperty('data');
            expect(response.body[0].owner_id).toBeUndefined();
            expect(response.body[0].id).toBeUndefined();
        });

        it('should return empty array when no items exist', async () => {
            const response = await request(app)
                .get('/api/item/findAll')
                .set('Cookie', testCookie)
                .expect(200);

            expect(response.body).toEqual([]);
        });

        it('should fail without authentication', async () => {
            const response = await request(app)
                .get('/api/item/findAll')
                .expect(401);

            expect(response.body.error.message).toContain('Not authenticated');
        });
    });

    describe('PUT /api/item/update', () => {
        it('should update a list item successfully', async () => {
            const newItem = {
                data: 'original data',
            };

            // アイテムを作成
            const createResponse = await request(app)
                .post('/api/item/create')
                .set('Cookie', testCookie)
                .send(newItem);

            const key = createResponse.body.key;

            // アイテムを更新
            const updatedItem = {
                data: 'updated data',
                key,
            };

            const response = await request(app)
                .put('/api/item/update')
                .set('Cookie', testCookie)
                .send(updatedItem)
                .expect(200);

            expect(response.body.message).toContain('updated successfully');

            // 更新されたことを確認
            const getResponse = await request(app)
                .get('/api/item/findOne')
                .query({ key })
                .set('Cookie', testCookie)
                .expect(200);

            expect(getResponse.body.data).toBe('updated data');
        });

        it('should fail to update non-existent item', async () => {
            const updatedItem = {
                data: 'updated data',
                key: 'non-existent-key',
            };

            const response = await request(app)
                .put('/api/item/update')
                .set('Cookie', testCookie)
                .send(updatedItem)
                .expect(404);

            expect(response.body.error.message).toContain(
                'List item not found'
            );
        });

        it('should fail without authentication', async () => {
            const updatedItem = {
                data: 'updated data',
                key: 'test-key',
            };

            const response = await request(app)
                .put('/api/item/update')
                .send(updatedItem)
                .expect(401);

            expect(response.body.error.message).toContain('Not authenticated');
        });

        it('should fail with missing key', async () => {
            const updatedItem = {
                data: 'updated data',
            };

            const response = await request(app)
                .put('/api/item/update')
                .set('Cookie', testCookie)
                .send(updatedItem)
                .expect(400);

            expect(response.body.error.message).toBeDefined();
        });

        it('should fail with missing data', async () => {
            const updatedItem = {
                key: 'test-key',
            };

            const response = await request(app)
                .put('/api/item/update')
                .set('Cookie', testCookie)
                .send(updatedItem)
                .expect(400);

            expect(response.body.error.message).toBeDefined();
        });
    });

    describe('DELETE /api/item/delete', () => {
        it('should delete a list item successfully', async () => {
            const newItem = {
                data: 'test data',
            };

            // アイテムを作成
            const createResponse = await request(app)
                .post('/api/item/create')
                .set('Cookie', testCookie)
                .send(newItem);

            const key = createResponse.body.key;

            // アイテムを削除
            const response = await request(app)
                .delete('/api/item/delete')
                .query({ key })
                .set('Cookie', testCookie)
                .expect(200);

            expect(response.body.message).toContain('deleted successfully');

            // 削除されたことを確認
            await request(app)
                .get('/api/item/findOne')
                .query({ key })
                .set('Cookie', testCookie)
                .expect(404);
        });

        it('should fail to delete non-existent item', async () => {
            const response = await request(app)
                .delete('/api/item/delete')
                .query({ key: 'non-existent-key' })
                .set('Cookie', testCookie)
                .expect(404);

            expect(response.body.error.message).toContain(
                'List item not found'
            );
        });

        it('should fail without authentication', async () => {
            const response = await request(app)
                .delete('/api/item/delete')
                .query({ key: 'test-key' })
                .expect(401);

            expect(response.body.error.message).toContain('Not authenticated');
        });

        it('should fail with missing key', async () => {
            const response = await request(app)
                .delete('/api/item/delete')
                .set('Cookie', testCookie)
                .expect(400);

            expect(response.body.error.message).toBeDefined();
        });
    });
});
