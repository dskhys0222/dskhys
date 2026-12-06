import { getOne, runQuery } from '../database/connection.js';
import type { FinanceSnapshot } from '../schemas/index.js';

interface RunResult {
    changes: number;
    lastID: number;
}

/**
 * ユーザーIDで Finance スナップショットを取得
 */
export const getFinanceSnapshot = (userId: number) => {
    return getOne<FinanceSnapshot>(
        'SELECT * FROM finance_snapshots WHERE user_id = ?',
        [userId]
    );
};

/**
 * スナップショットがまだないときだけ作成する（revision = 1）。
 * 既にあれば changes = 0 を返す。
 */
export const insertFinanceSnapshotIfAbsent = (
    userId: number,
    iv: string,
    encryptedData: string,
    authTag: string
) => {
    return runQuery<RunResult>(
        `INSERT INTO finance_snapshots (user_id, iv, encrypted_data, auth_tag, revision)
         VALUES (?, ?, ?, ?, 1)
         ON CONFLICT(user_id) DO NOTHING`,
        [userId, iv, encryptedData, authTag]
    );
};

/**
 * サーバーのリビジョンが baseRevision と一致するときだけ更新し、リビジョンを 1 増やす。
 * 一致しなければ changes = 0 を返す。
 */
export const updateFinanceSnapshotIfRevision = (
    userId: number,
    baseRevision: number,
    iv: string,
    encryptedData: string,
    authTag: string
) => {
    return runQuery<RunResult>(
        `UPDATE finance_snapshots SET
           iv = ?,
           encrypted_data = ?,
           auth_tag = ?,
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
         WHERE user_id = ? AND revision = ?`,
        [iv, encryptedData, authTag, userId, baseRevision]
    );
};

/**
 * Finance スナップショットを削除
 */
export const deleteFinanceSnapshot = (userId: number) => {
    return runQuery('DELETE FROM finance_snapshots WHERE user_id = ?', [
        userId,
    ]);
};
