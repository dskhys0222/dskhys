# Docker Compose 設定仕様

## 概要

デプロイ環境の Docker Compose 設定仕様を定義します。

## 設定ファイル

| ファイル                  | 用途                   |
| ------------------------- | ---------------------- |
| `deployment/compose.yaml` | 通常運用（HTTPS 対応） |

## 環境変数

### 必須変数

#### AUTH_SECRET

**説明:** 認証（Better Auth）のセッション署名・暗号化に使う秘密値。32 文字以上。未設定だとコンテナが起動しない

### オプション変数

#### IMAGE_TAG

**デフォルト:** `latest`

#### ALLOWED_DOMAIN

**説明:** CORS で許可するメインドメイン。パスキーの RP ID とセッション Cookie のドメインにも使う

**デフォルト:** `localhost`

**用途:** 指定したドメイン配下のすべてのサブドメインからのリクエストを許可

#### CORS_WHITELIST

**説明:** 明示的に許可する追加オリジンのカンマ区切りリスト

**デフォルト:** 空（未設定）

## .env.production ファイル例

デプロイサーバーの `deployment/` ディレクトリに配置:

```bash
AUTH_SECRET=<openssl rand -hex 32 の出力>
ALLOWED_DOMAIN=example.com
CORS_WHITELIST=
IMAGE_TAG=latest
```

## 操作コマンド

### 起動

```bash
cd deployment
docker compose up -d
```

### 停止

```bash
docker compose down
```

### ログ確認

```bash
# 全サービス
docker compose logs -f

# API サーバー
docker compose logs -f api
```

### Nginx リロード

```bash
docker compose exec nginx nginx -s reload
```

### 環境変数変更後の再起動

```bash
docker compose up -d
```
