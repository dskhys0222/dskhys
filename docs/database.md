# データベース

SQLite（Node.js 標準の `node:sqlite`）を ORM なしで使う。

```mermaid
erDiagram
    direction LR
    users ||--o| finance_snapshots : "has"
    users ||--o| encrypted_portfolios : "has"
    users ||--o| budget_snapshots : "has"
    users ||--o| portfolio_snapshots : "has"
    users ||--o{ list_items : "owns"
    users ||--o{ session : "has"
    users ||--o{ account : "has"
    users ||--o{ passkey : "has"
    users ||--o{ apikey : "owns"

    users {
        integer id PK
        text name "NOT NULL"
        text email "UNIQUE, NOT NULL（小文字）"
        integer email_verified "NOT NULL DEFAULT 0"
        text image
        datetime created_at
        datetime updated_at
    }

    finance_snapshots {
        integer id PK
        integer user_id FK "UNIQUE, NOT NULL"
        text iv "NOT NULL"
        text encrypted_data "NOT NULL"
        text auth_tag "NOT NULL"
        integer revision "NOT NULL DEFAULT 1"
        datetime created_at
        datetime updated_at
    }

    encrypted_portfolios {
        integer id PK
        integer user_id FK "UNIQUE, NOT NULL"
        text iv "NOT NULL"
        text encrypted_data "NOT NULL"
        text auth_tag "NOT NULL"
        text scraped_at "NOT NULL"
        datetime created_at
        datetime updated_at
    }

    budget_snapshots {
        integer id PK
        integer user_id FK "UNIQUE, NOT NULL"
        text iv "NOT NULL"
        text encrypted_data "NOT NULL"
        text auth_tag "NOT NULL"
        datetime created_at
        datetime updated_at
    }

    portfolio_snapshots {
        integer id PK
        integer user_id FK "UNIQUE, NOT NULL"
        text iv "NOT NULL"
        text encrypted_data "NOT NULL"
        text auth_tag "NOT NULL"
        datetime created_at
        datetime updated_at
    }

    list_items {
        integer id PK
        integer owner_id FK "NOT NULL"
        text key "UNIQUE, NOT NULL"
        text data "NOT NULL"
        datetime created_at
        datetime updated_at
    }

    session {
        integer id PK
        integer userId FK "NOT NULL"
        text token "NOT NULL"
        date expiresAt "NOT NULL"
    }

    account {
        integer id PK
        integer userId FK "NOT NULL"
        text providerId "NOT NULL"
    }

    passkey {
        integer id PK
        integer userId FK "NOT NULL"
        text credentialID "NOT NULL"
        text publicKey "NOT NULL"
        integer counter "NOT NULL"
        text name
    }

    apikey {
        integer id PK
        text referenceId "NOT NULL（users.id。外部キー制約はない）"
        text key "NOT NULL（ハッシュ）"
        text name
        integer enabled
        date expiresAt
    }
```

## テーブルの用途

| テーブル                                                      | 用途                                                                                                                                                        |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`                                                       | 利用者。行は既存のものを使い、サインアップはない                                                                                                            |
| `finance_snapshots`                                           | Finance の全データ（暗号化済み）。`revision` は楽観的ロックに使う                                                                                           |
| `encrypted_portfolios`                                        | mf-scraper が送ったマネーフォワードのデータ（暗号化済み）                                                                                                   |
| `budget_snapshots` / `portfolio_snapshots`                    | 旧アプリのデータ。Finance への移行時に読むだけ                                                                                                              |
| `list_items`                                                  | 汎用のキーと値（`/api/item`）。Finance・mf-scraper からは使っていない                                                                                       |
| `session` / `account` / `verification` / `passkey` / `apikey` | [Better Auth](https://www.better-auth.com) が管理する。図では主な列だけを示し、`verification`（ログインリンクのトークンなど。`users` との関連なし）は省いた |

## スキーマの管理

- `users` からアプリのテーブルまでは、`packages/server/api/src/database/connection.ts` が起動時に作成する。旧スキーマ（パスワード + JWT）からの移行も同じファイルで行う
- Better Auth のテーブルは、起動時に Better Auth のマイグレーションで作成・更新する
- `user_id`・`owner_id`・`userId` の外部キーは `ON DELETE CASCADE`。`node:sqlite` では外部キー制約が既定で有効
- テストではインメモリ DB を使う。それ以外は WAL モードのファイル（場所は `DATABASE_PATH`）
