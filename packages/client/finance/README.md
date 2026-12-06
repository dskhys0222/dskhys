# Finance

家計簿（予算・収支・サブスク）とポートフォリオ（保有銘柄・集計・マネーフォワード同期）をまとめた PWA。
旧 `budget` / `portfolio` アプリを統合したもの。`https://finance.<domain>` で公開する。

## 画面構成

| パス                 | 内容                                                 |
| -------------------- | ---------------------------------------------------- |
| `/`                  | 予算（モノ・コト）の残額管理                         |
| `/history/$name`     | 予算の増減履歴                                       |
| `/cash-flow`         | 収支                                                 |
| `/subscription`      | サブスク管理                                         |
| `/portfolio`         | 保有銘柄一覧（マネーフォワードから更新）             |
| `/portfolio/summary` | 集計・リバランス・配当                               |
| `/settings`          | サーバー設定・パスキー・同期・mf-scraper 用 API キー |

ログイン（パスキー）と API URL は家計簿・ポートフォリオで共通。
暗号化キーは家計簿用とポートフォリオ用（mf-scraper と共通）を別々に設定する。

## ディレクトリ構成

```txt
src/
├── components/           # 共通 UI（ヘッダー、アカウント設定）
├── shared/               # 共通ロジック（認証ストア、API 呼び出し）
├── features/
│   ├── budget/           # 家計簿のストア・コンポーネント
│   └── portfolio/        # ポートフォリオのストア・コンポーネント
└── routes/               # TanStack Router のファイルベースルーティング
```

## 開発

```bash
# 開発サーバー起動（https://localhost:3000）
pnpm finance dev

# ビルド
pnpm finance build

# テスト
pnpm finance test
```

## 旧アプリからの移行

`budget.<domain>` / `portfolio.<domain>` は `finance.<domain>` にリダイレクトされる。
localStorage はオリジンごとに分かれるため、移行後は次の手順でサーバーからデータを取り込む。

1. 設定画面でパスキーでログイン（パスキーは親ドメインに紐づくので旧アプリのものがそのまま使える）
2. 家計簿の暗号化キーを入力して「サーバーから復元」
3. ポートフォリオの暗号化キーを入力して保存（保存するとサーバーから自動で取り込まれる）

## ドキュメント

- [ポートフォリオ要件定義](../../../docs/requirements/portfolio.md)
- [ポートフォリオ仕様](../../../docs/specifications/portfolio/app-specification.md)
- [家計簿の仕様](../../../docs/specifications/budget/)
