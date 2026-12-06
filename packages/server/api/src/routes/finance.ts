import type { Router as ExpressRouter, Response } from 'express';
import { Router } from 'express';
import { err, ok, okAsync } from 'neverthrow';
import { authenticate } from '../middleware/authenticate.js';
import {
    deleteFinanceSnapshot,
    getFinanceSnapshot,
    insertFinanceSnapshotIfAbsent,
    updateFinanceSnapshotIfRevision,
} from '../repository/financeSnapshotRepository.js';
import type { FinanceSnapshot } from '../schemas/index.js';
import { UpsertFinanceSnapshotSchema } from '../schemas/index.js';
import {
    asyncHandler,
    NotFoundError,
    UnauthorizedError,
} from '../utils/errors.js';
import { parseSchema } from '../utils/validation.js';

export const financeRoutes: ExpressRouter = Router();

const toResponseBody = (snapshot: FinanceSnapshot) => ({
    data: snapshot.encrypted_data,
    iv: snapshot.iv,
    tag: snapshot.auth_tag,
    revision: snapshot.revision,
    updatedAt: snapshot.updated_at,
});

/**
 * 競合（409）。クライアントがその場で解決できるよう、サーバーの最新スナップショットも返す。
 */
const respondConflict = (res: Response, snapshot: FinanceSnapshot | null) =>
    res.status(409).json({
        error: { message: 'Snapshot has been updated by another client' },
        ...(snapshot ? toResponseBody(snapshot) : {}),
    });

/**
 * GET /api/finance/snapshot - Finance スナップショット（家計簿・ポートフォリオの全データ）を取得
 * 認証必須
 */
financeRoutes.get(
    '/snapshot',
    authenticate,
    asyncHandler((req, res) => {
        const userId = req.user?.userId;
        if (!userId) {
            return err(new UnauthorizedError('User not authenticated'));
        }

        return getFinanceSnapshot(userId).andThen((snapshot) => {
            if (!snapshot) {
                return err(new NotFoundError('Finance snapshot'));
            }
            return ok(res.json(toResponseBody(snapshot)));
        });
    })
);

/**
 * PUT /api/finance/snapshot - Finance スナップショットを保存
 * 認証必須
 *
 * baseRevision がサーバーの revision と一致するときだけ保存する（楽観的ロック）。
 * baseRevision が null / 省略のときは、スナップショットがまだない場合だけ作成する。
 * 条件に合わなければ 409 とサーバーの最新スナップショットを返す。
 */
financeRoutes.put(
    '/snapshot',
    authenticate,
    asyncHandler((req, res) => {
        const userId = req.user?.userId;
        if (!userId) {
            return err(new UnauthorizedError('User not authenticated'));
        }

        return parseSchema(UpsertFinanceSnapshotSchema, req.body).asyncAndThen(
            (input) => {
                const create = () =>
                    insertFinanceSnapshotIfAbsent(
                        userId,
                        input.iv,
                        input.data,
                        input.tag
                    );

                const conflict = () =>
                    getFinanceSnapshot(userId).map((current) =>
                        respondConflict(res, current)
                    );

                const created = () =>
                    res.status(201).json({ success: true, revision: 1 });

                if (input.baseRevision == null) {
                    return create().andThen((result) =>
                        result.changes > 0 ? okAsync(created()) : conflict()
                    );
                }

                const baseRevision = input.baseRevision;
                return updateFinanceSnapshotIfRevision(
                    userId,
                    baseRevision,
                    input.iv,
                    input.data,
                    input.tag
                ).andThen((result) => {
                    if (result.changes > 0) {
                        return okAsync(
                            res.json({
                                success: true,
                                revision: baseRevision + 1,
                            })
                        );
                    }
                    return getFinanceSnapshot(userId).andThen((current) => {
                        if (current) {
                            return okAsync(respondConflict(res, current));
                        }
                        // サーバー側で削除されていた場合は作り直す
                        return create().andThen((retry) =>
                            retry.changes > 0 ? okAsync(created()) : conflict()
                        );
                    });
                });
            }
        );
    })
);

/**
 * DELETE /api/finance/snapshot - Finance スナップショットを削除
 * 認証必須
 */
financeRoutes.delete(
    '/snapshot',
    authenticate,
    asyncHandler((req, res) => {
        const userId = req.user?.userId;
        if (!userId) {
            return err(new UnauthorizedError('User not authenticated'));
        }

        return deleteFinanceSnapshot(userId).map(() => res.status(204).send());
    })
);
