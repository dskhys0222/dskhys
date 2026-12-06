# API Server

dskhysプロジェクトのAPIサーバーです。

## 技術スタック

- **Runtime**: Node.js
- **Language**: TypeScript
- **Framework**: Express
- **Database**: SQLite（Node.js 標準の `node:sqlite`）
- **Authentication**: [Better Auth](https://www.better-auth.com)（パスキーのみ + mf-scraper 用 API キー）
- **Validation**: Zod
- **Testing**: Vitest + Supertest
- **Linting**: Biome

## セットアップ

### 1. 依存関係のインストール

ルートディレクトリから:

```bash
npm install
```

### 2. 環境変数の設定

```bash
cp .env.example .env
```

### 3. 開発サーバーの起動

```bash
npm run dev
```

## スクリプト

- `npm run dev` - 開発サーバーを起動（ホットリロード付き）
- `npm run build` - TypeScriptをコンパイル
- `npm start` - 本番サーバーを起動
- `npm test` - テストを実行（ウォッチモード）
- `npm run test:run` - テストを実行（1回のみ）
- `npm run typecheck` - 型チェックのみ実行

## API エンドポイント

### ヘルスチェック

- `GET /health` - サーバーの稼働状況を確認

### 認証

`/api/auth/*` は Better Auth が処理します（パスキーの登録・ログイン、`get-session`、`sign-out`、API キーの管理など）。パスワード認証とサインアップはありません。詳しくは [認証フロー](../../../docs/specifications/認証フロー.md) を参照してください。

初回のパスキー登録やパスキー紛失時は、ログインリンクを発行します。

```bash
# 開発環境
pnpm build && node dist/admin/issue-login-link.js <email> [遷移先URL]
# 本番（コンテナ内）
docker exec dskhys-api node packages/server/api/dist/admin/issue-login-link.js <email>
```

### API

- `GET /api/` - API情報を取得

詳細は [API仕様書](docs/api-specification.md) を参照してください。

## ディレクトリ構成

```txt
src/
├── index.ts              # エントリーポイント（マイグレーション後に起動）
├── app.ts                # Express アプリの組み立て
├── admin/
│   └── issue-login-link.ts  # ログインリンク発行コマンド
├── auth/
│   ├── auth.ts           # Better Auth の設定
│   └── config.ts         # 環境変数からの認証設定
├── database/
│   ├── db-instance.ts    # node:sqlite の接続（Better Auth と共有）
│   └── connection.ts     # スキーマ初期化・旧スキーマからの移行・クエリヘルパー
├── middleware/
│   ├── errorHandler.ts   # エラーハンドリングミドルウェア
│   └── authenticate.ts   # 認証ミドルウェア（セッション / API キー）
├── routes/               # 各ルート
├── schemas/
│   └── index.ts          # Zodスキーマ定義
├── test-utils/
│   └── auth.ts           # テスト用のユーザー作成・ログイン
└── utils/
    └── errors.ts         # カスタムエラークラス
```

## データベース

SQLite を使用しています（Node.js 標準の `node:sqlite`）。データベースファイルは `data/database.sqlite`（`DATABASE_PATH` で変更可）に作成されます。外部キー制約は有効です。

## 📚 ドキュメント

- [開発ガイド](docs/development-guide.md) - 開発フローと基本的な使い方
- [API仕様書](docs/api-specification.md) - エンドポイントの詳細仕様
- [エラーハンドリング](docs/error-handling.md) - エラーハンドリングシステムの詳細
- [セキュリティサマリー](docs/security-summary.md) - セキュリティ対策と推奨事項
- [認証フロー](../../docs/認証フロー.md) - 認証システムの詳細フロー
