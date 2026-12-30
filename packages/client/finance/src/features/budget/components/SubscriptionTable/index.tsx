import { Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { SortableItem, SortableList } from '@/components/Sortable';
import type { Category } from '@/features/budget/constants/categories';
import type { SubscriptionItem } from '@/features/budget/store/subscriptionStore';
import {
    getSubscriptionReserve,
    getTotalSubscriptionReserve,
} from '@/features/budget/utils/subscriptionReserve';
import { tableStyles } from './styles';

const noop = () => {};

/** 横の移動量が縦より十分大きいか（縦スクロールと区別する） */
const isHorizontalSwipe = (deltaX: number, deltaY: number) =>
    Math.abs(deltaX) > Math.abs(deltaY) + 10;

interface SubscriptionTableProps {
    title: string;
    items: SubscriptionItem[];
    categories: Record<string, Category>;
    onRemove: (id: string) => void;
    onAdd: () => void;
    getDetailPath?: (id: string) => string;
    getEditPath?: (id: string) => string;
    onMove?: (id: string) => void;
    moveButtonLabel?: string;
    /** 指定すると手動で並び替えられる（activeId の項目を overId の項目の位置へ移す） */
    onReorder?: (activeId: string, overId: string) => void;
    /** 今月（1〜12）。指定すると、年払いの更新に向けて今あるべき積立額を表示する */
    reserveMonth?: number;
}

export function SubscriptionTable({
    title,
    items,
    categories,
    onRemove,
    onAdd,
    getDetailPath = (id) => `/subscription/${id}`,
    getEditPath = (id) => `/subscription/${id}/edit`,
    onMove,
    moveButtonLabel = '移動',
    onReorder,
    reserveMonth,
}: SubscriptionTableProps) {
    const navigate = useNavigate();
    const [touchStart, setTouchStart] = useState<number | null>(null);
    const [touchStartY, setTouchStartY] = useState<number | null>(null);
    const [swipedId, setSwipedId] = useState<string | null>(null);
    const [swipingId, setSwipingId] = useState<string | null>(null);
    const [swipeDelta, setSwipeDelta] = useState<number>(0);
    const [isSwipeAnimating, setIsSwipeAnimating] = useState<boolean>(false);

    const totalMonthly = items.reduce(
        (sum, item) => sum + item.pricePerMonth,
        0
    );
    const totalYearly = items.reduce((sum, item) => sum + item.pricePerYear, 0);

    const showsReserve = reserveMonth !== undefined;
    const getReserve = (item: SubscriptionItem) =>
        reserveMonth === undefined
            ? null
            : getSubscriptionReserve(item, reserveMonth);

    const getCategoryColor = (categoryKey: string) => {
        const category = categories[categoryKey];
        return category
            ? { bgColor: category.bgColor, borderColor: category.borderColor }
            : { bgColor: '#B0BEC5', borderColor: '#90A4AE' };
    };

    const openDetail = (id: string) => {
        navigate({ to: getDetailPath(id) });
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('ja-JP', {
            style: 'currency',
            currency: 'JPY',
        }).format(price);
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        setTouchStart(e.touches[0].clientX);
        setTouchStartY(e.touches[0].clientY);
        setSwipedId(null);
        // 前の操作のスワイプ判定を持ち越さない
        setSwipingId(null);
        setSwipeDelta(0);
    };

    /** スワイプを取り消してカードを元の位置に戻す */
    const resetSwipe = () => {
        setTouchStart(null);
        setTouchStartY(null);
        setSwipingId(null);
        setSwipeDelta(0);
    };

    const handleTouchMove = (e: React.TouchEvent, id: string) => {
        if (touchStart === null || touchStartY === null) return;

        const touchCurrent = e.touches[0].clientX;
        const touchCurrentY = e.touches[0].clientY;
        const deltaX = touchStart - touchCurrent;
        const deltaY = touchStartY - touchCurrentY;

        // 水平移動が大きい場合、スワイプモードに切り替え
        if (isHorizontalSwipe(deltaX, deltaY)) {
            setSwipingId(id);
            setSwipeDelta(deltaX);
        }
    };

    const handleTouchEnd = (e: React.TouchEvent, id: string) => {
        if (touchStart === null || touchStartY === null) return;

        const difference = touchStart - e.changedTouches[0].clientX;
        const differenceY = touchStartY - e.changedTouches[0].clientY;
        const threshold = 50;

        // 縦スクロール中に指が横へずれただけなら、移動も削除もしない
        if (
            Math.abs(difference) >= threshold &&
            (swipingId !== id || !isHorizontalSwipe(difference, differenceY))
        ) {
            resetSwipe();
            return;
        }

        if (Math.abs(difference) < threshold) {
            // しきい値に達しなかった場合、アニメーション付きで元に戻す
            setIsSwipeAnimating(true);
            setSwipeDelta(0);
            setTimeout(() => {
                setSwipingId(null);
                setIsSwipeAnimating(false);
            }, 300);
            setTouchStart(null);
            setTouchStartY(null);
            // タップの場合、クリックイベントが発火するのを許可
            return;
        }

        // 左にスワイプ: difference > 0
        // 右にスワイプ: difference < 0

        let actionPerformed = false;

        if (difference > threshold) {
            // 左にスワイプ
            if (title.includes('契約中')) {
                // 契約中 → 追加候補に移動
                onMove?.(id);
                actionPerformed = true;
            } else if (title.includes('追加候補')) {
                // 追加候補 → 削除
                if (window.confirm('削除しますか？')) {
                    onRemove(id);
                    actionPerformed = true;
                }
            } else {
                // その他（収入・支出など） → 削除
                if (window.confirm('削除しますか？')) {
                    onRemove(id);
                    actionPerformed = true;
                }
            }
        } else if (difference < -threshold) {
            // 右にスワイプ
            if (title.includes('追加候補')) {
                // 追加候補 → 契約中に移動
                onMove?.(id);
                actionPerformed = true;
            }
        }

        if (actionPerformed) {
            setSwipedId(id);
            // カードをスライドアウト
            setTimeout(() => {
                setSwipingId(null);
                setSwipeDelta(0);
                setSwipedId(null);
            }, 600);
        } else {
            // キャンセル時は元に戻す
            setSwipingId(null);
            setSwipeDelta(0);
        }

        setTouchStart(null);
        setTouchStartY(null);
        // スワイプを処理した場合、イベントの伝播を止める
        e.preventDefault();
    };

    const getSwipeAction = (itemId: string) => {
        if (swipingId !== itemId && swipedId !== itemId) return null;

        if (title.includes('契約中')) {
            return 'move'; // 左スワイプで移動
        } else if (title.includes('追加候補')) {
            if (swipeDelta > 0) return 'delete'; // 左スワイプで削除
            if (swipeDelta < 0) return 'move'; // 右スワイプで移動
            return null;
        } else {
            return 'delete'; // その他は左スワイプで削除
        }
    };

    return (
        <div className={tableStyles.section}>
            <div className={tableStyles.sectionHeader}>
                <div className={tableStyles.titleRow}>
                    <h2
                        className={tableStyles.sectionTitle}
                        style={{
                            marginRight: 'auto',
                        }}
                    >
                        {title}
                    </h2>
                    <button
                        type="button"
                        onClick={onAdd}
                        className={tableStyles.addButton}
                    >
                        ＋
                    </button>
                </div>
                <div className={tableStyles.stats}>
                    <div className={tableStyles.statsItem}>
                        <span className={tableStyles.statsValue}>
                            {formatPrice(totalMonthly)}/月
                        </span>
                    </div>
                    <div className={tableStyles.statsItem}>
                        <span className={tableStyles.statsValue}>
                            {formatPrice(totalYearly)}/年
                        </span>
                    </div>
                </div>
            </div>

            {reserveMonth !== undefined && items.length > 0 && (
                <div className={tableStyles.reserve}>
                    <div className={tableStyles.cardRow}>
                        <span>{reserveMonth}月時点の積立目安</span>
                        <span className={tableStyles.statsValue}>
                            {formatPrice(
                                getTotalSubscriptionReserve(items, reserveMonth)
                            )}
                        </span>
                    </div>
                    <p className={tableStyles.reserveNote}>
                        更新月を設定したサブスクを年払いとみなし、年額の1/12を更新月から毎月積み立てる場合の額（今月分を含む）
                    </p>
                </div>
            )}

            {items.length > 0 ? (
                <>
                    {/* モバイル表示: カード */}
                    <div className={tableStyles.mobileCardList}>
                        <SortableList
                            ids={items.map((item) => item.id)}
                            onReorder={onReorder ?? noop}
                        >
                            {items.map((item) => {
                                const categoryColor = getCategoryColor(
                                    item.category
                                );
                                const categoryName =
                                    categories[item.category]?.name ||
                                    item.category;
                                const reserve = getReserve(item);
                                return (
                                    <SortableItem
                                        disabled={!onReorder}
                                        key={item.id}
                                        id={item.id}
                                        label={item.name}
                                    >
                                        {({ setNodeRef, style, handle }) => (
                                            <div
                                                ref={setNodeRef}
                                                style={style}
                                                className={
                                                    tableStyles.sortableCard
                                                }
                                            >
                                                {handle}
                                                <div
                                                    className={
                                                        tableStyles.swipeContainer
                                                    }
                                                >
                                                    {(swipingId === item.id ||
                                                        swipedId ===
                                                            item.id) && (
                                                        <div
                                                            className={`${tableStyles.swipeBackground} ${
                                                                getSwipeAction(
                                                                    item.id
                                                                ) === 'delete'
                                                                    ? tableStyles.swipeBackgroundDelete
                                                                    : tableStyles.swipeBackgroundMove
                                                            }`}
                                                        >
                                                            {getSwipeAction(
                                                                item.id
                                                            ) === 'delete'
                                                                ? '🗑️'
                                                                : '➔'}
                                                        </div>
                                                    )}
                                                    <button
                                                        type="button"
                                                        className={`${tableStyles.mobileCard} ${
                                                            swipedId === item.id
                                                                ? tableStyles.swiped
                                                                : ''
                                                        }`}
                                                        style={{
                                                            transform:
                                                                swipingId ===
                                                                item.id
                                                                    ? `translateX(${-swipeDelta}px)`
                                                                    : swipedId ===
                                                                        item.id
                                                                      ? `translateX(-100%)`
                                                                      : 'translateX(0)',
                                                            transition:
                                                                swipedId ===
                                                                    item.id ||
                                                                isSwipeAnimating
                                                                    ? 'transform 0.3s ease-out, opacity 0.3s ease-out'
                                                                    : 'none',
                                                        }}
                                                        onTouchStart={
                                                            handleTouchStart
                                                        }
                                                        onTouchMove={(e) =>
                                                            handleTouchMove(
                                                                e,
                                                                item.id
                                                            )
                                                        }
                                                        onTouchCancel={
                                                            resetSwipe
                                                        }
                                                        onTouchEnd={(e) =>
                                                            handleTouchEnd(
                                                                e,
                                                                item.id
                                                            )
                                                        }
                                                        onClick={() =>
                                                            openDetail(item.id)
                                                        }
                                                    >
                                                        <div
                                                            className={
                                                                tableStyles.cardRow
                                                            }
                                                        >
                                                            <div
                                                                className={
                                                                    tableStyles.categoryBadge
                                                                }
                                                                style={{
                                                                    backgroundColor:
                                                                        categoryColor.bgColor,
                                                                    borderColor:
                                                                        categoryColor.borderColor,
                                                                    color: '#fff',
                                                                }}
                                                            >
                                                                {categoryName}
                                                            </div>
                                                            <span
                                                                className={
                                                                    tableStyles.cardValue
                                                                }
                                                            >
                                                                {item.name}
                                                            </span>
                                                        </div>
                                                        <div
                                                            className={
                                                                tableStyles.cardRow
                                                            }
                                                        >
                                                            <span
                                                                className={
                                                                    tableStyles.cardValue
                                                                }
                                                            >
                                                                {formatPrice(
                                                                    item.pricePerMonth
                                                                )}
                                                                /月
                                                            </span>
                                                            <span
                                                                className={
                                                                    tableStyles.cardValue
                                                                }
                                                            >
                                                                {formatPrice(
                                                                    item.pricePerYear
                                                                )}
                                                                /年
                                                            </span>
                                                        </div>
                                                        {reserve && (
                                                            <div
                                                                className={
                                                                    tableStyles.cardRow
                                                                }
                                                            >
                                                                <span
                                                                    className={
                                                                        tableStyles.reserveNote
                                                                    }
                                                                >
                                                                    積立目安（
                                                                    {
                                                                        reserve.months
                                                                    }
                                                                    /12か月）
                                                                </span>
                                                                <span
                                                                    className={
                                                                        tableStyles.cardValue
                                                                    }
                                                                >
                                                                    {formatPrice(
                                                                        reserve.amount
                                                                    )}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </SortableItem>
                                );
                            })}
                        </SortableList>
                    </div>

                    {/* デスクトップ表示: テーブル */}
                    <div
                        className={`${tableStyles.tableWrapper} ${tableStyles.desktopTable}`}
                    >
                        <table className={tableStyles.table}>
                            <thead>
                                <tr>
                                    {onReorder && (
                                        <th
                                            className={`${tableStyles.th} ${tableStyles.handleCell}`}
                                        >
                                            <span
                                                className={
                                                    tableStyles.visuallyHidden
                                                }
                                            >
                                                並び替え
                                            </span>
                                        </th>
                                    )}
                                    <th className={tableStyles.th}>
                                        カテゴリー
                                    </th>
                                    <th className={tableStyles.th}>名前</th>
                                    <th className={tableStyles.th}>月額</th>
                                    <th className={tableStyles.th}>年額</th>
                                    <th className={tableStyles.th}>備考</th>
                                    {title.includes('契約中') && (
                                        <th className={tableStyles.th}>
                                            更新月
                                        </th>
                                    )}
                                    {showsReserve && (
                                        <th className={tableStyles.th}>
                                            積立目安
                                        </th>
                                    )}
                                    <th className={tableStyles.th}>操作</th>
                                </tr>
                            </thead>
                            <tbody>
                                <SortableList
                                    ids={items.map((item) => item.id)}
                                    onReorder={onReorder ?? noop}
                                >
                                    {items.map((item) => {
                                        const categoryColor = getCategoryColor(
                                            item.category
                                        );
                                        const categoryName =
                                            categories[item.category]?.name ||
                                            item.category;
                                        const reserve = getReserve(item);

                                        return (
                                            <SortableItem
                                                disabled={!onReorder}
                                                key={item.id}
                                                id={item.id}
                                                label={item.name}
                                            >
                                                {({
                                                    setNodeRef,
                                                    style,
                                                    isDragging,
                                                    handle,
                                                }) => (
                                                    <tr
                                                        ref={setNodeRef}
                                                        style={style}
                                                        className={
                                                            isDragging
                                                                ? tableStyles.draggingRow
                                                                : undefined
                                                        }
                                                    >
                                                        {handle && (
                                                            <td
                                                                className={`${tableStyles.td} ${tableStyles.handleCell}`}
                                                            >
                                                                {handle}
                                                            </td>
                                                        )}

                                                        <td
                                                            className={
                                                                tableStyles.td
                                                            }
                                                        >
                                                            <div
                                                                className={
                                                                    tableStyles.categoryBadge
                                                                }
                                                                style={{
                                                                    backgroundColor:
                                                                        categoryColor.bgColor,
                                                                    borderColor:
                                                                        categoryColor.borderColor,
                                                                    color: '#fff',
                                                                }}
                                                            >
                                                                {categoryName}
                                                            </div>
                                                        </td>
                                                        <td
                                                            className={
                                                                tableStyles.td
                                                            }
                                                        >
                                                            <Link
                                                                to={getDetailPath(
                                                                    item.id
                                                                )}
                                                                className={
                                                                    tableStyles.nameLink
                                                                }
                                                            >
                                                                {item.name}
                                                            </Link>
                                                        </td>
                                                        <td
                                                            className={`${tableStyles.td} ${tableStyles.price}`}
                                                        >
                                                            {formatPrice(
                                                                item.pricePerMonth
                                                            )}
                                                        </td>
                                                        <td
                                                            className={`${tableStyles.td} ${tableStyles.price}`}
                                                        >
                                                            {formatPrice(
                                                                item.pricePerYear
                                                            )}
                                                        </td>
                                                        <td
                                                            className={
                                                                tableStyles.td
                                                            }
                                                        >
                                                            {item.remark ? (
                                                                <span
                                                                    title={
                                                                        item.remark
                                                                    }
                                                                >
                                                                    {item.remark
                                                                        .length >
                                                                    15
                                                                        ? `${item.remark.substring(0, 15)}...`
                                                                        : item.remark}
                                                                </span>
                                                            ) : (
                                                                '-'
                                                            )}
                                                        </td>
                                                        {title.includes(
                                                            '契約中'
                                                        ) && (
                                                            <td
                                                                className={
                                                                    tableStyles.td
                                                                }
                                                            >
                                                                {item.renewalMonth ||
                                                                    '-'}
                                                            </td>
                                                        )}
                                                        {showsReserve && (
                                                            <td
                                                                className={`${tableStyles.td} ${tableStyles.price}`}
                                                            >
                                                                {reserve
                                                                    ? formatPrice(
                                                                          reserve.amount
                                                                      )
                                                                    : '-'}
                                                            </td>
                                                        )}
                                                        <td
                                                            className={
                                                                tableStyles.td
                                                            }
                                                        >
                                                            <div
                                                                className={
                                                                    tableStyles.rowActions
                                                                }
                                                            >
                                                                <Link
                                                                    to={getEditPath(
                                                                        item.id
                                                                    )}
                                                                    className={
                                                                        tableStyles.editButton
                                                                    }
                                                                >
                                                                    編集
                                                                </Link>
                                                                {onMove && (
                                                                    <button
                                                                        type="button"
                                                                        className={
                                                                            tableStyles.moveButton
                                                                        }
                                                                        onClick={() =>
                                                                            onMove(
                                                                                item.id
                                                                            )
                                                                        }
                                                                    >
                                                                        {
                                                                            moveButtonLabel
                                                                        }
                                                                    </button>
                                                                )}
                                                                <button
                                                                    type="button"
                                                                    className={
                                                                        tableStyles.deleteButton
                                                                    }
                                                                    onClick={() => {
                                                                        if (
                                                                            window.confirm(
                                                                                `「${item.name}」を削除しますか？`
                                                                            )
                                                                        ) {
                                                                            onRemove(
                                                                                item.id
                                                                            );
                                                                        }
                                                                    }}
                                                                >
                                                                    削除
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </SortableItem>
                                        );
                                    })}
                                </SortableList>
                            </tbody>
                        </table>
                    </div>
                </>
            ) : (
                <div className={tableStyles.emptyState}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
                        📭
                    </div>
                    <p>まだ{title}がありません</p>
                </div>
            )}
        </div>
    );
}
