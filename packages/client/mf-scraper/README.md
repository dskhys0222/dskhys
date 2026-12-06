# mf-scraper

MoneyForward からポートフォリオデータをスクレイピングして、API サーバーに送信するバッチアプリケーション。

Playwright を使用して Chromium ブラウザで MoneyForward にアクセスし、ポートフォリオ情報を取得します。

## 機能

- 🔐 Playwright による自動スクレイピング
- 🔒 セッション管理（初回ログイン時に保存）
- 🛡️ データ暗号化（AES-256-GCM）
- 📡 REST API 経由でサーバーに送信
- ⏰ 定期実行対応（cron / systemd-timer / Docker）

## 必要なもの

- Node.js 20 以降
- Google Chrome（ログイン・スクレイピングともにインストール済みの Chrome を Playwright から操作します。Playwright 同梱ブラウザのダウンロードは不要）

Docker で動かす場合、実行するマシンに必要なのは Docker だけです（[Docker で動かす](#docker-で動かす) を参照）。

## インストール

### npm グローバルインストール

```bash
npm install -g @dskhys/mf-scraper
```

### pnpm グローバルインストール

```bash
pnpm add -g @dskhys/mf-scraper
```

### ローカル開発インストール

```bash
# リポジトリをクローン
git clone https://github.com/dskhys0222/dskhys.git
cd dskhys/packages/client/mf-scraper

# 依存関係をインストール
pnpm install

# ビルド
pnpm build

# グローバルリンク（開発時）
pnpm link --global
```

## セットアップ

### 1. 設定ファイルを作成

設定ファイルの場所：

- **Linux/macOS**: `~/.config/mf-scraper/config.json`
- **Windows**: `%USERPROFILE%\.config\mf-scraper\config.json`

必要な内容：

```json
{
    "encryptionKey": "64文字の16進数（32バイト）のキー",
    "apiUrl": "https://api.example.com",
    "apiKey": "Finance の設定画面で発行した API キー"
}
```

`apiKey` は、Finance（`https://finance.<domain>`）の **設定 → ポートフォリオ → マネーフォワード同期 → mf-scraper 用 API キー** で発行します（パスキーでログインした状態で操作）。このキーで呼べるのはポートフォリオデータのアップロードだけです。以前の `apiUsername` / `apiPassword` は使えなくなりました。

**ファイル権限の設定（Linux/macOS）:**

```bash
chmod 600 ~/.config/mf-scraper/config.json
```

### 2. MoneyForward にログイン

```bash
mf-scraper login
```

実行内容：

1. ブラウザが開く
2. メールアドレスとパスワードを入力
3. 2FA コードを入力（有効な場合）
4. ログイン完了を自動検知
5. セッション情報が `~/.config/mf-scraper/auth.json` に保存

### 3. スクレイピングを実行

```bash
mf-scraper
```

## 使用方法

### コマンド一覧

```bash
mf-scraper                 # ポートフォリオをスクレイピング（デフォルト）
mf-scraper login           # MoneyForward にログイン
mf-scraper --help          # ヘルプを表示
mf-scraper --version       # バージョンを表示
```

### スクレイピング実行

```bash
mf-scraper
```

実行内容：

1. 設定ファイルを読み込み
2. API サーバーにログイン
3. MoneyForward のログイン状態を確認
4. ポートフォリオデータを取得
5. データを AES-256-GCM で暗号化
6. API サーバーに送信

## 定期実行

### systemd-timer による定期実行（推奨）

systemd-timer は cron の代替で、ログ管理が優れています。

#### 1. サービスファイルを作成

`~/.config/systemd/user/mf-scraper.service` を作成：

```ini
[Unit]
Description=MoneyForward Portfolio Scraper
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=/home/YOUR_USERNAME/.npm-global/bin/mf-scraper
StandardOutput=journal
StandardError=journal
SyslogIdentifier=mf-scraper
```

**注意:**

- `ExecStart` は `command -v mf-scraper` で表示されるパスに置き換え

または、以下で npm の bin パスを自動で取得：

```bash
sed -i "s|ExecStart=.*|ExecStart=$(command -v mf-scraper)|" ~/.config/systemd/user/mf-scraper.service
```

#### 2. タイマーファイルを作成

`~/.config/systemd/user/mf-scraper.timer` を作成：

```ini
[Unit]
Description=MoneyForward Portfolio Scraper Timer
Requires=mf-scraper.service

[Timer]
# 毎日午前 3 時に実行
OnCalendar=*-*-* 03:00:00
# マシンがスリープ中だった場合、起動時に実行
Persistent=true

[Install]
WantedBy=timers.target
```

**タイマースケジュール例:**

```ini
# 毎日午前 3 時
OnCalendar=*-*-* 03:00:00

# 毎日午前 3 時 30 分
OnCalendar=*-*-* 03:30:00

# 毎日午前 0 時と午後 12 時
OnCalendar=*-*-* 00,12:00:00

# 毎週月曜日午前 3 時
OnCalendar=Mon *-*-* 03:00:00

# 毎月 1 日午前 3 時
OnCalendar=*-*-01 03:00:00
```

#### 3. タイマーを有効化・起動

```bash
# ユーザーサービスとして有効化
systemctl --user daemon-reload
systemctl --user enable mf-scraper.timer
systemctl --user start mf-scraper.timer

# 起動確認
systemctl --user status mf-scraper.timer
```

#### 4. 実行状況確認

```bash
# タイマーの実行履歴
journalctl --user -u mf-scraper.timer -n 10 --no-pager

# サービスの実行ログ
journalctl --user -u mf-scraper.service -n 50 --no-pager

# リアルタイム監視
journalctl --user -u mf-scraper.service -f
```

#### 5. トラブルシューティング

**タイマーが起動しない:**

```bash
# タイマーの状態確認
systemctl --user list-timers mf-scraper.timer

# サービスファイルの検証
systemd-analyze verify ~/.config/systemd/user/mf-scraper.service

# ユーザー systemd サービス有効化確認
systemctl --user is-enabled mf-scraper.timer
```

**手動テスト:**

```bash
# サービスを直接実行
systemctl --user start mf-scraper.service

# ログを確認
journalctl --user -u mf-scraper.service -n 20 --no-pager
```

### cron による定期実行（代替案）

systemd-timer の代わりに cron を使用することもできます：

```bash
# crontab エディタを開く
crontab -e

# 毎日午前 3 時に実行
0 3 * * * /usr/local/bin/mf-scraper >> ~/.local/share/mf-scraper.log 2>&1
```

**ログファイル管理（logrotate）:**

`/etc/logrotate.d/mf-scraper` を作成：

```txt
~/.local/share/mf-scraper.log {
    daily
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    create 0640 $USER $USER
}
```

### Docker で動かす

Node.js や Chrome を直接入れずに、Docker コンテナでスクレイピングを実行できます。画面のない Linux サーバー（Ubuntu Server など）での定期実行に向いています。

- コンテナで実行できるのはスクレイピング（`mf-scraper`）だけです。`mf-scraper login` はブラウザ画面が必要なため、画面のある PC で実行してください
- Google Chrome の Linux 版は x86_64 (amd64) のみのため、ARM のマシンでは動きません

`docker/` にある `Dockerfile` と `compose.yaml` を使います。

| 項目               | 内容                                                                     |
| ------------------ | ------------------------------------------------------------------------ |
| ベースイメージ     | `node:26.14.0-bookworm-slim`（digest で固定）                            |
| mf-scraper         | ビルド引数 `MF_SCRAPER_VERSION`（既定値 `0.1.0`）のバージョンを npm から |
| ブラウザ           | Google Chrome（ビルド時点の最新版）                                      |
| 実行ユーザー       | `node`（UID 1000）                                                       |
| 設定・セッション   | ホストの `./config` をコンテナの `~/.config/mf-scraper` にマウント       |

#### 1. ファイルを用意

```bash
git clone --depth 1 https://github.com/dskhys0222/dskhys.git /tmp/dskhys
cp -r /tmp/dskhys/packages/client/mf-scraper/docker ~/mf-scraper
rm -rf /tmp/dskhys
mkdir -p ~/mf-scraper/config
```

#### 2. 設定ファイルとセッション情報を配置

- `~/mf-scraper/config/config.json` を作成（内容は [設定ファイルを作成](#1-設定ファイルを作成) と同じ）
- 画面のある PC で `mf-scraper login` を実行し、できた `~/.config/mf-scraper/auth.json` を `~/mf-scraper/config/auth.json` にコピー

```bash
# 画面のある PC から
scp ~/.config/mf-scraper/auth.json USER@SERVER:~/mf-scraper/config/auth.json
```

```bash
# サーバーで
chmod 700 ~/mf-scraper/config
chmod 600 ~/mf-scraper/config/*.json
```

コンテナは UID 1000 で動きます。`id -u` が `1000` でない場合は、`sudo chown -R 1000:1000 ~/mf-scraper/config` で所有者を合わせてください。

#### 3. ビルドして実行

```bash
cd ~/mf-scraper
docker compose build
docker compose run --rm mf-scraper
```

`=== 処理完了 ===` と表示されれば成功です。

#### 4. cron で定期実行

`docker` コマンドを sudo なしで使えるようにしておきます（反映には再ログインが必要）。

```bash
sudo usermod -aG docker $USER
```

`crontab -e` で次を追加します（毎日午前 3 時、ログは `~/mf-scraper/scraper.log`）。

```txt
0 3 * * * cd $HOME/mf-scraper && /usr/bin/docker compose run --rm mf-scraper >> $HOME/mf-scraper/scraper.log 2>&1
```

cron の時刻はホストのタイムゾーンで解釈されます。日本時間にするには `sudo timedatectl set-timezone Asia/Tokyo` を実行します。

#### 5. 運用

- **セッション期限切れ**: 画面のある PC で `mf-scraper login` をやり直し、`auth.json` を `~/mf-scraper/config/` に上書きコピーします（イメージの再ビルドは不要）
- **mf-scraper の更新**: `Dockerfile` の `MF_SCRAPER_VERSION` を書き換えて `docker compose build` を実行します
- **Node.js / Chrome の更新**: `docker compose build --no-cache` で作り直します（Node.js を上げるときは `FROM` のタグと digest も書き換える）

## トラブルシューティング

### コマンドが見つからない

```bash
# npm のグローバル bin ディレクトリを確認
echo "$(npm prefix -g)/bin"

# PATH に含まれているか確認
echo $PATH | grep -o '[^:]*npm[^:]*'
```

**解決方法（Linux/macOS）:**

```bash
# ~/.bashrc または ~/.zshrc に追加
export PATH="$(npm prefix -g)/bin:$PATH"

# 再度ログインするか、以下で再読み込み
source ~/.bashrc  # または source ~/.zshrc
```

### ブラウザが起動しない

`Chromium distribution 'chrome' is not found` などと表示される場合は、Google Chrome をインストールしてください。
mf-scraper は Playwright 同梱のブラウザではなく、インストール済みの Google Chrome を使います。

### セッションが期限切れ

```bash
# ログイン情報を更新
mf-scraper login
```

### systemd-timer が実行されない

**サービスファイルの ExecStart パスが間違っている:**

```bash
# 実際のパスを確認
command -v mf-scraper

# サービスファイルを更新
nano ~/.config/systemd/user/mf-scraper.service
# ExecStart=/full/path/to/mf-scraper に修正

# 再読み込みして起動
systemctl --user daemon-reload
systemctl --user restart mf-scraper.timer
```

### ログが表示されない

```bash
# journald がユーザーログを記録しているか確認
journalctl --user -n 10

# システムジャーナルを確認
sudo journalctl -u mf-scraper.timer -n 10
```

## セキュリティ

### 設定ファイルの保護

```bash
# ファイルの所有者のみが読取可能
chmod 600 ~/.config/mf-scraper/config.json
chmod 600 ~/.config/mf-scraper/auth.json

# ディレクトリの権限も確認
chmod 700 ~/.config/mf-scraper
```

### API キーの管理

- API キーで呼べるのはポートフォリオデータのアップロードだけ
- 漏えいが疑われるときは Finance の設定画面で削除し、発行し直す

### セッションの有効期限

MoneyForward のセッションは一定期間で期限切れになります。
定期的に `mf-scraper login` で更新してください：

```bash
# 毎月 1 日に手動でログイン更新
# または以下で自動化
0 3 1 * * /usr/local/bin/mf-scraper login
```

## 開発

### リポジトリ構成

```txt
packages/client/mf-scraper/
├── docker/
│   ├── Dockerfile        # 定期実行用コンテナ（npm 公開版をインストール）
│   └── compose.yaml
├── src/
│   ├── index.ts          # CLI エントリポイント（サブコマンドの振り分け）
│   ├── login.ts          # ログイン処理
│   ├── scraper.ts        # スクレイピング処理
│   ├── api.ts            # API クライアント
│   ├── config.ts         # 設定ファイル管理
│   └── encrypt.ts        # 暗号化処理
├── package.json
├── tsconfig.json         # 型チェック用（テストを含む）
├── tsconfig.build.json   # 公開用ビルド（テストを除く）
└── vitest.config.ts
```

### ビルド

```bash
pnpm mf-scraper build
```

`dist/` を作り直して TypeScript をコンパイルします。npm に公開されるのは `dist/` と `README.md`、`package.json` だけです。

### リリース

1. `packages/client/mf-scraper/package.json` の `version` を上げる（[SemVer](https://semver.org/lang/ja/)。0.x の間は互換性のない変更でマイナーを上げる）
2. PR を main にマージする
3. `Publish mf-scraper` ワークフロー（`.github/workflows/publish.yaml`）が、そのバージョンが npm に未公開なら次を行う
    - lint・型チェック・テスト・ビルド
    - `npm publish`（provenance 付き）
    - タグ `mf-scraper-v<version>` と GitHub Release の作成

version を変えずにマージした場合は何もしません。手動で再実行したいときは Actions から `workflow_dispatch` で起動できます。

公開前に中身を確認するには:

```bash
cd packages/client/mf-scraper
pnpm build
npm pack --dry-run
```

#### npm 側の初期設定（初回のみ）

npm の Trusted Publishing（OIDC）で公開するため、トークンのシークレットは不要です。
npmjs.com の `@dskhys/mf-scraper` → Settings → Trusted Publisher で次を登録してください。

- Publisher: GitHub Actions
- Organization or user: `dskhys0222`
- Repository: `dskhys`
- Workflow filename: `publish.yaml`

### テスト

```bash
pnpm test
```

vitest でユニットテストを実行。

### リント

```bash
pnpm lint
```

biome でコードをチェック・フォーマット。

## ライセンス

ISC

## サポート

問題が発生した場合：

1. [トラブルシューティング](#トラブルシューティング) を確認
2. ログを確認：`journalctl --user -u mf-scraper.service`
3. GitHub Issues で報告

## 参考リンク

- [Playwright 公式ドキュメント](https://playwright.dev/docs/intro)
- [systemd.timer マニュアル](https://www.freedesktop.org/software/systemd/man/systemd.timer.html)
- [Node.js npm グローバルインストール](https://docs.npmjs.com/cli/v10/commands/npm-install)
