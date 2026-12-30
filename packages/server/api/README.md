# API サーバー

認証と、クライアントで暗号化したデータの保管を受け持つ REST API（`@dskhys/api`）。
Express 5、`node:sqlite`、[Better Auth](https://www.better-auth.com)、Zod、neverthrow を使う。

- [API 仕様](../../../docs/api.yaml)（OpenAPI）
- [認証](../../../docs/auth.md)
- [データベース](../../../docs/database.md)
- [デプロイ](../../../docs/deployment.md)
- [実装の決まり](../../../.github/instructions/server.instructions.md)

## ローカルで動かす

```bash
cd packages/server/api
cp .env.example .env    # AUTH_SECRET に openssl rand -base64 48 の出力を入れる
pnpm exec tsx watch --env-file=.env src/index.ts
curl http://localhost:3001/health
```

`.env` は自動では読み込まれない。環境変数を別の方法で設定してあれば、`pnpm api dev` で起動できる。

ローカルの Finance（`https://localhost:3000`）からはログインと同期ができない。画面が HTTPS、API が HTTP なので、ブラウザがセッション Cookie を送らないため。API の動作はテストか `curl` で確かめる。

利用者の登録は [デプロイの手順](../../../docs/deployment.md#初めてのセットアップ)、環境変数の意味は [認証](../../../docs/auth.md#設定環境変数) を参照。ログインリンクは次のコマンドで発行する。

```bash
# 開発環境（packages/server/api で実行）
pnpm exec tsx --env-file=.env src/admin/issue-login-link.ts <email> [遷移先URL]
# 本番（サーバー上）
docker exec dskhys-api node packages/server/api/dist/admin/issue-login-link.js <email> [遷移先URL]
```

## スクリプト

| コマンド             | 内容                                         |
| -------------------- | -------------------------------------------- |
| `pnpm api dev`       | 開発サーバー（変更を検知して再起動する）     |
| `pnpm api test`      | テスト（1 回だけ実行。インメモリ DB を使う） |
| `pnpm api typecheck` | 型チェック                                   |
| `pnpm api build`     | `dist/` にコンパイル                         |
| `pnpm api start`     | ビルドしたものを起動                         |

## ディレクトリ構成

```txt
src/
├── index.ts       # 起動（Better Auth のマイグレーション → listen）
├── app.ts         # Express アプリの組み立て（CORS、本文の読み取り、ルートの登録）
├── admin/         # サーバー上で実行する管理コマンド
├── auth/          # Better Auth の設定
├── database/      # 接続、スキーマの作成と移行、クエリのヘルパー
├── middleware/    # 認証、エラー処理、ログ
├── repository/    # SQL を実行する関数
├── routes/        # ルート（routes/index.ts で /api の下に登録）
├── schemas/       # Zod スキーマ
├── test-utils/    # テスト用のユーザー作成とログイン
└── utils/         # エラークラス、asyncHandler、parseSchema
```
