import { getOne } from '../database/connection.js';
import type { BudgetSnapshot } from '../schemas/index.js';

/**
 * ユーザーIDでバジェットスナップショットを取得
 */
export const getBudgetSnapshot = (userId: number) => {
    return getOne<BudgetSnapshot>(
        'SELECT * FROM budget_snapshots WHERE user_id = ?',
        [userId]
    );
};
