import {
    type Announcements,
    closestCenter,
    DndContext,
    type DragEndEvent,
    KeyboardSensor,
    type Modifier,
    PointerSensor,
    type ScreenReaderInstructions,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    rectSortingStrategy,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { CSSProperties, ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';

/** 縦方向にだけ動かす（リスト・テーブル用） */
const restrictToVerticalAxis: Modifier = ({ transform }) => ({
    ...transform,
    x: 0,
});

const screenReaderInstructions: ScreenReaderInstructions = {
    draggable:
        'スペースキーまたはEnterキーで持ち上げ、矢印キーで移動し、もう一度スペースキーまたはEnterキーで置きます。Escキーで取り消します。',
};

type DragItem = Parameters<Announcements['onDragStart']>[0]['active'];

/** 読み上げ用の項目名（{@link useSortableItem} の label）。なければ「項目」 */
const itemLabel = (item: DragItem | null) => {
    const label = item?.data.current?.label;
    return typeof label === 'string' && label ? `「${label}」` : '項目';
};

/**
 * 並び替えの読み上げ文を作る。移動先は「全件数中の何番目」で伝える
 * （項目を over の位置へ移すので、over の位置がそのまま移動後の位置になる）
 */
export function createAnnouncements(ids: readonly string[]): Announcements {
    const position = (id: string | number) => {
        const index = ids.indexOf(String(id));
        return index === -1 ? '' : `${ids.length}件中${index + 1}番目`;
    };
    return {
        onDragStart: ({ active }) =>
            `${itemLabel(active)}を持ち上げました。いまは${position(active.id)}です。`,
        onDragOver: ({ active, over }) =>
            over
                ? `${itemLabel(active)}を${position(over.id)}に移動しています。`
                : `${itemLabel(active)}の移動先がありません。`,
        onDragEnd: ({ active, over }) =>
            over
                ? `${itemLabel(active)}を${position(over.id)}に置きました。`
                : `${itemLabel(active)}の移動先がないため元に戻しました。`,
        onDragCancel: ({ active }) =>
            `${itemLabel(active)}の並び替えを取り消しました。${position(active.id)}のままです。`,
    };
}

interface SortableListProps {
    /** 並び順どおりの ID */
    ids: string[];
    /** activeId の項目を overId の項目の位置へ移す */
    onReorder: (activeId: string, overId: string) => void;
    /** list: 縦一列（既定）、grid: 格子状に並ぶ要素 */
    layout?: 'list' | 'grid';
    children: ReactNode;
}

/**
 * 子要素を手動で並び替えられるようにする。各項目は {@link useSortableItem} で登録する。
 * ドラッグはつまみ（{@link DragHandle}）からだけ始まるので、スワイプやタップの操作とはぶつからない。
 */
export function SortableList({
    ids,
    onReorder,
    layout = 'list',
    children,
}: SortableListProps) {
    const sensors = useSensors(
        useSensor(PointerSensor, {
            // つまみを押しただけではドラッグにしない
            activationConstraint: { distance: 4 },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        if (over && active.id !== over.id) {
            onReorder(String(active.id), String(over.id));
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={layout === 'list' ? [restrictToVerticalAxis] : []}
            onDragEnd={handleDragEnd}
            accessibility={{
                screenReaderInstructions,
                announcements: createAnnouncements(ids),
            }}
        >
            <SortableContext
                items={ids}
                strategy={
                    layout === 'list'
                        ? verticalListSortingStrategy
                        : rectSortingStrategy
                }
            >
                {children}
            </SortableContext>
        </DndContext>
    );
}

export type DragHandleProps = ReturnType<typeof useSortableItem>['handleProps'];

/**
 * 並び替えの対象として項目を登録する。
 * 返り値の setNodeRef と style を動かす要素（行・カード）に、handleProps を {@link DragHandle} に渡す。
 */
export function useSortableItem(
    id: string,
    disabled = false,
    /** 読み上げ用の項目名 */
    label?: string
) {
    const {
        attributes,
        listeners,
        setNodeRef,
        setActivatorNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id, disabled, data: { label } });

    const style: CSSProperties = {
        transform: CSS.Translate.toString(transform),
        transition,
        position: 'relative',
        zIndex: isDragging ? 20 : undefined,
        opacity: isDragging ? 0.85 : undefined,
    };

    return {
        setNodeRef,
        style,
        isDragging,
        handleProps: {
            ref: setActivatorNodeRef,
            ...attributes,
            ...listeners,
        },
    };
}

const handleStyle = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: '8',
    minHeight: '8',
    padding: 0,
    border: 'none',
    borderRadius: 'md',
    background: 'transparent',
    color: 'gray.400',
    cursor: 'grab',
    // ドラッグ中にページがスクロールしないようにする
    touchAction: 'none',
    _hover: { color: 'gray.600', background: 'gray.100' },
    _active: { cursor: 'grabbing' },
    _focusVisible: {
        outline: '2px solid',
        outlineColor: 'blue.500',
    },
});

interface DragHandleComponentProps {
    handleProps: DragHandleProps;
    /** 読み上げ用の項目名 */
    label: string;
    className?: string;
}

/** 並び替えのつまみ */
export function DragHandle({
    handleProps,
    label,
    className,
}: DragHandleComponentProps) {
    return (
        <button
            type="button"
            {...handleProps}
            aria-label={`「${label}」を並び替え`}
            title="ドラッグして並び替え"
            className={cx(handleStyle, className)}
            // 親要素のスワイプやタップの操作を起こさない
            onTouchStart={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
        >
            <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="currentColor"
                aria-hidden="true"
            >
                <circle cx="5.5" cy="3.5" r="1.5" />
                <circle cx="10.5" cy="3.5" r="1.5" />
                <circle cx="5.5" cy="8" r="1.5" />
                <circle cx="10.5" cy="8" r="1.5" />
                <circle cx="5.5" cy="12.5" r="1.5" />
                <circle cx="10.5" cy="12.5" r="1.5" />
            </svg>
        </button>
    );
}

interface SortableItemProps {
    id: string;
    /** 読み上げ用の項目名 */
    label: string;
    /** つまみに付けるクラス */
    handleClassName?: string;
    /** true のときは並び替えできない（つまみは null になる） */
    disabled?: boolean;
    /**
     * 項目を描く。setNodeRef と style は動かす要素（行・カード）に付け、handle（つまみ）は好きな位置に置く
     */
    children: (sortable: {
        setNodeRef: (node: HTMLElement | null) => void;
        style: CSSProperties;
        isDragging: boolean;
        handle: ReactNode;
    }) => ReactNode;
}

/** {@link useSortableItem} を map の中で使うための部品 */
export function SortableItem({
    id,
    label,
    handleClassName,
    disabled = false,
    children,
}: SortableItemProps) {
    const { setNodeRef, style, isDragging, handleProps } = useSortableItem(
        id,
        disabled,
        label
    );
    return children({
        setNodeRef,
        style,
        isDragging,
        handle: disabled ? null : (
            <DragHandle
                handleProps={handleProps}
                label={label}
                className={handleClassName}
            />
        ),
    });
}
