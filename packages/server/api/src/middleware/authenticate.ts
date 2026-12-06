import { fromNodeHeaders } from 'better-auth/node';
import type { NextFunction, Request, Response } from 'express';
import { auth } from '../auth/auth.js';
import { UnauthorizedError } from '../utils/errors.js';

// Requestオブジェクトを拡張してuserプロパティを追加
declare global {
    namespace Express {
        interface Request {
            user?: {
                userId: number;
            };
        }
    }
}

export const API_KEY_HEADER = 'x-api-key';

const toUserId = (id: string): number | undefined => {
    const userId = Number(id);
    return Number.isSafeInteger(userId) && userId > 0 ? userId : undefined;
};

/**
 * 認証ミドルウェア
 * Better Auth のセッション Cookie を検証する
 */
export const authenticate = (
    req: Request,
    _res: Response,
    next: NextFunction
): void => {
    auth.api
        .getSession({ headers: fromNodeHeaders(req.headers) })
        .then((session) => {
            const userId = session ? toUserId(session.user.id) : undefined;
            if (userId === undefined) {
                next(new UnauthorizedError('Not authenticated'));
                return;
            }
            req.user = { userId };
            next();
        })
        .catch(() => next(new UnauthorizedError('Not authenticated')));
};

/**
 * セッションまたは API キー（x-api-key ヘッダー）で認証する。
 * mf-scraper のような CLI から呼ぶルートにだけ付ける。
 */
export const authenticateWithApiKey = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    const key = req.headers[API_KEY_HEADER];
    if (typeof key !== 'string' || key === '') {
        authenticate(req, res, next);
        return;
    }

    auth.api
        .verifyApiKey({ body: { key } })
        .then((result) => {
            const userId =
                result.valid && result.key
                    ? toUserId(result.key.referenceId)
                    : undefined;
            if (userId === undefined) {
                next(new UnauthorizedError('Invalid API key'));
                return;
            }
            req.user = { userId };
            next();
        })
        .catch(() => next(new UnauthorizedError('Invalid API key')));
};
