# dskhys

個人で使う家計簿・資産管理システムのモノレポ。クライアント、API サーバー、デプロイ設定、ドキュメントをまとめて管理する。
商用利用や第三者への提供は予定していない。

## 構成

```txt
dskhys/
├── .devcontainer/         # 開発コンテナ
├── .github/               # CI/CD と、AI エージェント向けの規約・指示
├── deployment/            # 本番用の Dockerfile・Compose・Nginx 設定
├── docs/                  # ドキュメント
└── packages/
    ├── server/api/        # REST API（@dskhys/api）
    └── client/
        ├── finance/       # 家計簿 + ポートフォリオ PWA（@dskhys/finance）
        └── mf-scraper/    # マネーフォワード取得 CLI（@dskhys/mf-scraper、npm 公開）
```

全体のつながりは [システム構成](docs/architecture.md) を参照。

## 環境構築

Node.js 26 と pnpm を使う（pnpm のバージョンは `package.json` の `packageManager` で固定）。

### 開発コンテナ（GitHub Codespaces / VS Code Dev Containers）

作成時に pnpm の有効化と `pnpm install` まで行う。

1. GitHub の「Code」→「Codespaces」から、確認したいブランチの Codespace を作成する（VS Code では「Dev Containers: Reopen in Container」）
2. `pnpm finance dev` を実行する
3. 転送されたポート 3000（「Finance (Vite)」）をブラウザで開く。開発用の自己署名証明書を使う HTTPS で転送される

### 手元のマシン

Node.js 26 を入れてから、次を実行する（Node.js 25 以降は Corepack が同梱されないため、先に入れる）。

```bash
npm install -g corepack
corepack enable
corepack install
pnpm install
```

API サーバーも動かすときは、環境変数の設定が必要。[API サーバーの README](packages/server/api/README.md) を参照。

## コマンド

```bash
pnpm lint      # Biome でチェック
pnpm format    # Biome で自動修正
pnpm test      # 全パッケージのテスト
pnpm build     # 全パッケージのビルド
pnpm check     # format + test + build

pnpm finance <script>     # @dskhys/finance のスクリプトを実行（例: pnpm finance dev）
pnpm api <script>         # @dskhys/api
pnpm mf-scraper <script>  # @dskhys/mf-scraper
```

## ドキュメント

| 文書                                               | 内容                                                             |
| -------------------------------------------------- | ---------------------------------------------------------------- |
| [システム構成](docs/architecture.md)               | 全体のつながり、データの流れ、暗号化                             |
| [認証](docs/auth.md)                               | パスキー、ログインリンク、API キー、セキュリティ対策             |
| [API 仕様](docs/api.yaml)                          | エンドポイントと入出力（OpenAPI）                                |
| [データベース](docs/database.md)                   | ER 図とテーブルの用途                                            |
| [デプロイ](docs/deployment.md)                     | CI/CD、Secrets、サーバーの準備、SSL 証明書                       |
| [家計簿の仕様](docs/finance/budget.md)             | 予算・収支・サブスク                                             |
| [ポートフォリオの仕様](docs/finance/portfolio.md)  | 銘柄・集計・リバランス・配当・マネーフォワード同期               |
| [データ同期の仕様](docs/finance/data-sync.md)      | 端末とサーバーの同期、競合の解決                                 |
| [アプリの更新の仕様](docs/finance/app-update.md)   | 新しい版への切り替え                                             |
| [Finance](packages/client/finance/README.md)       | 画面とディレクトリの構成                                         |
| [API サーバー](packages/server/api/README.md)      | ローカルでの起動とディレクトリの構成                             |
| [mf-scraper](packages/client/mf-scraper/README.md) | インストール、設定、定期実行、リリース                           |
| [開発規約](.github/copilot-instructions.md)        | 技術スタックとコーディング規約（詳細は `.github/instructions/`） |

コードを変えて文書の内容と合わなくなったら、同じ PR で文書も直す。
