import type { NextFunction, Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UnauthorizedError } from '../utils/errors.js';

const getSession = vi.fn();
const verifyApiKey = vi.fn();

vi.mock('../auth/auth.js', () => ({
    auth: { api: { getSession, verifyApiKey } },
}));

const { authenticate, authenticateWithApiKey } = await import(
    './authenticate.js'
);

const run = (
    middleware: typeof authenticate,
    headers: Record<string, string> = {}
) =>
    new Promise<{ req: Request; error: unknown }>((resolve) => {
        const req = { headers } as Request;
        const next: NextFunction = (error?: unknown) => resolve({ error, req });
        middleware(req, {} as Response, next);
    });

describe('authenticate', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('セッションがあれば req.user に数値の userId を入れる', async () => {
        getSession.mockResolvedValue({ user: { id: '42' } });

        const { req, error } = await run(authenticate, { cookie: 'a=b' });

        expect(error).toBeUndefined();
        expect(req.user).toEqual({ userId: 42 });
    });

    it('セッションがなければ 401', async () => {
        getSession.mockResolvedValue(null);

        const { req, error } = await run(authenticate);

        expect(error).toBeInstanceOf(UnauthorizedError);
        expect(req.user).toBeUndefined();
    });

    it('user.id が数値でなければ 401', async () => {
        getSession.mockResolvedValue({ user: { id: 'abc' } });

        const { error } = await run(authenticate);

        expect(error).toBeInstanceOf(UnauthorizedError);
    });

    it('getSession が例外を投げたら 401', async () => {
        getSession.mockRejectedValue(new Error('db down'));

        const { error } = await run(authenticate);

        expect(error).toBeInstanceOf(UnauthorizedError);
    });
});

describe('authenticateWithApiKey', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('有効な API キーなら所有者の userId を入れる', async () => {
        verifyApiKey.mockResolvedValue({
            error: null,
            key: { referenceId: '7' },
            valid: true,
        });

        const { req, error } = await run(authenticateWithApiKey, {
            'x-api-key': 'dskhys_key',
        });

        expect(verifyApiKey).toHaveBeenCalledWith({
            body: { key: 'dskhys_key' },
        });
        expect(error).toBeUndefined();
        expect(req.user).toEqual({ userId: 7 });
        expect(getSession).not.toHaveBeenCalled();
    });

    it('無効な API キーなら 401（セッションにはフォールバックしない）', async () => {
        verifyApiKey.mockResolvedValue({
            error: { code: 'INVALID_API_KEY' },
            key: null,
            valid: false,
        });

        const { error } = await run(authenticateWithApiKey, {
            'x-api-key': 'bad',
        });

        expect(error).toBeInstanceOf(UnauthorizedError);
        expect(getSession).not.toHaveBeenCalled();
    });

    it('verifyApiKey が例外を投げたら 401', async () => {
        verifyApiKey.mockRejectedValue(new Error('rate limited'));

        const { error } = await run(authenticateWithApiKey, {
            'x-api-key': 'k',
        });

        expect(error).toBeInstanceOf(UnauthorizedError);
    });

    it('API キーがなければセッションで認証する', async () => {
        getSession.mockResolvedValue({ user: { id: '3' } });

        const { req } = await run(authenticateWithApiKey);

        expect(verifyApiKey).not.toHaveBeenCalled();
        expect(req.user).toEqual({ userId: 3 });
    });
});
