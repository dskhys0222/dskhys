import { useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import {
    amountStorageKey,
    historyStorageKey as createHistoryStorageKey,
} from '@/features/budget/storage';
import { useFinanceSyncStore } from '@/features/sync/syncStore';
import { useSyncTriggerStore } from '@/features/sync/syncTriggerStore';
import { DeltaAmountDialog } from './DeltaAmountDialog';
import { styles } from './styles';

export interface BudgetItemProps {
    name: string;
}

export function BudgetItem({ name }: BudgetItemProps) {
    const navigate = useNavigate();
    const [amount, setAmount] = useState(0);
    const [dialogMode, setDialogMode] = useState<
        'increase' | 'decrease' | null
    >(null);
    const [hasHydratedFromStorage, setHasHydratedFromStorage] = useState(false);

    const storageKey = amountStorageKey(name);
    const historyStorageKey = createHistoryStorageKey(name);

    const lastPullAt = useFinanceSyncStore((s) => s.lastPullAt);
    const markChanged = useSyncTriggerStore((s) => s.markChanged);

    const closeDialog = useCallback(() => {
        setDialogMode(null);
    }, []);

    const confirm = (deltaAmount: number) => {
        if (!dialogMode) return;

        const nextAmount =
            dialogMode === 'increase'
                ? amount + deltaAmount
                : amount - deltaAmount;

        // 副作用は state の更新関数の外で行う（描画中に他のコンポーネントを更新しないため）
        appendHistoryEntry(historyStorageKey, {
            kind: dialogMode,
            delta: deltaAmount,
            after: nextAmount,
        });
        markChanged();
        setAmount(nextAmount);
        closeDialog();
    };

    // biome-ignore lint/correctness/useExhaustiveDependencies: lastPullAt is an intentional re-read trigger after server pull
    useEffect(() => {
        setHasHydratedFromStorage(false);
        const storedAmount = readAmountFromLocalStorage(storageKey);
        setAmount(storedAmount ?? 0);
        setHasHydratedFromStorage(true);
    }, [storageKey, lastPullAt]);

    useEffect(() => {
        if (!hasHydratedFromStorage) return;
        // 読み込み直後やサーバーから取り込んだ直後など、値が変わっていなければ同期しない
        if (readAmountFromLocalStorage(storageKey) === amount) return;
        writeAmountToLocalStorage(storageKey, amount);
        markChanged();
    }, [amount, hasHydratedFromStorage, markChanged, storageKey]);

    return (
        <fieldset aria-label={name} className={styles.container}>
            <div className={styles.headerRow}>
                <div className={styles.name}>{name}</div>
                <div className={styles.amount}>{formatCurrency(amount)}</div>
            </div>
            <div className={styles.actions}>
                <button
                    type="button"
                    className={styles.actionButton({
                        kind: 'increase',
                    })}
                    onClick={() => setDialogMode('increase')}
                >
                    +
                </button>
                <button
                    type="button"
                    className={styles.actionButton({
                        kind: 'decrease',
                    })}
                    onClick={() => setDialogMode('decrease')}
                >
                    -
                </button>
                <button
                    type="button"
                    className={styles.actionButton({
                        kind: 'history',
                    })}
                    aria-label="履歴"
                    onClick={() =>
                        navigate({ to: '/history/$name', params: { name } })
                    }
                >
                    履歴
                </button>
            </div>

            {dialogMode !== null
                ? createPortal(
                      <DeltaAmountDialog
                          name={name}
                          mode={dialogMode}
                          onConfirm={confirm}
                          onCancel={closeDialog}
                      />,
                      document.body
                  )
                : null}
        </fieldset>
    );
}

export interface HistoryEntry {
    id: string;
    at: string;
    kind: 'increase' | 'decrease';
    delta: number;
    after: number;
}

function appendHistoryEntry(
    historyStorageKey: string,
    input: Pick<HistoryEntry, 'kind' | 'delta' | 'after'>
) {
    const current = readHistoryFromLocalStorage(historyStorageKey);
    const next: HistoryEntry[] = [
        {
            id: createHistoryEntryId(),
            at: new Date().toISOString(),
            ...input,
        },
        ...current,
    ];

    writeHistoryToLocalStorage(historyStorageKey, next);
}

function createHistoryEntryId() {
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function readHistoryFromLocalStorage(key: string): HistoryEntry[] {
    if (typeof window === 'undefined') return [];
    if (!('localStorage' in window)) return [];

    const raw = window.localStorage.getItem(key);
    if (raw === null) return [];

    try {
        const parsed = JSON.parse(raw) as unknown;
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(isHistoryEntry);
    } catch {
        return [];
    }
}

function isHistoryEntry(value: unknown): value is HistoryEntry {
    if (!value || typeof value !== 'object') return false;

    const record = value as Record<string, unknown>;
    return (
        typeof record.id === 'string' &&
        typeof record.at === 'string' &&
        (record.kind === 'increase' || record.kind === 'decrease') &&
        typeof record.delta === 'number' &&
        Number.isSafeInteger(record.delta) &&
        record.delta > 0 &&
        typeof record.after === 'number' &&
        Number.isSafeInteger(record.after)
    );
}

function writeHistoryToLocalStorage(
    key: string,
    entries: HistoryEntry[]
): void {
    if (typeof window === 'undefined') return;
    if (!('localStorage' in window)) return;

    window.localStorage.setItem(key, JSON.stringify(entries));
}

function formatCurrency(value: number) {
    return `￥${value.toLocaleString()}`;
}

export function readAmountFromLocalStorage(key: string): number | null {
    if (typeof window === 'undefined') return null;
    if (!('localStorage' in window)) return null;

    const raw = window.localStorage.getItem(key);
    if (raw === null) return null;

    const parsed = Number(raw);
    if (!Number.isSafeInteger(parsed)) return null;
    return parsed;
}

function writeAmountToLocalStorage(key: string, amount: number): void {
    if (typeof window === 'undefined') return;
    if (!('localStorage' in window)) return;

    window.localStorage.setItem(key, String(amount));
}
