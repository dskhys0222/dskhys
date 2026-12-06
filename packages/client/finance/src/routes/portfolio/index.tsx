import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { SortableItem, SortableList } from '@/components/Sortable';
import { useMFDataStore, useStocksStore } from '@/features/portfolio/stores';
import {
    loadStockSort,
    type SortOrder,
    type StockSort,
    type StockSortBy,
    saveStockSort,
    sortStocks,
} from '@/features/portfolio/utils/stockSort';
import { useAuthStore } from '@/shared/authStore';
import { useHasEncryptionKey } from '@/shared/encryptionKeyStore';
import { indexStyles } from './index.styles';

export const Route = createFileRoute('/portfolio/')({
    component: HomePage,
});

function formatCurrency(value: number): string {
    return new Intl.NumberFormat('ja-JP', {
        style: 'currency',
        currency: 'JPY',
        maximumFractionDigits: 0,
    }).format(value);
}

function HomePage() {
    const stocks = useStocksStore((state) => state.stocks);
    const deleteStock = useStocksStore((state) => state.deleteStock);
    const reorderStocks = useStocksStore((state) => state.reorderStocks);
    const navigate = useNavigate();

    const isLoading = useMFDataStore((state) => state.isLoading);
    const apiUrl = useAuthStore((state) => state.apiUrl);
    const isLoggedIn = useAuthStore((state) => state.isAuthenticated);
    const hasEncryptionKey = useHasEncryptionKey();
    const fetchAndDecrypt = useMFDataStore((state) => state.fetchAndDecrypt);
    const applySync = useMFDataStore((state) => state.applySync);

    const [sort, setSortState] = useState<StockSort>(loadStockSort);
    const { sortBy, sortOrder } = sort;
    const isManualSort = sortBy === 'manual';
    const [touchStartX, setTouchStartX] = useState<number>(0);
    const [swipingId, setSwipingId] = useState<string | null>(null);
    const [swipeOffset, setSwipeOffset] = useState<number>(0);

    const isConfigured = hasEncryptionKey && apiUrl;

    const handleQuickUpdate = async () => {
        await fetchAndDecrypt();
        setTimeout(() => {
            const updateStock = useStocksStore.getState().updateStock;
            applySync(updateStock);
        }, 100);
    };

    const setSort = (next: StockSort) => {
        setSortState(next);
        saveStockSort(next);
    };

    const handleSort = (column: Exclude<StockSortBy, 'manual'>) => {
        if (sortBy === column) {
            setSort({
                sortBy,
                sortOrder: sortOrder === 'asc' ? 'desc' : 'asc',
            });
        } else {
            setSort({ sortBy: column, sortOrder: 'asc' });
        }
    };

    const sortedStocks = sortStocks(stocks, sort);

    const handleDelete = (id: string, ticker: string, source: string) => {
        if (source === 'mf') {
            alert(
                'MoneyForwardから自動取得された銘柄は削除できません。\n同期を実行して削除するか、別アプリで削除してください。'
            );
            return;
        }
        if (confirm(`${ticker}を削除しますか？`)) {
            deleteStock(id);
        }
    };

    const handleEdit = (id: string) => {
        navigate({ to: '/portfolio/stocks/$id/edit', params: { id } });
    };

    const handleSwipe = (
        stockId: string,
        ticker: string,
        source: string,
        e: React.TouchEvent<HTMLDivElement>
    ) => {
        const touchEndX = e.changedTouches[0].clientX;
        const swipeDistance = touchStartX - touchEndX;

        // 右から左へのスワイプ（100px以上）
        if (swipeDistance > 100) {
            handleDelete(stockId, ticker, source);
        }

        // リセット
        setSwipingId(null);
        setSwipeOffset(0);
    };

    const handleTouchStart = (
        stockId: string,
        e: React.TouchEvent<HTMLDivElement>
    ) => {
        setTouchStartX(e.touches[0].clientX);
        setSwipingId(stockId);
    };

    const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
        if (swipingId) {
            const currentX = e.touches[0].clientX;
            const offset = currentX - touchStartX;
            // 左方向のみ許可（負の値）
            if (offset < 0) {
                setSwipeOffset(offset);
            }
        }
    };

    if (stocks.length === 0) {
        return (
            <div className={indexStyles.page}>
                <div className={indexStyles.header}>
                    <h2 className={indexStyles.title}>銘柄一覧</h2>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {isConfigured && isLoggedIn && (
                            <button
                                type="button"
                                onClick={handleQuickUpdate}
                                disabled={isLoading}
                                style={{
                                    padding: '0.5rem 1rem',
                                    backgroundColor: '#22c55e',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '0.375rem',
                                    fontSize: '0.875rem',
                                    fontWeight: 600,
                                    cursor: isLoading
                                        ? 'not-allowed'
                                        : 'pointer',
                                    opacity: isLoading ? 0.6 : 1,
                                }}
                            >
                                {isLoading ? '更新中' : '更新'}
                            </button>
                        )}
                        <Link
                            to="/portfolio/stocks/new"
                            className={indexStyles.addButton}
                        >
                            追加
                        </Link>
                    </div>
                </div>
                <div className={indexStyles.emptyState}>
                    <p>まだ銘柄が登録されていません。</p>
                </div>
            </div>
        );
    }

    return (
        <div className={indexStyles.page}>
            <div className={indexStyles.header}>
                <h2 className={indexStyles.title}>銘柄一覧</h2>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {isConfigured && isLoggedIn && (
                        <button
                            type="button"
                            onClick={handleQuickUpdate}
                            disabled={isLoading}
                            style={{
                                padding: '0.5rem 1rem',
                                backgroundColor: '#22c55e',
                                color: 'white',
                                border: 'none',
                                borderRadius: '0.375rem',
                                fontSize: '0.875rem',
                                fontWeight: 600,
                                cursor: isLoading ? 'not-allowed' : 'pointer',
                                opacity: isLoading ? 0.6 : 1,
                            }}
                        >
                            {isLoading ? '更新中' : '更新'}
                        </button>
                    )}
                    <Link
                        to="/portfolio/stocks/new"
                        className={indexStyles.addButton}
                    >
                        追加
                    </Link>
                </div>
            </div>

            {/* ソート */}
            <div className={indexStyles.filters}>
                <select
                    className={indexStyles.filterSelect}
                    aria-label="並べ方"
                    value={sortBy}
                    onChange={(e) =>
                        setSort({
                            sortBy: e.target.value as StockSortBy,
                            sortOrder,
                        })
                    }
                >
                    <option value="manual">手動（ドラッグで並び替え）</option>
                    <option value="ticker">ティッカー順</option>
                    <option value="name">銘柄名順</option>
                    <option value="value">評価額順</option>
                </select>
                {!isManualSort && (
                    <select
                        className={indexStyles.filterSelect}
                        aria-label="順序"
                        value={sortOrder}
                        onChange={(e) =>
                            setSort({
                                sortBy,
                                sortOrder: e.target.value as SortOrder,
                            })
                        }
                    >
                        <option value="asc">昇順</option>
                        <option value="desc">降順</option>
                    </select>
                )}
            </div>

            {/* モバイル用カードリスト */}
            <div className={indexStyles.mobileCard}>
                <div className={indexStyles.cardList}>
                    <SortableList
                        ids={sortedStocks.map((stock) => stock.id)}
                        onReorder={reorderStocks}
                    >
                        {sortedStocks.map((stock) => {
                            return (
                                <SortableItem
                                    disabled={!isManualSort}
                                    key={stock.id}
                                    id={stock.id}
                                    label={stock.name}
                                >
                                    {({ setNodeRef, style, handle }) => (
                                        <div
                                            ref={setNodeRef}
                                            style={style}
                                            className={indexStyles.sortableCard}
                                        >
                                            {handle}
                                            <div
                                                className={
                                                    indexStyles.swipeContainer
                                                }
                                            >
                                                {/* 削除背景 */}
                                                <div
                                                    className={
                                                        indexStyles.deleteBackground
                                                    }
                                                >
                                                    🗑️
                                                </div>
                                                {/* カード本体 */}
                                                {/** biome-ignore lint/a11y/useKeyWithClickEvents: スマホ専用UIのため不要 */}
                                                {/** biome-ignore lint/a11y/noStaticElementInteractions: しかたなし */}
                                                <div
                                                    className={indexStyles.card}
                                                    onClick={() =>
                                                        handleEdit(stock.id)
                                                    }
                                                    onTouchStart={(e) =>
                                                        handleTouchStart(
                                                            stock.id,
                                                            e
                                                        )
                                                    }
                                                    onTouchMove={
                                                        handleTouchMove
                                                    }
                                                    onTouchEnd={(e) =>
                                                        handleSwipe(
                                                            stock.id,
                                                            stock.ticker,
                                                            stock.source,
                                                            e
                                                        )
                                                    }
                                                    style={{
                                                        cursor: 'pointer',
                                                        transform:
                                                            swipingId ===
                                                            stock.id
                                                                ? `translateX(${swipeOffset}px)`
                                                                : 'translateX(0)',
                                                        transition:
                                                            swipingId ===
                                                            stock.id
                                                                ? 'none'
                                                                : 'transform 0.3s ease',
                                                        position: 'relative',
                                                    }}
                                                >
                                                    <div
                                                        className={
                                                            indexStyles.cardHeader
                                                        }
                                                    >
                                                        <div
                                                            className={
                                                                indexStyles.cardTicker
                                                            }
                                                        >
                                                            {stock.ticker}
                                                        </div>
                                                        <div
                                                            className={
                                                                indexStyles.cardValueAmount
                                                            }
                                                        >
                                                            {formatCurrency(
                                                                stock.value
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div
                                                        className={
                                                            indexStyles.cardName
                                                        }
                                                    >
                                                        {stock.name}
                                                    </div>
                                                    <div
                                                        className={
                                                            indexStyles.cardBody
                                                        }
                                                    ></div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </SortableItem>
                            );
                        })}
                    </SortableList>
                </div>
            </div>

            {/* デスクトップ用テーブル */}
            <div className={indexStyles.desktopTable}>
                <div className={indexStyles.tableContainer}>
                    <table className={indexStyles.table}>
                        <thead>
                            <tr>
                                {isManualSort && (
                                    <th
                                        className={`${indexStyles.th} ${indexStyles.handleCell}`}
                                    >
                                        <span
                                            className={
                                                indexStyles.visuallyHidden
                                            }
                                        >
                                            並び替え
                                        </span>
                                    </th>
                                )}
                                <th
                                    className={indexStyles.th}
                                    onClick={() => handleSort('ticker')}
                                    style={{ cursor: 'pointer' }}
                                >
                                    ティッカー{' '}
                                    {sortBy === 'ticker' &&
                                        (sortOrder === 'asc' ? '▲' : '▼')}
                                </th>
                                <th
                                    className={indexStyles.th}
                                    onClick={() => handleSort('name')}
                                    style={{ cursor: 'pointer' }}
                                >
                                    銘柄名{' '}
                                    {sortBy === 'name' &&
                                        (sortOrder === 'asc' ? '▲' : '▼')}
                                </th>
                                <th
                                    className={indexStyles.th}
                                    onClick={() => handleSort('value')}
                                    style={{ cursor: 'pointer' }}
                                >
                                    評価額{' '}
                                    {sortBy === 'value' &&
                                        (sortOrder === 'asc' ? '▲' : '▼')}
                                </th>
                                <th className={indexStyles.th}>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            <SortableList
                                ids={sortedStocks.map((stock) => stock.id)}
                                onReorder={reorderStocks}
                            >
                                {sortedStocks.map((stock) => {
                                    return (
                                        <SortableItem
                                            disabled={!isManualSort}
                                            key={stock.id}
                                            id={stock.id}
                                            label={stock.name}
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
                                                            ? indexStyles.draggingRow
                                                            : undefined
                                                    }
                                                >
                                                    {handle && (
                                                        <td
                                                            className={`${indexStyles.td} ${indexStyles.handleCell}`}
                                                        >
                                                            {handle}
                                                        </td>
                                                    )}

                                                    <td
                                                        className={`${indexStyles.td} ${indexStyles.ticker}`}
                                                    >
                                                        {stock.ticker}
                                                    </td>
                                                    <td
                                                        className={
                                                            indexStyles.td
                                                        }
                                                    >
                                                        {stock.name}
                                                    </td>
                                                    <td
                                                        className={
                                                            indexStyles.td
                                                        }
                                                    >
                                                        {formatCurrency(
                                                            stock.value
                                                        )}
                                                    </td>
                                                    <td
                                                        className={
                                                            indexStyles.td
                                                        }
                                                    >
                                                        <button
                                                            type="button"
                                                            className={`${indexStyles.actionButton} ${indexStyles.editButton}`}
                                                            onClick={() =>
                                                                handleEdit(
                                                                    stock.id
                                                                )
                                                            }
                                                        >
                                                            編集
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className={`${indexStyles.actionButton} ${indexStyles.deleteButton}`}
                                                            onClick={() =>
                                                                handleDelete(
                                                                    stock.id,
                                                                    stock.ticker,
                                                                    stock.source
                                                                )
                                                            }
                                                        >
                                                            削除
                                                        </button>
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
            </div>
        </div>
    );
}
