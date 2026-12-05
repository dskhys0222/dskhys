import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// テスト環境ではインメモリDB、本番環境ではファイルDB
const isTest = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';
const dbPath = isTest
    ? ':memory:'
    : process.env.DATABASE_PATH ||
      path.join(__dirname, '../../data/database.sqlite');

// 本番環境の場合、データベースディレクトリを自動作成
if (!isTest) {
    mkdirSync(path.dirname(dbPath), { recursive: true });
}

/**
 * データベースインスタンス。
 * アプリのリポジトリと Better Auth が同じ接続を共有する。
 */
export const db = new DatabaseSync(dbPath);

// 管理コマンド（別プロセス）と同時に書き込んでも待てるようにする
db.exec('PRAGMA busy_timeout = 5000');
if (!isTest) {
    db.exec('PRAGMA journal_mode = WAL');
    console.log('データベースパス:', dbPath);
}

/**
 * データベースインスタンスを取得
 */
export const getDatabase = (): DatabaseSync => {
    return db;
};
