import type { Router as ExpressRouter } from 'express';
import { Router } from 'express';
import { err, ok } from 'neverthrow';
import {
    authenticate,
    authenticateWithApiKey,
} from '../middleware/authenticate.js';
import {
    findEncryptedPortfolioByUserId,
    upsertEncryptedPortfolio,
} from '../repository/portfolioRepository.js';
import { getPortfolioSnapshot } from '../repository/portfolioSnapshotRepository.js';
import { CreateEncryptedPortfolioSchema } from '../schemas/index.js';
import {
    asyncHandler,
    NotFoundError,
    UnauthorizedError,
} from '../utils/errors.js';
import { parseSchema } from '../utils/validation.js';

export const portfolioRoutes: ExpressRouter = Router();

/**
 * POST /api/portfolio/encrypted - 暗号化ポートフォリオデータを登録
 * 認証必須（mf-scraper から API キーでも呼べる）
 */
portfolioRoutes.post(
    '/encrypted',
    authenticateWithApiKey,
    asyncHandler((req, res) => {
        const userId = req.user?.userId;
        if (!userId) {
            return err(new UnauthorizedError('User not authenticated'));
        }

        return parseSchema(
            CreateEncryptedPortfolioSchema,
            req.body
        ).asyncAndThen((input) => {
            return upsertEncryptedPortfolio(
                userId,
                input.iv,
                input.data,
                input.tag,
                input.scrapedAt
            ).map(() =>
                res.status(201).json({
                    message: 'Portfolio data saved successfully',
                    success: true,
                })
            );
        });
    })
);

/**
 * GET /api/portfolio/encrypted - 暗号化ポートフォリオデータを取得
 * 認証必須
 */
portfolioRoutes.get(
    '/encrypted',
    authenticate,
    asyncHandler((req, res) => {
        const userId = req.user?.userId;
        if (!userId) {
            return err(new UnauthorizedError('User not authenticated'));
        }

        return findEncryptedPortfolioByUserId(userId).andThen((portfolio) => {
            if (!portfolio) {
                return err(new NotFoundError('Portfolio data'));
            }

            return ok(
                res.json({
                    data: portfolio.encrypted_data,
                    iv: portfolio.iv,
                    scrapedAt: portfolio.scraped_at,
                    tag: portfolio.auth_tag,
                    updatedAt: portfolio.updated_at,
                })
            );
        });
    })
);

/**
 * GET /api/portfolio/snapshot - 旧形式のポートフォリオスナップショットを取得
 * 認証必須。Finance スナップショットへの移行時の読み出し専用（書き込み API は廃止）
 */
portfolioRoutes.get(
    '/snapshot',
    authenticate,
    asyncHandler((req, res) => {
        const userId = req.user?.userId;
        if (!userId) {
            return err(new UnauthorizedError('User not authenticated'));
        }

        return getPortfolioSnapshot(userId).andThen((snapshot) => {
            if (!snapshot) {
                return err(new NotFoundError('Portfolio snapshot'));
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
