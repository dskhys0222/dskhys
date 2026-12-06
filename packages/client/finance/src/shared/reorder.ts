/**
 * 並び替え（ドラッグアンドドロップ）で、activeId の要素を overId の要素の位置へ移した配列を返す。
 * どちらかが見つからない・同じ要素のときは元の配列をそのまま返す。
 *
 * 並び順は配列の順序そのものとして保存・同期する（並び順のための項目は持たない）。
 */
export function moveItem<T extends { id: string }>(
    items: readonly T[],
    activeId: string,
    overId: string
): T[] {
    const from = items.findIndex((item) => item.id === activeId);
    const to = items.findIndex((item) => item.id === overId);
    if (from === -1 || to === -1 || from === to) return items as T[];
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    return next;
}
