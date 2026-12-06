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
 * ユーザーIDで Finance スナップショットのリビジョンと更新日時だけを取得（定期的な更新確認用）
 */
export const getFinanceSnapshotRevision = (userId: number) => {
    return getOne<Pick<FinanceSnapshot, 'revision' | 'updated_at'>>(
        'SELECT revision, updated_at FROM finance_snapshots WHERE user_id = ?',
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
