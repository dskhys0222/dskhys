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

/**
 * 残高キーの移行の状態を記録するキー（どちらの接頭辞にも当たらない）。
 * 値は完了なら {@link AMOUNT_MIGRATION_DONE}、途中なら {@link PendingMigration} の JSON。
 * 旧形式ではこの名前の予算項目の残高（整数の文字列）が入っていることもあるので、それとは区別して読む。
 */
export const AMOUNT_MIGRATION_FLAG_KEY = 'budget:amount-keys-migrated';
/** 移行完了を表す値。整数ではないので、旧形式の残高とは取り違えない */
export const AMOUNT_MIGRATION_DONE = 'done:v1';

/** 移行途中の記録。上書きする前の旧残高を持っておき、途中で失敗しても同じ入力でやり直せるようにする */
interface PendingMigration {
    v: 1;
    pending: Array<[name: string, amount: number | null]>;
}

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
    'portfolio-stock-sort',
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

const parsePendingMigration = (
    raw: string | null
): Map<string, number | null> | null => {
    if (raw === null || !raw.startsWith('{')) return null;
    try {
        const parsed = JSON.parse(raw) as Partial<PendingMigration>;
        if (parsed.v !== 1 || !Array.isArray(parsed.pending)) return null;
        const amounts = new Map<string, number | null>();
        for (const entry of parsed.pending) {
            if (!Array.isArray(entry) || typeof entry[0] !== 'string') continue;
            const amount = entry[1];
            amounts.set(
                entry[0],
                typeof amount === 'number' && Number.isSafeInteger(amount)
                    ? amount
                    : null
            );
        }
        return amounts;
    } catch {
        return null;
    }
};

/**
 * 項目名をそのままキーにしていた旧形式の残高を `budget:amount:<項目名>` に移す。端末ごとに一度だけ行う。
 *
 * - 旧キーの値が整数のときだけ残高とみなす（衝突して履歴やストアの JSON が入っている場合は移さない）
 * - 旧キーは、ほかのデータのキーでもありうるもの（ストアのキー・`budget:` で始まるキー）は消さない
 * - 書き込む前に旧残高を移行状態のキーに保存し、途中で失敗したら次回はそれを使ってやり直す
 *
 * localStorage が読めない環境では何もしない。書き込みに失敗したときは例外を投げる（移行は完了扱いにしない）。
 *
 * @param names 予算項目名の一覧（`budget-store` から読み込んだもの）
 */
export function migrateLegacyAmountKeys(
    names: readonly string[],
    storage?: Storage
): void {
    let target: Storage;
    let state: string | null;
    try {
        target = storage ?? localStorage;
        state = target.getItem(AMOUNT_MIGRATION_FLAG_KEY);
    } catch {
        // 保存領域が使えないなら、移すデータもない
        return;
    }
    if (state === AMOUNT_MIGRATION_DONE) return;

    // 書き込む前にすべて読んでおく（項目名が `budget:amount:Y` のとき、その旧キーは項目 Y の新キーと同じため）。
    // やり直しのときは、前回上書きする前に保存しておいた値を使う
    const saved = parsePendingMigration(state);
    const legacyAmounts = new Map<string, number | null>();
    for (const name of names) {
        if (legacyAmounts.has(name)) continue;
        legacyAmounts.set(
            name,
            saved?.has(name)
                ? (saved.get(name) ?? null)
                : parseLegacyAmount(target.getItem(name))
        );
    }

    const pending: PendingMigration = { v: 1, pending: [...legacyAmounts] };
    target.setItem(AMOUNT_MIGRATION_FLAG_KEY, JSON.stringify(pending));

    for (const [name, amount] of legacyAmounts) {
        const key = amountStorageKey(name);
        if (amount !== null) {
            target.setItem(key, String(amount));
            // 空き容量を増やしながら進めるよう、移したらすぐ旧キーを消す。
            // ストアのキーと `budget:` で始まるキー（ほかの項目の新キー・履歴キー・移行状態のキー）は消さない
            if (!RESERVED_KEYS.has(name) && !name.startsWith('budget:')) {
                target.removeItem(name);
            }
        } else if (legacyAmounts.has(key)) {
            // 新キーに入っているのは別の項目（名前が `budget:amount:<name>`）の旧残高なので、この項目の残高ではない
            target.removeItem(key);
        }
        // 項目名が `budget:amount:Z` なら、その旧キーは項目 Z の残高キーと同じ。Z がないなら旧残高を残すと、
        // あとで Z を作ったときにこの値を Z の残高として読んでしまうので消す（Z があるときは Z の処理で上書き・削除される）
        if (
            amount !== null &&
            name.startsWith(AMOUNT_KEY_PREFIX) &&
            !legacyAmounts.has(name.slice(AMOUNT_KEY_PREFIX.length))
        ) {
            target.removeItem(name);
        }
    }

    target.setItem(AMOUNT_MIGRATION_FLAG_KEY, AMOUNT_MIGRATION_DONE);
}

/** 移行を同じオリジンの全タブで排他にするためのロック名 */
export const AMOUNT_MIGRATION_LOCK = 'finance:budget-amount-migration';

/**
 * {@link migrateLegacyAmountKeys} を、同じオリジンのほかのタブと同時に走らないよう Web Locks の中で実行する。
 * 移行状態はロックを取ってから読むので、先に別のタブが移行を終えていれば何もしない
 * （古い読み取り結果で、別のタブが移した残高を上書きしない）。
 * Web Locks が使えない環境ではそのまま実行する。
 *
 * @param getNames 予算項目名の一覧を返す関数（ロックを取ってから呼ぶ）
 */
export async function migrateLegacyAmountKeysExclusively(
    getNames: () => readonly string[],
    locks: LockManager | undefined = globalThis.navigator?.locks
): Promise<void> {
    const run = () => migrateLegacyAmountKeys(getNames());
    if (!locks) {
        run();
        return;
    }
    await locks.request(AMOUNT_MIGRATION_LOCK, run);
}
