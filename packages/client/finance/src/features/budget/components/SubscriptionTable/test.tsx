import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SubscriptionTable } from './index';

vi.mock('@tanstack/react-router', () => ({
    Link: ({ children }: { children?: ReactNode }) => (
        <a href="/">{children}</a>
    ),
    useNavigate: () => vi.fn(),
}));

const onMove = vi.fn();
const onRemove = vi.fn();

const renderCard = (title: string) => {
    render(
        <SubscriptionTable
            title={title}
            items={[
                {
                    id: 'a',
                    category: 'other',
                    name: 'サービスA',
                    pricePerMonth: 100,
                    pricePerYear: 1200,
                },
            ]}
            categories={{}}
            onAdd={vi.fn()}
            onRemove={onRemove}
            onMove={onMove}
        />
    );
    // モバイル表示のカード（デスクトップ表示のテーブルにも同じ名前が出る）
    const card = screen
        .getAllByText('サービスA')
        .map((element) => element.closest('button'))
        .find((element) => element !== null);
    if (!card) throw new Error('カードが見つかりません');
    return card;
};

type Point = [x: number, y: number];

const touch = ([x, y]: Point) => ({ clientX: 200 + x, clientY: 400 + y });

/** 始点からの移動量を順にたどる（最後の点では指を離さない） */
const drag = (card: HTMLElement, points: Point[]) => {
    fireEvent.touchStart(card, { touches: [touch([0, 0])] });
    for (const point of points) {
        fireEvent.touchMove(card, { touches: [touch(point)] });
    }
};

const release = (card: HTMLElement, point: Point) =>
    fireEvent.touchEnd(card, { changedTouches: [touch(point)] });

const swipe = (card: HTMLElement, points: Point[]) => {
    drag(card, points);
    release(card, points[points.length - 1]);
};

describe('SubscriptionTable の積立目安', () => {
    afterEach(cleanup);

    const items = [
        {
            id: 'yearly',
            category: 'other',
            name: '年払い',
            pricePerMonth: 1000,
            pricePerYear: 12000,
            renewalMonth: '4',
        },
        {
            id: 'monthly',
            category: 'other',
            name: '月払い',
            pricePerMonth: 500,
            pricePerYear: 6000,
        },
    ];
    const renderTable = (reserveMonth?: number) =>
        render(
            <SubscriptionTable
                title="契約中"
                items={items}
                categories={{}}
                onAdd={vi.fn()}
                onRemove={onRemove}
                reserveMonth={reserveMonth}
            />
        );

    it('更新月があるものだけを積み立てた合計を表示する', () => {
        renderTable(6);

        const label = screen.getByText('6月時点の積立目安');
        expect(label.parentElement?.textContent).toMatch(/3,000$/);
        // 項目ごとの額は一覧に出さず、詳細画面だけに出す
        expect(screen.getAllByText(/3,000/)).toHaveLength(1);
    });

    it('表に備考と積立目安の列を表示しない', () => {
        renderTable(6);

        const headers = screen
            .getAllByRole('columnheader')
            .map((header) => header.textContent);
        expect(headers).toEqual([
            'カテゴリー',
            '名前',
            '月額',
            '年額',
            '更新月',
            '操作',
        ]);
    });

    it('今月を渡さなければ表示しない', () => {
        renderTable();

        expect(screen.queryByText(/積立目安/)).toBeNull();
    });
});

describe('SubscriptionTable のスワイプ', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(window, 'confirm').mockReturnValue(true);
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it.each([
        ['契約中', -120],
        ['追加候補', 120],
    ])('%s: 横にスワイプすると移動する', (title, x) => {
        swipe(renderCard(title), [
            [x / 2, 0],
            [x, 5],
        ]);

        expect(onMove).toHaveBeenCalledExactlyOnceWith('a');
    });

    it.each([
        ['契約中', -60],
        ['追加候補', 60],
        ['追加候補', -60],
        ['収入', -60],
    ])('%s: 縦スクロール中に指が横へ %dpx ずれても何もしない', (title, x) => {
        swipe(renderCard(title), [
            [x / 2, -150],
            [x, -300],
        ]);

        expect(onMove).not.toHaveBeenCalled();
        expect(onRemove).not.toHaveBeenCalled();
        expect(window.confirm).not.toHaveBeenCalled();
    });

    it('横に動き始めても、縦スクロールになったら移動しない', () => {
        const card = renderCard('契約中');
        swipe(card, [
            [-20, 0],
            [-60, -300],
        ]);

        expect(onMove).not.toHaveBeenCalled();
        expect(card.style.transform).toBe('translateX(0px)');
    });

    it('左にスワイプすると、確認してから削除する', () => {
        swipe(renderCard('追加候補'), [[-120, 0]]);

        expect(window.confirm).toHaveBeenCalledOnce();
        expect(onRemove).toHaveBeenCalledExactlyOnceWith('a');
    });

    it('タッチが中断されたらカードを元に戻し、移動しない', () => {
        const card = renderCard('契約中');
        drag(card, [[-120, 0]]);
        expect(card.style.transform).toBe('translateX(-120px)');

        fireEvent.touchCancel(card);
        expect(card.style.transform).toBe('translateX(0px)');

        release(card, [-120, 0]);
        expect(onMove).not.toHaveBeenCalled();
    });
});
