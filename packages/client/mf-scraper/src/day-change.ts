/**
 * 表の見出しから「前日比」の列の位置を探す。なければ -1。
 * 列の位置を決め打ちにせず見出しで探すのは、表の構成が変わったときに別の列を前日比として読まないため
 */
export const findDayChangeColumn = (headers: string[]): number =>
    headers.findIndex((header) => header.replace(/\s/g, '') === '前日比');

/**
 * 前日比のセルを金額（円）として読む。
 * 空欄・「-」・率（%）など、金額として読めないものは 0 とみなさず undefined にする
 */
export const parseDayChange = (
    text: string | null | undefined
): number | undefined => {
    const cleaned = (text ?? '')
        .replace(/[,円¥￥\s]/g, '')
        .replace(/^[−－▲△]/, '-');
    return /^[+-]?\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : undefined;
};

/** 前日比を合計する。前日比のある銘柄が 1 つもなければ undefined */
export const sumDayChange = (
    items: { dayChange?: number }[]
): number | undefined => {
    const values = items.flatMap(({ dayChange }) => dayChange ?? []);
    return values.length > 0
        ? values.reduce((sum, value) => sum + value, 0)
        : undefined;
};
