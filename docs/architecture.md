# システム構成

利用者は 1 人。データはクライアントで暗号化してからサーバーに置くので、サーバーは中身を読めない。

## 全体像

```mermaid
flowchart LR
    subgraph Browser["ブラウザ（PC・スマホ）"]
        Finance["Finance PWA<br/>localStorage"]
    end
    subgraph Local["手元のマシン"]
        Scraper["mf-scraper（CLI）"]
    end
    MF["マネーフォワード"]
    subgraph VPS["VPS（Docker Compose）"]
        Nginx["nginx<br/>:80 / :443"]
        Static[("static/finance<br/>ビルド済みの画面")]
        API["api<br/>Express :3000"]
        DB[("data/database.sqlite")]
        Certbot["certbot<br/>証明書の操作時だけ起動"]
    end

    Scraper -->|スクレイピング| MF
    Scraper -->|"暗号化した資産データ（API キー）"| Nginx
    Finance <-->|"暗号化したスナップショット（セッション Cookie）"| Nginx
    Nginx --> Static
    Nginx -->|プロキシ| API
    API --> DB
    Certbot -.->|証明書| Nginx
```

| 要素       | 役割                                                                     | 場所                         |
| ---------- | ------------------------------------------------------------------------ | ---------------------------- |
| Finance    | 家計簿とポートフォリオの PWA。データは端末に保存し、オフラインでも使える | `packages/client/finance`    |
| mf-scraper | マネーフォワードの資産データを取得し、暗号化して API に送る CLI          | `packages/client/mf-scraper` |
| API        | 認証と、暗号化されたデータの保管                                         | `packages/server/api`        |
| nginx      | TLS の終端、Finance の配信、API へのプロキシ、旧アプリからのリダイレクト | `deployment/nginx`           |

## ドメイン

| URL                          | 内容                                             |
| ---------------------------- | ------------------------------------------------ |
| `https://<domain>`           | API                                              |
| `https://finance.<domain>`   | Finance                                          |
| `https://budget.<domain>`    | 旧アプリ。Finance の `/` へリダイレクト          |
| `https://portfolio.<domain>` | 旧アプリ。Finance の `/portfolio` へリダイレクト |

旧アプリのドメインの `/sw.js` は、端末に残った旧アプリの Service Worker を解除するスクリプトを返す（残っていると旧アプリが動き続け、リダイレクトに届かないため）。

## データの流れ

- **Finance のデータ**: 変更はまず端末の `localStorage` に保存し、暗号化した 1 つのスナップショットとしてサーバーと同期する（[データ同期](finance/data-sync.md)）
- **マネーフォワードのデータ**: mf-scraper が暗号化してサーバーに置き、Finance で「更新」を押したときに取得・復号して銘柄に反映する（[ポートフォリオ](finance/portfolio.md)）

## 暗号化

- 方式は AES-256-GCM。IV は 12 バイトで毎回ランダム、認証タグは 16 バイト。API とは IV・暗号文・認証タグを別々に Base64 でやり取りする
- キーは 64 文字の 16 進数（32 バイト）。Finance のすべての端末と mf-scraper で同じものを使う
- キーはサーバーに送らない。Finance では端末の `localStorage`、mf-scraper では設定ファイルに置く
- キーをなくすとサーバー上のデータは復号できない。端末にデータが残っていれば、新しいキーを設定して同期し直せる

ログイン（[認証](auth.md)）とは別の仕組みなので、新しい端末ではログインとキーの設定の両方が必要。
