# Finance

家計簿とポートフォリオをまとめた PWA（`@dskhys/finance`）。`https://finance.<domain>` で公開する。
データは端末に保存するので、オフラインでも使える。ログインと暗号化キーを設定すると、サーバーを通してほかの端末と同期する。

## 画面構成

| パス                 | タブ     | 内容                                                                                   | 仕様                                                                            |
| -------------------- | -------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `/`                  | 予算     | 管理対象ごとの残高                                                                     | [家計簿](../../../docs/finance/budget.md)                                       |
| `/history/$name`     |          | 残高の増減履歴                                                                         | 同上                                                                            |
| `/cash-flow`         | 収支     | 収入と支出                                                                             | 同上                                                                            |
| `/subscription`      | サブスク | 契約中と追加候補のサブスク                                                             | 同上                                                                            |
| `/portfolio`         | 銘柄     | 保有銘柄の一覧、マネーフォワードからの更新                                             | [ポートフォリオ](../../../docs/finance/portfolio.md)                            |
| `/portfolio/summary` | 資産     | 評価額・損益・配当、カスタム集計、リバランス                                           | 同上                                                                            |
| `/settings`          | （歯車） | 表示モード、サーバー設定、暗号化キー、パスキー、同期、データの管理、アプリのバージョン | [データ同期](../../../docs/finance/data-sync.md)、[認証](../../../docs/auth.md) |

タブは、PC・タブレットではヘッダーに、スマホでは画面の下に表示する。新しい版があるときは、歯車の横に「更新」ボタンが出る（[アプリの更新](../../../docs/finance/app-update.md)）。

## 開発

```bash
pnpm finance dev         # 開発サーバー（https://localhost:3000、自己署名証明書）
pnpm finance test        # テスト
pnpm finance test:watch  # テスト（変更を検知して再実行）
pnpm finance build       # ビルドと型チェック
pnpm finance preview     # ビルドしたものを配信
```

`styled-system/`（Panda CSS の生成物）はコミットしない。`pnpm install` のときに生成され、`panda.config.ts` を変えたら `pnpm finance prepare` で作り直す。

実装の決まりは [client.instructions.md](../../../.github/instructions/client.instructions.md) を参照。

## ディレクトリ構成

```txt
src/
├── routes/        # 画面（TanStack Router のファイルベースルーティング）
├── features/
│   ├── budget/    # 家計簿
│   ├── portfolio/ # ポートフォリオ
│   └── sync/      # サーバーとの同期
├── components/    # 画面をまたいで使う部品（ヘッダー、設定、並び替え）
└── shared/        # 共通の処理（認証、API 呼び出し、暗号化、テーマ、アプリの更新）
```

## 新しい端末で使う

1. 設定画面で API URL を確かめる（`finance.<domain>` で開いていれば自動で入る）
2. パスキーでログインする。パスキーがなければ、サーバーで[ログインリンクを発行](../../../docs/auth.md#1-初回のパスキー登録ログインリンク)する
3. ほかの端末と同じ暗号化キーを保存する。サーバーのデータが自動で取り込まれる
