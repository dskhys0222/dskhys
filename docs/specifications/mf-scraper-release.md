# mf-scraper リリース仕様

## 方針

- バージョンは `packages/client/mf-scraper/package.json` の `version` を手で上げる（SemVer）
- main にマージされたとき、そのバージョンが npm に未公開なら CI が公開する
- 公開には npm の Trusted Publishing（OIDC）を使い、トークンのシークレットは持たない
- 公開物には provenance を付ける

モノレポの他パッケージのコミットに影響されないよう、コミットメッセージからの自動採番（semantic-release）はやめた。

## フロー

```mermaid
flowchart TD
    A[package.json の version を上げた PR を main にマージ] --> B{npm に同じ version がある?}
    B -- ある --> C[何もしない]
    B -- ない --> D[lint / 型チェック / テスト / ビルド]
    D --> E[npm publish --provenance]
    E --> F[タグ mf-scraper-v&lt;version&gt; と GitHub Release を作成]
```

ワークフロー: `.github/workflows/publish.yaml`

- トリガー: main への push（`packages/client/mf-scraper/**` か `publish.yaml` が変わったとき）と `workflow_dispatch`
- 権限: `contents: write`（タグ・Release）、`id-token: write`（Trusted Publishing・provenance）

## パッケージの中身

`package.json` の `files` で `dist/` だけを公開する（ほかに npm が自動で含める `package.json` と `README.md`）。

- ビルドは `tsconfig.build.json`（テストを除外、型定義・ソースマップなし）
- `pnpm build` は毎回 `dist/` を消してから作る（古いファイルが残らないように）
- `bin.mf-scraper` は `dist/index.js`（先頭に shebang）
- `mf-scraper --version` は `package.json` の `version` を表示する

## 初期設定（初回のみ）

npmjs.com の `@dskhys/mf-scraper` → Settings → Trusted Publisher に次を登録する。

| 項目                 | 値             |
| -------------------- | -------------- |
| Publisher            | GitHub Actions |
| Organization or user | `dskhys0222`   |
| Repository           | `dskhys`       |
| Workflow filename    | `publish.yaml` |

## 実行環境

ログイン・スクレイピングともに Playwright からインストール済みの Google Chrome（`channel: 'chrome'`）を操作する。
Playwright 同梱ブラウザのダウンロードは不要だが、Google Chrome のインストールが必要。
