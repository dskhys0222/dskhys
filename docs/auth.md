# 認証

## 概要

認証は [Better Auth](https://www.better-auth.com) で行います。自前で暗号処理やトークン管理を実装しません。

| 項目              | 方式                                                                       |
| ----------------- | -------------------------------------------------------------------------- |
| ログイン          | **パスキーのみ**（WebAuthn。パスワードは使わない）                         |
| 初回登録・復旧    | サーバーの管理コマンドで発行する、1回だけ使えるログインリンク              |
| セッション        | API ドメインの httpOnly Cookie（30 日、1 日ごとに延長）                    |
| mf-scraper（CLI） | API キー（`x-api-key` ヘッダー）。ポートフォリオのアップロードだけに使える |
| サインアップ      | なし（利用者は 1 人。既存の `users` の行をそのまま使う）                   |

### 構成

- API: `https://<domain>`（Better Auth のエンドポイントは `/api/auth/*`）
- クライアント: `https://finance.<domain>`（旧 `budget.` / `portfolio.` はリダイレクト）
- パスキーの Relying Party ID は `<domain>`。サブドメインが変わっても同じパスキーを使える
- セッション Cookie は `Domain=<domain>`、`HttpOnly`、`Secure`、`SameSite=Lax`。クライアントは `credentials: 'include'` で API を呼ぶ
- CSRF 対策として、Better Auth は `trustedOrigins`（上記クライアントと `CORS_WHITELIST`）以外からの Cookie 付きリクエストを拒否する

## 1. 初回のパスキー登録（ログインリンク）

パスキーがまだない端末では、サーバー上の管理コマンドでログインリンクを発行します。HTTP からはリンクを要求できません（エンドポイントを無効化し、送信処理も管理コマンド以外では失敗させている）。

```bash
docker exec dskhys-api node packages/server/api/dist/admin/issue-login-link.js <email> [遷移先URL]
# 遷移先の既定: https://finance.<domain>/settings
```

```mermaid
sequenceDiagram
    actor User as ユーザー
    participant CLI as 管理コマンド（サーバー上）
    participant Client as クライアント
    participant API as APIサーバー

    User->>CLI: issue-login-link <email>
    CLI->>API: 登録済みユーザーか確認し、トークンを発行（10分・1回限り）
    CLI-->>User: ログインリンク
    User->>API: リンクを開く GET /api/auth/magic-link/verify
    API-->>Client: セッション Cookie を設定して設定画面へリダイレクト
    User->>Client: 「このデバイスにパスキーを追加」
    Client->>API: POST /api/auth/passkey/generate-register-options ほか
    API-->>Client: パスキーを登録
```

パスキーを全部なくしたときも同じ手順で復旧します。iCloud キーチェーンや Google パスワードマネージャーのパスキーは端末間で同期されるので、通常は不要です。

## 2. パスキーでログイン

```mermaid
sequenceDiagram
    actor User as ユーザー
    participant Client as クライアント
    participant API as APIサーバー

    User->>Client: 「パスキーでログイン」
    Client->>API: チャレンジを取得
    Client->>User: OS のパスキー認証（生体認証など）
    Client->>API: POST /api/auth/passkey/verify-authentication（署名）
    API-->>Client: セッション Cookie
```

## 3. 保護された API へのアクセス

```mermaid
sequenceDiagram
    participant Client as クライアント
    participant API as APIサーバー

    Client->>API: GET/PUT /api/finance/snapshot など（Cookie 付き）
    API->>API: authenticate ミドルウェアで auth.api.getSession()
    alt セッションが有効
        API-->>Client: 200 OK
    else 無効・期限切れ
        API-->>Client: 401 Unauthorized
        Client->>Client: ログアウト状態にして再ログインを促す
    end
```

リフレッシュトークンはありません。セッションの延長は Better Auth が Cookie で行います。

## 4. mf-scraper（API キー）

1. Finance にパスキーでログインし、**設定 → ポートフォリオ → マネーフォワード同期** の「API キーを発行」を押す
2. 表示されたキーを mf-scraper の設定ファイル `apiKey` に貼る
3. mf-scraper は `x-api-key` ヘッダーで `POST /api/portfolio/encrypted` を呼ぶ

API キーを受け付けるのは、`authenticateWithApiKey` を付けたルートだけです（現在は `POST /api/portfolio/encrypted` のみ）。その他のルートはセッションが必要です。キーはハッシュ化して保存され、画面から削除（失効）できます。有効期限と回数制限はありません（定期実行で使うため）。

## 5. ログアウト

`POST /api/auth/sign-out` でセッションを削除し、Cookie を消します。

## 認可

- 各ルートは `req.user.userId`（セッションまたは API キーの持ち主）のデータだけを読み書きする
- 家計簿・ポートフォリオのデータはクライアント側で E2E 暗号化されており、サーバーは中身を読めない（[暗号化](architecture.md#暗号化)。キーはログインとは別に各端末で設定する）

## セキュリティ対策

| 対象             | 対策                                                                                                                                                                        |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| フィッシング     | パスキーは RP ID に紐づくので、偽サイトでは使えない。パスワードがないため、漏えいや使い回しもない                                                                           |
| ログインリンク   | HTTP の `/sign-in/magic-link` は `disabledPaths` で無効。未登録のメールアドレスには発行しない。トークンはハッシュで保存する                                                 |
| CSRF             | `trustedOrigins` 以外からの Cookie 付きリクエストを Better Auth が拒否する。CORS も `<domain>` とそのサブドメイン・`CORS_WHITELIST`（と開発用の `https://localhost`）に限る |
| XSS              | セッションは httpOnly Cookie なので、JavaScript から読めない                                                                                                                |
| 総当たり         | Better Auth のレート制限（本番で有効）。IP は nginx が付け直す `X-Real-IP` から取る                                                                                         |
| API キーの漏えい | 使えるのはアップロードだけなので、データの閲覧や削除はできない                                                                                                              |

ログインリンクの URL はトークンを含むので、チャットなどに貼らない。

## 設定（環境変数）

| 変数             | 説明                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------- |
| `AUTH_SECRET`    | 必須・32 文字以上。セッションなどの署名・暗号化に使う。未設定だと起動しない           |
| `ALLOWED_DOMAIN` | 例 `example.com`。パスキーの RP ID、Cookie ドメイン、クライアントのオリジンの元になる |
| `AUTH_BASE_URL`  | API のオリジン。省略時は `https://<ALLOWED_DOMAIN>`                                   |
| `CORS_WHITELIST` | 追加で信頼するオリジン（カンマ区切り。開発用など）                                    |

## 実装の場所

| ファイル                                             | 内容                                                     |
| ---------------------------------------------------- | -------------------------------------------------------- |
| `packages/server/api/src/auth/auth.ts`               | Better Auth の設定（パスキー・ログインリンク・API キー） |
| `packages/server/api/src/auth/config.ts`             | 環境変数からの設定の組み立て                             |
| `packages/server/api/src/middleware/authenticate.ts` | `authenticate`（セッション）と `authenticateWithApiKey`  |
| `packages/server/api/src/admin/issue-login-link.ts`  | ログインリンク発行コマンド                               |
| `packages/server/api/src/database/connection.ts`     | 旧スキーマ（パスワード + JWT）からの移行                 |

## 旧方式（パスワード + JWT）からの移行

API の起動時に自動で行います。

- `users` の行と `id` はそのまま使う（予算・ポートフォリオのデータは引き継がれる）
- `users` に `email_verified` と `image` 列を追加し、`password_hash` 列を削除する
- メールアドレスを小文字にそろえる
- `refresh_tokens` テーブルを削除し、Better Auth のテーブル（`session`、`account`、`verification`、`passkey`、`apikey`）を作る

`password_hash` を削除するため、デプロイ前に DB ファイルをバックアップしてください。
