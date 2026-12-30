# デプロイ

`main` に push すると、GitHub Actions がテスト・ビルドして VPS に配置する。全体の構成は [システム構成](architecture.md) を参照。

## ワークフロー

| ファイル         | 起動                                        | 内容                                                                                       |
| ---------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `pr-check.yaml`  | `main` 向けの PR                            | lint、全パッケージのテストとビルド                                                         |
| `deploy.yaml`    | `main` への push、手動                      | 変更のあったパッケージをデプロイする                                                       |
| `setup-ssl.yaml` | 手動                                        | SSL 証明書を取得し、自動更新を設定する                                                     |
| `publish.yaml`   | `main` への push（mf-scraper の変更）、手動 | mf-scraper を npm に公開する（[README](../packages/client/mf-scraper/README.md#リリース)） |

### deploy.yaml の流れ

```mermaid
flowchart LR
    lint["lint<br/>変更の検出"] --> test
    test --> build_api["build_api<br/>Docker Hub へ push"] --> deploy_api
    test --> build_finance["build_finance<br/>dist を作る"] --> deploy_finance
    deploy_api --> deploy_nginx
    deploy_finance --> deploy_nginx
```

- API と Finance は、関係するファイルが変わったときだけテスト・ビルド・デプロイする（対象のパスは `lint` ジョブの `Detect changes`）。手動で実行しても、変更がなければデプロイされない
- API のイメージは `dskhys0222/dskhys-api:<コミット ID の短縮形>`。サーバーの `.env` の `IMAGE_TAG` を書き換えてコンテナを作り直す
- Finance は `static/finance.tmp` に展開してから `static/finance` と入れ替える
- `deploy_nginx` は、変更がなくても毎回 `compose.yaml` と `nginx.conf` を配置して nginx を作り直す。前のジョブが失敗したときは実行しない

## GitHub Secrets

Settings → Secrets and variables → Actions に設定する。

| 名前                                  | 内容                                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------------------- |
| `SSH_PRIVATE_KEY`                     | サーバーに接続する SSH 秘密鍵。公開鍵はサーバーの `~/.ssh/authorized_keys` に追加する |
| `SSH_HOST` / `SSH_USER` / `SSH_PORT`  | 接続先。`SSH_PORT` は省略すると 22                                                    |
| `DEPLOY_PATH`                         | サーバー上の配置先の絶対パス（例 `/opt/dskhys`）                                      |
| `DOCKER_USERNAME` / `DOCKER_PASSWORD` | API のイメージを push する Docker Hub のアカウント                                    |
| `DOMAIN_NAME`                         | API のドメイン（例 `example.com`）。nginx の設定と証明書に使う                        |
| `ALLOWED_DOMAIN`                      | API の認証・CORS の基準になるドメイン。`DOMAIN_NAME` と同じ値にする                   |
| `AUTH_SECRET`                         | セッションの署名・暗号化に使う秘密値。32 文字以上（例 `openssl rand -base64 48`）     |
| `CORS_WHITELIST`                      | 追加で許可するオリジン（カンマ区切り、省略可）                                        |
| `LETSENCRYPT_EMAIL`                   | Let's Encrypt に登録するメールアドレス                                                |

SSH の鍵は `ssh-keygen -t ed25519 -f <ファイル名>` で、デプロイ専用に作る。

## 初めてのセットアップ

1. サーバー（Ubuntu Server）に Docker と Docker Compose プラグインを入れ、`SSH_USER` が sudo なしで `docker` を使えるようにする
2. `DEPLOY_PATH` のディレクトリを作り、`SSH_USER` が書き込めるようにする
3. DNS で `<domain>` と `finance.`・`budget.`・`portfolio.` の各サブドメインをサーバーに向ける（証明書がこの 4 つを含む）
4. GitHub Secrets を設定する
5. `<DEPLOY_PATH>/.env` に `AUTH_SECRET=<GitHub Secrets と同じ値>` を書く（`compose.yaml` が必須にしているため、ないと次の手順の `docker compose` が失敗する）
6. Actions から「Setup SSL Certificate」を実行する
7. API と Finance をデプロイする。変更を検出したものだけが対象なので、初回は両方の対象になるファイル（`deployment/compose.yaml` など）の変更を `main` に入れる
8. 利用者を登録する（サインアップの画面はない）

    ```bash
    docker exec dskhys-api node -e "
      const { DatabaseSync } = require('node:sqlite');
      new DatabaseSync(process.env.DATABASE_PATH)
        .prepare('INSERT INTO users (name, email) VALUES (?, ?)')
        .run(process.argv[1], process.argv[2]);
    " <名前> <メールアドレス（小文字）>
    ```

9. ログインリンクを発行して、[最初のパスキーを登録](auth.md#1-初回のパスキー登録ログインリンク)する

2 回目からの `.env` の更新は、ワークフローが行う。

## サーバー上のファイル

```txt
<DEPLOY_PATH>/
├── .env                # AUTH_SECRET、IMAGE_TAG、ALLOWED_DOMAIN など
├── compose.yaml
├── data/               # SQLite のデータベース
├── nginx/nginx.conf    # __DOMAIN_NAME__ を実際のドメインに置き換えたもの
└── static/finance/     # Finance の dist
```

証明書は Docker ボリューム `certbot-certs` にある。

## SSL 証明書

- 「Setup SSL Certificate」は、Let's Encrypt の HTTP-01 チャレンジで証明書を取得する
- **実行するたびに既存の証明書を消して取り直す。** Let's Encrypt には発行回数の制限があるので、試すときは `use_staging` を `true` にする（ブラウザでは信頼されない証明書になる）
- 更新はサーバーの cron が 12 時間ごとに `certbot renew` を実行する。cron の登録もワークフローが行う
- サブドメインを増やすときは、`setup-ssl.yaml` の `-d` と `nginx.conf` を変えて、もう一度実行する

## 確認とトラブルシューティング

```bash
cd <DEPLOY_PATH>
docker compose ps                                # 状態（api はヘルスチェック付き）
docker compose logs -f api                       # ログ
docker compose exec nginx nginx -t               # nginx の設定を確かめる
docker compose run --rm certbot certificates     # 証明書の期限
curl https://<domain>/health                     # 外からの確認
```

API のポート 3000 は公開していないので、サーバー上でも `localhost:3000` では届かない。

| 症状                                         | 確認すること                                                                   |
| -------------------------------------------- | ------------------------------------------------------------------------------ |
| API が起動しない                             | ログに `AUTH_SECRET is not set` などが出ていないか。`.env` の値                |
| `503 API service is not yet deployed` が返る | API のコンテナが動いているか                                                   |
| ブラウザで CORS のエラーになる               | `ALLOWED_DOMAIN` がドメインと一致しているか。別のドメインなら `CORS_WHITELIST` |
| Finance が古いまま                           | ヘッダーの「更新」ボタン（[アプリの更新](finance/app-update.md)）              |

## バックアップ

データベースのバックアップは自動では取っていない。WAL モードなので、API を止めてから `data/` をまるごとコピーする。

```bash
docker compose stop api && cp -a data "data.$(date +%Y%m%d)"; docker compose start api
```
