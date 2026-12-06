import type { Router as ExpressRouter } from 'express';
import { Router } from 'express';
import { err, ok } from 'neverthrow';
import { authenticate } from '../middleware/authenticate.js';
import { getBudgetSnapshot } from '../repository/budgetSnapshotRepository.js';
import {
    asyncHandler,
    NotFoundError,
    UnauthorizedError,
} from '../utils/errors.js';

export const budgetRoutes: ExpressRouter = Router();

/**
 * GET /api/budget/snapshot - 旧形式のバジェットスナップショットを取得
 * 認証必須。Finance スナップショットへの移行時の読み出し専用（書き込み API は廃止）
 */
budgetRoutes.get(
    '/snapshot',
    authenticate,
    asyncHandler((req, res) => {
        const userId = req.user?.userId;
        if (!userId) {
            return err(new UnauthorizedError('User not authenticated'));
        }

        return getBudgetSnapshot(userId).andThen((snapshot) => {
            if (!snapshot) {
                return err(new NotFoundError('Budget snapshot'));
            }

            return ok(
                res.json({
                    data: snapshot.encrypted_data,
                    iv: snapshot.iv,
                    tag: snapshot.auth_tag,
                    updatedAt: snapshot.updated_at,
                })
            );
        });
    })
);
