import type { DatabaseSync } from 'node:sqlite';
import { ResultAsync } from 'neverthrow';
import { InternalServerError } from '../utils/errors.js';
import { getDatabase } from './db-instance.js';

// データベースの初期化
const initializeDatabase = (): void => {
    const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      email_verified INTEGER NOT NULL DEFAULT 0,
      image TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `;

    const createListItemsTable = `
    CREATE TABLE IF NOT EXISTS list_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL,
      key TEXT NOT NULL UNIQUE,
      data TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
    )
  `;

    const createEncryptedPortfoliosTable = `
    CREATE TABLE IF NOT EXISTS encrypted_portfolios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      iv TEXT NOT NULL,
      encrypted_data TEXT NOT NULL,
      auth_tag TEXT NOT NULL,
      scraped_at TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )
  `;

    const createPortfolioSnapshotsTable = `
    CREATE TABLE IF NOT EXISTS portfolio_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      iv TEXT NOT NULL,
      encrypted_data TEXT NOT NULL,
      auth_tag TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )
  `;

    const createBudgetSnapshotsTable = `
    CREATE TABLE IF NOT EXISTS budget_snapshots (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id          INTEGER NOT NULL UNIQUE,
      iv               TEXT NOT NULL,
      encrypted_data   TEXT NOT NULL,
      auth_tag         TEXT NOT NULL,
      created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )
  `;

    // 家計簿・ポートフォリオを含む Finance 全データの暗号化スナップショット。
    // revision は保存のたびに 1 ずつ増え、クライアントの楽観的ロックに使う。
    const createFinanceSnapshotsTable = `
    CREATE TABLE IF NOT EXISTS finance_snapshots (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id          INTEGER NOT NULL UNIQUE,
      iv               TEXT NOT NULL,
      encrypted_data   TEXT NOT NULL,
      auth_tag         TEXT NOT NULL,
      revision         INTEGER NOT NULL DEFAULT 1,
      created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )
  `;

    for (const sql of [
        createUsersTable,
        createListItemsTable,
        createEncryptedPortfoliosTable,
        createPortfolioSnapshotsTable,
        createBudgetSnapshotsTable,
        createFinanceSnapshotsTable,
    ]) {
        getDatabase().exec(sql);
    }
    migrateLegacyAuthSchema(getDatabase());
};

const hasColumn = (
    database: DatabaseSync,
    table: string,
    column: string
): boolean =>
    database
        .prepare('SELECT 1 FROM pragma_table_info(?) WHERE name = ?')
        .get(table, column) !== undefined;

/**
 * パスワード + JWT 時代のスキーマを Better Auth（パスキーのみ）向けに移行する。
 * users の行と id はそのまま残すので、既存データの user_id は変わらない。
 */
export const migrateLegacyAuthSchema = (database: DatabaseSync): void => {
    if (!hasColumn(database, 'users', 'email_verified')) {
        database.exec(
            'ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0'
        );
    }
    if (!hasColumn(database, 'users', 'image')) {
        database.exec('ALTER TABLE users ADD COLUMN image TEXT');
    }
    // パスワードログインは廃止したので、古いハッシュは残さない
    if (hasColumn(database, 'users', 'password_hash')) {
        database.exec('ALTER TABLE users DROP COLUMN password_hash');
    }
    database.exec('DROP TABLE IF EXISTS refresh_tokens');
    // Better Auth はメールアドレスを小文字で検索するので、旧方式で入力どおりに保存した値をそろえる
    database.exec(
        'UPDATE users SET email = lower(email) WHERE email <> lower(email)'
    );
};

// 初期化を実行（node:sqlite は同期 API なので import 時点でテーブルが揃う）
initializeDatabase();

type SqlParam = null | number | bigint | string | Uint8Array;

const toInternalError = (error: unknown) =>
    new InternalServerError(
        error instanceof Error ? error.message : String(error)
    );

/**
 * クエリを実行するヘルパー。
 * 戻り値は sqlite3 時代と同じ { lastID, changes } の形にそろえる。
 */
export function runQuery<T = void>(
    sql: string,
    params: unknown[] = []
): ResultAsync<T, InternalServerError> {
    return ResultAsync.fromPromise(
        (async () => {
            const result = getDatabase()
                .prepare(sql)
                .run(...(params as SqlParam[]));
            return {
                changes: Number(result.changes),
                lastID: Number(result.lastInsertRowid),
            } as T;
        })(),
        toInternalError
    );
}

// データを取得するヘルパー
export function getOne<T>(
    sql: string,
    params: unknown[] = []
): ResultAsync<T | null, InternalServerError> {
    return ResultAsync.fromPromise(
        // 見つからないときは sqlite3 時代と同じく undefined を返す（呼び出し側は == null で判定）
        (async () =>
            getDatabase()
                .prepare(sql)
                .get(...(params as SqlParam[])) as T | null)(),
        toInternalError
    );
}

// 複数データを取得するヘルパー
export function getMany<T>(
    sql: string,
    params: unknown[] = []
): ResultAsync<T[], InternalServerError> {
    return ResultAsync.fromPromise(
        (async () =>
            getDatabase()
                .prepare(sql)
                .all(...(params as SqlParam[])) as T[])(),
        toInternalError
    );
}

// データベース接続を閉じる関数
export const closeDatabase = (): ResultAsync<void, InternalServerError> => {
    return ResultAsync.fromPromise(
        (async () => {
            getDatabase().close();
            console.log('データベース接続を閉じました');
        })(),
        toInternalError
    );
};
