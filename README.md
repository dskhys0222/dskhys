# dskhys

このプロジェクトは、システムのバックエンド、フロントエンド、インフラのドキュメントやソースコードなど、関連するものを一括で管理するためのものです。
このシステムは、私が個人的に使用するものであり、商用利用や第三者への提供は予定していません。

## 環境構築

1. Node.jsをインストールする

    ```ps1
    winget install -e --source winget --id OpenJS.NodeJS.LTS
    node -v
    ```
2. pnpmを有効化する（Node.js 25 以降は Corepack が同梱されないため、先に入れる）

    ```ps1
    npm install -g corepack
    corepack enable
    corepack install
    pnpm -v
    ```
3. パッケージのインストール

    ```ps1
    pnpm install
    ```

### 開発コンテナ（GitHub Codespaces / VS Code Dev Containers）

`.devcontainer/devcontainer.json` に Node.js 26（`.devcontainer/Dockerfile` でバージョン固定）の開発コンテナを定義している。作成時に pnpm を有効化し、`pnpm install` まで行う。

1. GitHub のリポジトリ画面で「Code」→「Codespaces」から、確認したいブランチの Codespace を作成する（VS Code では「Dev Containers: Reopen in Container」）
2. ターミナルで Finance クライアントを起動する

    ```bash
    pnpm finance dev
    ```

3. 転送されたポート 3000（「Finance (Vite)」）をブラウザで開く。スマホ表示は DevTools のデバイス表示で確認する

ポート 3000 は HTTPS（開発用の自己署名証明書）として転送する設定にしている。

## ディレクトリ構成

pnpm workspace を利用したモノレポとする。

```txt
dskhys/
├── .devcontainer/         # 開発環境の設定
├── .github/workflows/     # CI/CDの設定
├── docs/                  # ドキュメント
├── packages/
│   ├── server/
│   │   └── api/          # API サーバー（@dskhys/api）
│   └── client/
│       ├── finance/      # 家計簿 + ポートフォリオ PWA（@dskhys/finance）
│       └── mf-scraper/   # マネーフォワード取得 CLI（@dskhys/mf-scraper、npm 公開）
└── deployment/            # デプロイ用
```

## 基本コマンド

```bash
# linter
pnpm lint

# formatter
pnpm format

# テスト（APIサーバー）
pnpm api test

# ビルド（APIサーバー）
pnpm api build

# 開発サーバー起動（APIサーバー）
pnpm api dev

# 開発サーバー起動（Finance クライアント）
pnpm finance dev
```

## 開発規約

[開発規約](./docs/guidelines/development-guidelines.md)を参照すること。
