export type AppVersion = {
    /** コミット ID（短縮形）。不明な場合は 'dev' */
    commit: string;
    /** ビルド日時（Asia/Tokyo, yyyy/MM/dd HH:mm）。不明な場合は null */
    builtAt: string | null;
    /** 画面表示用の文字列 */
    label: string;
};

export function formatBuiltAt(iso: string | undefined): string | null {
    if (!iso) return null;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat('ja-JP', {
        timeZone: 'Asia/Tokyo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    }).format(date);
}

export function getAppVersion(
    env: { VITE_APP_COMMIT?: string; VITE_APP_BUILT_AT?: string } = import.meta
        .env
): AppVersion {
    const commit = env.VITE_APP_COMMIT || 'dev';
    const builtAt = formatBuiltAt(env.VITE_APP_BUILT_AT);
    return {
        commit,
        builtAt,
        label: builtAt ? `${builtAt} (${commit})` : commit,
    };
}
