import { zodResolver } from '@hookform/resolvers/zod';
import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { SortableItem, SortableList } from '@/components/Sortable';
import {
    BudgetItem,
    readAmountFromLocalStorage,
} from '@/features/budget/components/BudgetItem';
import { amountStorageKey } from '@/features/budget/storage';
import type { BudgetStore } from '@/features/budget/store/budgetStore';
import { useBudgetStore } from '@/features/budget/store/budgetStore';
import { useFinanceSyncStore } from '@/features/sync/syncStore';
import { useSyncTriggerStore } from '@/features/sync/syncTriggerStore';
import { styles } from './styles';

export const Route = createFileRoute('/')({
    component: App,
});

const addItemSchema = z.object({
    name: z.string().trim().min(1, '管理対象を入力してください'),
});

type AddItemFormValues = z.infer<typeof addItemSchema>;

interface TouchState {
    startX: number;
    startTime: number;
}

function App() {
    // Budget Store (既存の「モノ」「コト」管理)
    const budgetItems = useBudgetStore((state: BudgetStore) => state.items);
    const addBudgetItem = useBudgetStore((state: BudgetStore) => state.addItem);
    // 金額変更時・サーバーから取り込んだときに再レンダリングするためにsubscribe
    useSyncTriggerStore((state) => state.dataVersion);
    useFinanceSyncStore((state) => state.lastPullAt);
    const totalAmount = budgetItems.reduce((sum, item) => {
        const amount = readAmountFromLocalStorage(amountStorageKey(item.name));
        return sum + (amount ?? 0);
    }, 0);
    const removeBudgetItem = useBudgetStore(
        (state: BudgetStore) => state.removeItem
    );
    const reorderBudgetItems = useBudgetStore(
        (state: BudgetStore) => state.reorderItems
    );

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<AddItemFormValues>({
        resolver: zodResolver(addItemSchema),
        defaultValues: { name: '' },
    });
    const [touchState, setTouchState] = useState<TouchState | null>(null);
    const [swipingId, setSwipingId] = useState<string | null>(null);
    const [swipeOffset, setSwipeOffset] = useState<number>(0);
    const [isTouch, setIsTouch] = useState(false);

    // デバイスタイプ判定
    useEffect(() => {
        setIsTouch('ontouchstart' in window);
    }, []);

    const handleAdd = handleSubmit(({ name }) => {
        addBudgetItem(name);
        // React Compiler が register の結果をメモ化するため、入力欄の登録を残したまま値だけ空に戻す
        // （登録ごと消すと再登録されず、次の入力が空とみなされる）
        reset(undefined, { keepFieldsRef: true });
    });

    const handleDelete = (id: string, name: string) => {
        if (window.confirm(`「${name}」を削除しますか？`)) {
            removeBudgetItem(id);
        }
        setSwipingId(null);
        setSwipeOffset(0);
    };

    const handleTouchStart = (id: string, e: React.TouchEvent) => {
        setTouchState({
            startX: e.touches[0].clientX,
            startTime: Date.now(),
        });
        setSwipingId(id);
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (touchState && swipingId) {
            const currentX = e.touches[0].clientX;
            const offset = currentX - touchState.startX;
            // 左方向のみ許可（負の値）
            if (offset < 0) {
                setSwipeOffset(offset);
            }
        }
    };

    const handleTouchEnd = (e: React.TouchEvent, id: string, name: string) => {
        if (!touchState) return;

        const endX = e.changedTouches[0].clientX;
        const distance = touchState.startX - endX;
        const duration = Date.now() - touchState.startTime;

        // 左スワイプ: 50px以上、400ms以内
        if (distance > 50 && duration < 400) {
            handleDelete(id, name);
        } else {
            // スワイプ解除
            setSwipingId(null);
            setSwipeOffset(0);
        }

        setTouchState(null);
    };

    const formattedTotal = new Intl.NumberFormat('ja-JP', {
        style: 'currency',
        currency: 'JPY',
    }).format(totalAmount);

    return (
        <div className={styles.pageStack}>
            <div className={styles.totalSummary}>
                <span>合計</span>
                <span>{formattedTotal}</span>
            </div>
            <form
                className={styles.addItemForm}
                onSubmit={handleAdd}
                noValidate
            >
                <div className={styles.addItemRow}>
                    <input
                        type="text"
                        aria-label="管理対象"
                        aria-invalid={!!errors.name}
                        aria-describedby={
                            errors.name ? 'add-item-error' : undefined
                        }
                        className={styles.addItemInput}
                        placeholder="管理対象を入力"
                        {...register('name')}
                    />
                    <button type="submit" className={styles.addItemButton}>
                        追加
                    </button>
                </div>
                {errors.name && (
                    <span id="add-item-error" className={styles.addItemError}>
                        {errors.name.message}
                    </span>
                )}
            </form>

            <SortableList
                ids={budgetItems.map((item) => item.id)}
                onReorder={reorderBudgetItems}
            >
                {budgetItems.map((item) => (
                    <SortableItem
                        key={item.id}
                        id={item.id}
                        label={item.name}
                        handleClassName={styles.dragHandle}
                    >
                        {({ setNodeRef, style, handle }) =>
                            isTouch ? (
                                <div
                                    ref={setNodeRef}
                                    style={style}
                                    className={styles.itemWrapperContainer}
                                >
                                    <div className={styles.deleteBackground}>
                                        🗑️
                                    </div>
                                    <div
                                        className={styles.itemWrapper}
                                        onTouchStart={(e) =>
                                            handleTouchStart(item.id, e)
                                        }
                                        onTouchMove={handleTouchMove}
                                        onTouchEnd={(e) =>
                                            handleTouchEnd(
                                                e,
                                                item.id,
                                                item.name
                                            )
                                        }
                                        style={{
                                            transform:
                                                swipingId === item.id
                                                    ? `translateX(${swipeOffset}px)`
                                                    : 'translateX(0)',
                                            transition:
                                                swipingId === item.id
                                                    ? 'none'
                                                    : 'transform 0.3s ease',
                                        }}
                                    >
                                        {handle}
                                        <BudgetItem name={item.name} />
                                    </div>
                                </div>
                            ) : (
                                <div
                                    ref={setNodeRef}
                                    style={style}
                                    className={styles.itemWrapperDesktop}
                                >
                                    <div
                                        className={
                                            styles.itemWrapperPcContainer
                                        }
                                    >
                                        {handle}
                                        <BudgetItem name={item.name} />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleDelete(item.id, item.name)
                                            }
                                            className={styles.deleteButton}
                                        >
                                            削除
                                        </button>
                                    </div>
                                </div>
                            )
                        }
                    </SortableItem>
                ))}
            </SortableList>
        </div>
    );
}
