/**
 * 予算項目の残高・増減履歴を保存する localStorage のキー。
 *
 * 残高は以前は予算項目名そのものをキーにしていたため、`budget:history:X` という名前の項目の残高が
 * 項目 `X` の履歴を上書きしたり、`budget-store` などのストアのキーと衝突したりした。
 * いまは残高と履歴にそれぞれ専用の接頭辞を付けて、項目名とほかのキーが重ならないようにしている。
 */
export const AMOUNT_KEY_PREFIX = 'budget:amount:';
export const HISTORY_KEY_PREFIX = 'budget:history:';

export const amountStorageKey = (name: string) => `${AMOUNT_KEY_PREFIX}${name}`;
export const historyStorageKey = (name: string) =>
    `${HISTORY_KEY_PREFIX}${name}`;

/** 残高キーの移行を済ませたことを記録するキー（どちらの接頭辞にも当たらない） */
export const AMOUNT_MIGRATION_FLAG_KEY = 'budget:amount-keys-migrated';

/**
 * 予算項目名と衝突しうる、アプリが使っているほかの localStorage のキー。
 * 移行で旧キーを消すときに、これらは消さない。
 */
const RESERVED_KEYS: ReadonlySet<string> = new Set([
    'budget-store',
    'expense-store',
    'income-store',
    'active-subscription-store',
    'subscription-candidate-store',
    'portfolio-stocks',
    'portfolio-settings',
    'portfolio-custom-aggregations',
    'portfolio-mf-mappings',
    'finance-encryption-key',
    'finance-auth',
    'finance-sync',
    'finance-sync-dirty',
    AMOUNT_MIGRATION_FLAG_KEY,
]);

/** 残高として読める値（整数の文字列）か。履歴の JSON やストアの JSON は当たらない */
const parseLegacyAmount = (raw: string | null): number | null => {
    if (raw === null || !/^-?\d+$/.test(raw)) return null;
    const value = Number(raw);
    return Number.isSafeInteger(value) ? value : null;
};

/**
 * 項目名をそのままキーにしていた旧形式の残高を `budget:amount:<項目名>` に移す。端末ごとに一度だけ行う。
 *
 * - 旧キーの値が整数のときだけ残高とみなす（衝突して履歴やストアの JSON が入っている場合は移さない）
 * - 旧キーは、ほかのデータのキーでもありうるもの（ストアのキー・`budget:` で始まるキー）は消さない
 *
 * @param names 予算項目名の一覧（`budget-store` から読み込んだもの）
 */
export function migrateLegacyAmountKeys(
    names: readonly string[],
    storage: Storage = localStorage
): void {
    if (storage.getItem(AMOUNT_MIGRATION_FLAG_KEY) !== null) return;

    const uniqueNames = [...new Set(names)];
    // 書き込む前にすべて読んでおく（項目名が `budget:amount:Y` のとき、その旧キーは項目 Y の新キーと同じため）
    const legacyAmounts = new Map(
        uniqueNames.map((name) => [
            name,
            parseLegacyAmount(storage.getItem(name)),
        ])
    );

    for (const [name, amount] of legacyAmounts) {
        const key = amountStorageKey(name);
        if (amount !== null) {
            storage.setItem(key, String(amount));
        } else if (legacyAmounts.has(key)) {
            // 新キーに入っているのは別の項目（名前が `budget:amount:<name>`）の旧残高なので、この項目の残高ではない
            storage.removeItem(key);
        }
    }

    for (const [name, amount] of legacyAmounts) {
        if (amount === null) continue;
        if (RESERVED_KEYS.has(name) || name.startsWith('budget:')) continue;
        storage.removeItem(name);
    }

    storage.setItem(AMOUNT_MIGRATION_FLAG_KEY, '1');
}
