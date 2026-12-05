# ER図

```mermaid
erDiagram
    users ||--o{ session : "has"
    users ||--o{ passkey : "has"
    users ||--o{ apikey : "owns"
    users ||--o{ list_items : "owns"

    users {
        integer id PK
        string name "NOT NULL"
        string email "UNIQUE, NOT NULL（小文字）"
        integer email_verified "NOT NULL DEFAULT 0"
        string image
        datetime created_at "DEFAULT CURRENT_TIMESTAMP"
        datetime updated_at "DEFAULT CURRENT_TIMESTAMP"
    }

    session {
        integer id PK
        integer userId FK "NOT NULL, FK(users.id)"
        string token "UNIQUE, NOT NULL"
        date expiresAt "NOT NULL"
        string ipAddress
        string userAgent
    }

    passkey {
        integer id PK
        integer userId FK "NOT NULL, FK(users.id)"
        string credentialID "NOT NULL"
        string publicKey "NOT NULL"
        integer counter "NOT NULL"
        string name
    }

    apikey {
        integer id PK
        string referenceId "NOT NULL（users.id）"
        string key "NOT NULL（ハッシュ）"
        string name
        integer enabled
        date expiresAt
    }

    list_items {
        integer id PK
        integer owner_id FK "NOT NULL, FK(users.id)"
        string key "UNIQUE, NOT NULL"
        string data "NOT NULL"
        datetime created_at "DEFAULT CURRENT_TIMESTAMP"
        datetime updated_at "DEFAULT CURRENT_TIMESTAMP"
    }
```

`users`・`session`・`passkey`・`apikey` と、ここでは省略した `account`・`verification`（ログインリンクのトークン）は [Better Auth](https://www.better-auth.com) が管理します。`users` 以外のテーブルは API の起動時に Better Auth のマイグレーションで作成されます。詳しくは [認証フロー](specifications/認証フロー.md) を参照してください。
