---

name: pr-screenshots
description: 画面の見た目が変わる PR（機能追加・UI 変更・表示の修正）を作成・更新するときに、スマホ幅と PC 幅のスクリーンショットをダミーデータで撮り、PR の説明に載せる手順。
---

# PR にスクリーンショットを載せる

画面の見た目が変わる PR では、変わった画面をスマホ幅と PC 幅で 1 枚ずつ以上撮り、PR の説明に載せる。見た目が変わらない PR（リファクタリング、API、ドキュメント、依存の更新など）では不要。

## 守ること

- **ダミーデータだけで撮る。** このリポジトリは公開なので、画像は誰でも見られ、コミット履歴にも残る。実際の契約・金額・口座・メールアドレス・API の URL・キーなどを写さない。
- **画像ファイルを main のツリーに残さない。** 載せ方は下の手順 3 に従う。

## 手順

### 1. 撮る

開発サーバーを起動し、Playwright でダミーデータを `localStorage` に入れてから開く。スクリプトと画像はリポジトリの外（作業用ディレクトリ）に置く。

```bash
cd packages/client/finance && node_modules/.bin/vite --port 3111   # バックグラウンドで起動し、終わったら止める
```

```js
// shot.cjs（例: サブスク一覧）
const { chromium } = require('playwright');
(async () => {
    const browser = await chromium.launch();
    for (const [name, width, height] of [
        ['mobile', 390, 844],
        ['desktop', 1100, 800],
    ]) {
        const context = await browser.newContext({
            viewport: { width, height },
            deviceScaleFactor: 2,
            ignoreHTTPSErrors: true, // 開発サーバーは自己署名証明書
            locale: 'ja-JP',
            timezoneId: 'Asia/Tokyo',
        });
        // キーと形は各ストアの persist の name と state に合わせる
        await context.addInitScript(() => {
            const items = [
                {
                    id: 'a',
                    category: 'entertainment',
                    name: '動画（年払い）',
                    pricePerMonth: 1000,
                    pricePerYear: 12000,
                    renewalMonth: '4',
                },
            ];
            localStorage.setItem(
                'active-subscription-store',
                JSON.stringify({ state: { items }, version: 0 })
            );
        });
        const page = await context.newPage();
        await page.goto('https://localhost:3111/subscription');
        await page
            .getByText('動画（年払い）')
            .locator('visible=true')
            .waitFor();
        await page.evaluate(() => document.fonts.ready);
        // 開発時だけ出る TanStack Devtools のボタンは遅れて表示されるので、待ってから隠す
        await page.waitForTimeout(1500);
        await page.evaluate(() => {
            const selector =
                '[id*=devtools i],[data-testid*=devtools i],[aria-label*=devtools i]';
            for (const element of document.querySelectorAll(selector)) {
                element.style.setProperty('display', 'none', 'important');
            }
        });
        await page.screenshot({ path: `${__dirname}/${name}.png` });
        await context.close();
    }
    await browser.close();
})();
```

### 2. 画像を見て確かめる

変更点が写っているか、表示崩れがないか、実データや開発用ツールが写っていないかを確かめる。崩れがあれば直して撮り直す。

### 3. PR に載せる

GitHub の API では PR に画像を直接添付できないので、画像を一度コミットし、PR の説明からそのコミットを指定して参照する。

1. PR の作業ブランチで、画像を `docs/screenshots/<PR 番号かブランチを表す名前>-{mobile,desktop}.png` としてコミットし、コミット ID（40 桁）を控える
2. 次のコミットで画像を `git rm` する（main のツリーに残さないため）
3. 2 つのコミットをまとめてプッシュする。画像を参照しているコミットが消えないよう、以後このブランチの履歴は書き換えない
4. PR の説明に「スクリーンショット」の節を作り、ダミーデータであることと、それぞれの幅を書く

```markdown
## スクリーンショット

ダミーデータで撮影。

### スマホ（幅 390px）

<img src="https://raw.githubusercontent.com/dskhys0222/dskhys/<コミット ID>/docs/screenshots/<名前>-mobile.png" alt="<写っている内容>" width="390">

### PC（幅 1100px）

<img src="https://raw.githubusercontent.com/dskhys0222/dskhys/<コミット ID>/docs/screenshots/<名前>-desktop.png" alt="<写っている内容>" width="800">
```

### 4. 確かめる

- 画像の URL が 200 を返す
- `git diff --stat origin/main...HEAD` に画像が出ない
