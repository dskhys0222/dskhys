import { getOne } from '../database/connection.js';
import type { PortfolioSnapshot } from '../schemas/index.js';

/**
 * ユーザーIDでポートフォリオスナップショットを取得
 */
export const getPortfolioSnapshot = (userId: number) => {
    return getOne<PortfolioSnapshot>(
        'SELECT * FROM portfolio_snapshots WHERE user_id = ?',
        [userId]
    );
};
