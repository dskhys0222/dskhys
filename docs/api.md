# API 仕様

- 本番のベース URL: `https://<domain>`
- データ形式: JSON。本文の上限は 100KB（`PUT /api/finance/snapshot` だけ 10MB）
- 認証: セッション Cookie（`fetch` では `credentials: 'include'`）。`POST /api/portfolio/encrypted` だけは `x-api-key` ヘッダーでも呼べる

## 一覧

| メソッド | パス                             | 認証                      | 内容                                            |
| -------- | -------------------------------- | ------------------------- | ----------------------------------------------- |
| GET      | `/health`                        | なし                      | 稼働確認                                        |
| GET      | `/api/`                          | なし                      | API の情報                                      |
| 各種     | `/api/auth/*`                    | エンドポイントによる      | [認証](#認証)                                   |
| GET      | `/api/finance/snapshot`          | セッション                | Finance の全データを取得                        |
| GET      | `/api/finance/snapshot/revision` | セッション                | リビジョンだけを取得                            |
| PUT      | `/api/finance/snapshot`          | セッション                | Finance の全データを保存                        |
| GET      | `/api/portfolio/encrypted`       | セッション                | マネーフォワードのデータを取得                  |
| POST     | `/api/portfolio/encrypted`       | セッションまたは API キー | マネーフォワードのデータを登録（mf-scraper 用） |
| GET      | `/api/budget/snapshot`           | セッション                | 旧家計簿のデータを取得（移行用）                |
| GET      | `/api/portfolio/snapshot`        | セッション                | 旧ポートフォリオのデータを取得（移行用）        |
| 各種     | `/api/item/*`                    | セッション                | [汎用のキーと値](#汎用のキーと値)               |
| 各種     | `/api/users`                     | なし                      | [サンプル](#サンプルusers)                      |

## エラー

どのエンドポイントも、エラーは次の形で返す（`stack` は `NODE_ENV=development` のときだけ）。`/api/auth/*` は Better Auth の形式になる。

```json
{ "error": { "message": "Finance snapshot not found" } }
```

| コード | 意味                                         |
| ------ | -------------------------------------------- |
| 400    | 入力が正しくない                             |
| 401    | 未ログイン、セッション切れ、無効な API キー  |
| 404    | データがない                                 |
| 409    | スナップショットがほかの端末で更新されている |
| 413    | 本文が上限を超えている                       |
| 500    | サーバー内部のエラー                         |

## Finance スナップショット

`iv`・`data`・`tag` は、クライアントで暗号化した IV・暗号文・認証タグの Base64。同期の流れと `data` の中身は [データ同期](finance/data-sync.md) を参照。

### `GET /api/finance/snapshot`

```json
{
    "iv": "...",
    "data": "...",
    "tag": "...",
    "revision": 3,
    "updatedAt": "2026-01-13 15:30:00"
}
```

まだ保存していなければ 404。

### `GET /api/finance/snapshot/revision`

`{ "revision": 3, "updatedAt": "..." }` を返す。まだ保存していなければ 404。

### `PUT /api/finance/snapshot`

```json
{ "iv": "...", "data": "...", "tag": "...", "baseRevision": 3 }
```

`baseRevision` は、最後に取得・保存したリビジョン。`null` または省略は、まだ保存されていない前提での新規作成を表す。

| 結果                        | コード | 本文                                                                         |
| --------------------------- | ------ | ---------------------------------------------------------------------------- |
| 新規作成した                | 201    | `{ "success": true, "revision": 1 }`                                         |
| 更新した                    | 200    | `{ "success": true, "revision": <1 増えた値> }`                              |
| `baseRevision` が一致しない | 409    | `error` と、サーバーの最新スナップショット（`GET` と同じ項目。なければなし） |

## マネーフォワードのデータ

### `POST /api/portfolio/encrypted`

```json
{
    "iv": "...",
    "data": "...",
    "tag": "...",
    "scrapedAt": "2026-01-13T15:30:00.000Z"
}
```

1 ユーザーにつき 1 件で、既にあれば上書きする。`scrapedAt` は UTC の ISO 8601。成功すると 201 で `{ "success": true, "message": "Portfolio data saved successfully" }` を返す。

### `GET /api/portfolio/encrypted`

`{ iv, data, tag, scrapedAt, updatedAt }` を返す。なければ 404。

## 旧形式のスナップショット

`GET /api/budget/snapshot` と `GET /api/portfolio/snapshot` は `{ iv, data, tag, updatedAt }` を返す。なければ 404。Finance への移行で読むためだけに残していて、書き込みはできない。

## 汎用のキーと値

文字列を 1 件ずつ、サーバーが発行するキーで保存する。自分のデータだけを読み書きできる。今の Finance・mf-scraper からは使っていない。

| メソッド | パス                          | 入力            | 成功時の応答        |
| -------- | ----------------------------- | --------------- | ------------------- |
| POST     | `/api/item/create`            | `{ data }`      | 201 `{ data, key }` |
| GET      | `/api/item/findOne?key=<key>` |                 | `{ data, key }`     |
| GET      | `/api/item/findAll`           |                 | `[{ data, key }]`   |
| PUT      | `/api/item/update`            | `{ key, data }` | `{ message }`       |
| DELETE   | `/api/item/delete?key=<key>`  |                 | `{ message }`       |

## サンプル（users）

`GET /api/users/:id` と `POST /api/users` は、固定の値を返すだけの実装例。データベースは読み書きしない。

## 認証

`/api/auth/*` は Better Auth が処理する。仕組みは [認証](auth.md) を参照。クライアントは Better Auth のクライアントライブラリから呼ぶ。

| メソッド | パス                                              | 内容                                                | ログイン |
| -------- | ------------------------------------------------- | --------------------------------------------------- | -------- |
| GET      | `/api/auth/get-session`                           | 現在のセッションとユーザー（未ログインなら `null`） |          |
| POST     | `/api/auth/sign-out`                              | ログアウト                                          |          |
| GET      | `/api/auth/passkey/generate-authenticate-options` | パスキー認証のオプション                            |          |
| POST     | `/api/auth/passkey/verify-authentication`         | パスキーでログイン                                  |          |
| GET      | `/api/auth/passkey/generate-register-options`     | パスキー登録のオプション                            | 必要     |
| POST     | `/api/auth/passkey/verify-registration`           | パスキーの登録                                      | 必要     |
| GET      | `/api/auth/passkey/list-user-passkeys`            | 登録済みパスキーの一覧                              | 必要     |
| POST     | `/api/auth/passkey/delete-passkey`                | パスキーの削除                                      | 必要     |
| GET      | `/api/auth/magic-link/verify`                     | 管理コマンドで発行したログインリンクの検証          |          |
| POST     | `/api/auth/api-key/create`                        | mf-scraper 用 API キーの発行                        | 必要     |
| GET      | `/api/auth/api-key/list`                          | API キーの一覧                                      | 必要     |
| POST     | `/api/auth/api-key/delete`                        | API キーの削除                                      | 必要     |
