import type { Router as ExpressRouter } from 'express';
import { Router } from 'express';
import { budgetRoutes } from './budget.js';
import { financeRoutes } from './finance.js';
import { itemRoutes } from './item.js';
import { portfolioRoutes } from './portfolio.js';
import { userRoutes } from './users.js';

export const router: ExpressRouter = Router();

// 基本的なルート
router.get('/', (_req, res) => {
    res.json({
        message: 'API is running',
        timestamp: new Date().toISOString(),
        version: '0.0.1',
    });
});

// ユーザールート
router.use('/users', userRoutes);

// アイテムルート
router.use('/item', itemRoutes);

// ポートフォリオルート
router.use('/portfolio', portfolioRoutes);

// バジェットルート（旧形式。Finance スナップショットへの移行時の読み出し用）
router.use('/budget', budgetRoutes);

// Finance ルート（家計簿・ポートフォリオの全データ同期）
router.use('/finance', financeRoutes);

// TODO: 他のルートを追加
// router.use('/posts', postRoutes)
