import type { Router as ExpressRouter, Response } from 'express';
import express, { Router } from 'express';
import { err, ok, okAsync } from 'neverthrow';
import { authenticate } from '../middleware/authenticate.js';
import {
    getFinanceSnapshot,
    getFinanceSnapshotRevision,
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

/** app.ts はこのパスの本文を読まない（各ルートで認証の後に読む） */
export const FINANCE_BASE_PATH = '/api/finance';

/**
 * 家計簿・ポートフォリオの全データを1つの暗号化データで送るため、既定の上限（100kb）では足りない。
 * 未認証の大きな本文を読まないよう、authenticate の後に置く
 */
const parseLargeJson = express.json({ limit: '10mb' });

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
 * GET /api/finance/snapshot/revision - Finance スナップショットのリビジョンだけを取得
 * 認証必須
 *
 * クライアントが定期的にサーバーの更新を確かめるための軽い API。
 * 本体（暗号化データ）は返さないので、リビジョンが変わったときだけ GET /snapshot で取得すればよい。
 */
financeRoutes.get(
    '/snapshot/revision',
    authenticate,
    asyncHandler((req, res) => {
        const userId = req.user?.userId;
        if (!userId) {
            return err(new UnauthorizedError('User not authenticated'));
        }

        return getFinanceSnapshotRevision(userId).andThen((snapshot) => {
            if (!snapshot) {
                return err(new NotFoundError('Finance snapshot'));
            }
            return ok(
                res.json({
                    revision: snapshot.revision,
                    updatedAt: snapshot.updated_at,
                })
            );
        });
    })
);

/**
 * PUT /api/finance/snapshot - Finance スナップショットを保存
 * 認証必須
 *
 * baseRevision がサーバーの revision と一致するときだけ保存する（楽観的ロック）。
 * baseRevision が null / 省略のときは、スナップショットがまだない場合だけ作成する。
 * 条件に合わなければ 409 とサーバーの最新スナップショット（なければなし）を返す。
 *
 * revision が同じ値で別のデータを指さないよう、スナップショットを削除する API は用意しない
 * （ユーザー削除時は外部キーでまとめて消える）。
 */
financeRoutes.put(
    '/snapshot',
    authenticate,
    parseLargeJson,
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
                    return conflict();
                });
            }
        );
    })
);
