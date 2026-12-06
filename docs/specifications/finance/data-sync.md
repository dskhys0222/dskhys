# Finance データ同期

家計簿とポートフォリオのデータは、1 つの暗号化スナップショットとしてサーバーと同期する。

## 同期対象

| 区分           | データ                           | 保存場所（クライアント）                                     |
| -------------- | -------------------------------- | ------------------------------------------------------------ |
| 家計簿         | 予算項目                         | `budget-store`                                               |
| 家計簿         | 予算の残高                       | 予算項目名をキーにした localStorage                          |
| 家計簿         | 予算の増減履歴                   | `budget:history:<予算項目名>`                                |
| 家計簿         | 支出・収入                       | `expense-store` / `income-store`                             |
| 家計簿         | サブスク（契約中・候補）         | `active-subscription-store` / `subscription-candidate-store` |
| ポートフォリオ | 銘柄                             | `portfolio-stocks`                                           |
| ポートフォリオ | カスタム集計                     | `portfolio-custom-aggregations`                              |
| ポートフォリオ | 設定                             | `portfolio-settings`                                         |
| ポートフォリオ | マネーフォワード連携のマッピング | `portfolio-mf-mappings`                                      |

同期しないもの: API URL・暗号化キー・ログイン状態（端末ごとの設定）、マネーフォワードの取得データ（mf-scraper がサーバーに直接保存する）。

## API

`/api/finance/snapshot`（セッション Cookie 必須）

- `GET`: `{ iv, data, tag, revision, updatedAt }`。なければ 404
- `PUT`: `{ iv, data, tag, baseRevision }`
    - `baseRevision` がサーバーの `revision` と一致すれば保存し、`revision` を 1 増やして返す
    - `baseRevision` が `null` のときは、スナップショットがまだない場合だけ作成する（`revision = 1`）
    - 条件に合わなければ 409 と、サーバーの最新スナップショット（`iv, data, tag, revision`。なければ含めない）を返す
- 削除 API はない。削除後に作り直すと同じ `revision` が別のデータを指してしまうため（ユーザー削除時は外部キーでまとめて消える）
- 本文の上限は 10MB（ほかの API は 100KB）。全データを1つで送るため。未認証の大きな本文は読まないよう、認証の後に本文を読む。Nginx の `client_max_body_size` も 10m にしている

`data` はクライアントで AES-256-GCM 暗号化した次の JSON。

```ts
{
  version: 2,
  budget: { items, amounts, histories, expenses, incomes, activeSubscriptions, subscriptionCandidates },
  portfolio: { stocks, customAggregations, settings, mfMappings },
  exportedAt: string,
}
```

## クライアントの動き

- データを変更すると「未送信の変更あり」になり、2 秒後に自動で送信する
- 起動時・画面に戻ったとき・オンラインに戻ったときにサーバーと同期する
    - サーバーのリビジョンが同じ: 未送信の変更があれば送信
    - サーバーが新しく、未送信の変更がない: サーバーのデータを取り込む
    - サーバーが新しく、未送信の変更もある（全件削除して空になった場合も含む）: 競合として、設定画面でどちらを残すか選ぶ
    - 一度も同期していない端末にデータがある場合は、未送信の変更として扱う
    - リビジョンは取得・保存したときの API URL と一緒に記録し、URL を変えたら未同期として扱う
    - 競合中に URL を変えたら、元のサーバーの競合情報は使わず、今のサーバーと照合し直してから選ばせる
    - まだ同期していない状態での自動送信は、先に上記の判定（と旧形式からの移行）を行う
    - 同期中に要求された同期・送信は、終わってからもう一度実行する
- 設定画面の「サーバーから復元」で、この端末のデータをサーバーのデータで上書きできる

## 旧形式からの移行

以前は家計簿（`/api/budget/snapshot`）とポートフォリオ（`/api/portfolio/snapshot`）を別々に同期していた。
`/api/finance/snapshot` がまだないときは旧形式を読み、この端末で空の区分だけ旧データで埋めてから新形式で保存する。
ただし未送信の変更（全件削除を含む）があり、旧データで埋めると内容が変わる場合は、勝手に埋めずに競合として「この端末のデータ」と「旧データで埋めたデータ」のどちらを残すか選ぶ。
旧形式の読み出しが 404 以外で失敗したとき（サーバーエラー・復号失敗など）は移行を中止し、新形式も作らない。
旧エンドポイントは移行の読み出し用に `GET` だけを残しており、書き込み（`PUT`・`DELETE`）は削除済み。
