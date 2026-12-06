import { useEffect, useId, useRef, useState } from 'react';
import { mergeLegacyIntoLocal } from '../../legacy';
import { collectSnapshot, type FinanceSnapshot } from '../../snapshot';
import { useFinanceSyncStore } from '../../syncStore';
import { useSyncTriggerStore } from '../../syncTriggerStore';
import { styles } from './styles';

interface SummaryRow {
    label: string;
    count: (snapshot: FinanceSnapshot) => number;
}

/** どちらを残すか判断しやすいよう、件数を並べて比べる項目 */
const SUMMARY_ROWS: SummaryRow[] = [
    { label: '予算項目', count: (s) => s.budget.items.length },
    {
        label: '予算の増減履歴',
        count: (s) =>
            Object.values(s.budget.histories).reduce(
                (sum, entries) => sum + entries.length,
                0
            ),
    },
    { label: '支出', count: (s) => s.budget.expenses.length },
    { label: '収入', count: (s) => s.budget.incomes.length },
    {
        label: 'サブスク（契約中）',
        count: (s) => s.budget.activeSubscriptions.length,
    },
    {
        label: 'サブスク（候補）',
        count: (s) => s.budget.subscriptionCandidates.length,
    },
    { label: '銘柄', count: (s) => s.portfolio.stocks.length },
    {
        label: 'カスタム集計',
        count: (s) => s.portfolio.customAggregations.length,
    },
];

const formatDateTime = (iso: string) => new Date(iso).toLocaleString('ja-JP');

/**
 * 同期の競合をポップアップで知らせ、このデバイスとサーバーのどちらのデータを残すか選ばせる。
 * 「あとで選ぶ」で閉じても、設定画面のデータ同期からいつでも選べる。
 */
export function SyncConflictDialog() {
    const hasConflict = useFinanceSyncStore((s) => s.hasConflict);
    const serverSnapshot = useFinanceSyncStore((s) => s.serverSnapshot);
    const isSyncing = useFinanceSyncStore((s) => s.isSyncing);
    const syncError = useFinanceSyncStore((s) => s.syncError);
    const resolveConflict = useFinanceSyncStore((s) => s.resolveConflict);
    const dataVersion = useSyncTriggerStore((s) => s.dataVersion);

    const [dismissed, setDismissed] = useState(false);
    const [local, setLocal] = useState<FinanceSnapshot | null>(null);
    const titleId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);

    const open = hasConflict && !dismissed;

    // 競合が解消したら、次の競合ではまた表示する
    useEffect(() => {
        if (!hasConflict) setDismissed(false);
    }, [hasConflict]);

    // 表示中はこのデバイスのデータを読み直す（競合中に編集しても比較を最新にする）
    // biome-ignore lint/correctness/useExhaustiveDependencies: dataVersion はデータが変わったことを知るためだけに使う
    useEffect(() => {
        setLocal(open ? collectSnapshot() : null);
    }, [open, dataVersion]);

    // 表示したらダイアログ自体にフォーカスする。
    // 別の操作の途中で開いても、Enter や Space でいきなりどちらかを選んでしまわないよう、選択肢にはフォーカスしない。
    // 閉じたら元の位置にフォーカスを戻す
    useEffect(() => {
        if (!open) return;
        const previous =
            document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
        dialogRef.current?.focus({ preventScroll: true });
        return () => {
            if (previous?.isConnected) previous.focus({ preventScroll: true });
        };
    }, [open]);

    // Esc で閉じる。Tab の移動はダイアログの中に留める
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setDismissed(true);
                return;
            }
            if (e.key !== 'Tab') return;
            const dialog = dialogRef.current;
            if (!dialog) return;
            const focusable = Array.from(
                dialog.querySelectorAll<HTMLElement>('button:not(:disabled)')
            );
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (!first || !last) {
                e.preventDefault();
                dialog.focus();
                return;
            }
            const active = document.activeElement;
            const outside = !dialog.contains(active);
            if (
                e.shiftKey &&
                (active === first || active === dialog || outside)
            ) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && (active === last || outside)) {
                e.preventDefault();
                first.focus();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open]);

    if (!open) return null;

    // revision が null なのは旧形式からの移行候補
    const isLegacyCandidate = serverSnapshot?.revision === null;
    // 旧データで埋める候補は「サーバー」を選んだ時点のローカルから作り直すので、表示も今のローカルから計算する
    const legacy = serverSnapshot?.legacy;
    const server =
        legacy && local
            ? mergeLegacyIntoLocal(local, legacy)
            : (serverSnapshot?.snapshot ?? null);
    const serverLabel = isLegacyCandidate
        ? '以前のデータで埋めた場合'
        : 'サーバー';

    return (
        <div className={styles.overlay}>
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby={titleId}
                tabIndex={-1}
                ref={dialogRef}
                className={styles.dialog}
            >
                <h2 id={titleId} className={styles.title}>
                    <span aria-hidden="true">⚠️</span>
                    同期が競合しています
                </h2>

                <p className={styles.message}>
                    {isLegacyCandidate
                        ? 'このデバイスには未送信の変更（削除を含む）があり、サーバーには以前の形式のデータがあります。どちらを残すか選んでください。'
                        : 'このデバイスとサーバー（ほかのデバイス）の両方でデータが変更されています。どちらを残すか選んでください。選ばなかった方の変更は失われます。'}
                </p>

                {local && server && (
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th scope="col">項目</th>
                                <th scope="col">このデバイス</th>
                                <th scope="col">{serverLabel}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {SUMMARY_ROWS.map(({ label, count }) => {
                                const localCount = count(local);
                                const serverCount = count(server);
                                return (
                                    <tr
                                        key={label}
                                        className={
                                            localCount !== serverCount
                                                ? styles.changedRow
                                                : undefined
                                        }
                                    >
                                        <th scope="row">{label}</th>
                                        <td>{localCount}件</td>
                                        <td>{serverCount}件</td>
                                    </tr>
                                );
                            })}
                            {!isLegacyCandidate && (
                                <tr>
                                    <th scope="row">保存日時</th>
                                    <td>未送信</td>
                                    <td>{formatDateTime(server.exportedAt)}</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
                {local && server && (
                    <span className={styles.note}>
                        件数が違う項目を色付きで表示しています。件数が同じでも中身が違うことがあります。
                    </span>
                )}

                {syncError && <div className={styles.error}>{syncError}</div>}

                <div className={styles.choices}>
                    <button
                        type="button"
                        className={styles.choiceButton}
                        disabled={isSyncing}
                        onClick={() => resolveConflict('local')}
                    >
                        <span className={styles.choiceLabel}>
                            このデバイスのデータを残す
                        </span>
                        <span className={styles.choiceDescription}>
                            {isLegacyCandidate
                                ? 'このデバイスのデータをそのままサーバーに保存します'
                                : 'このデバイスのデータでサーバーを上書きします'}
                        </span>
                    </button>
                    <button
                        type="button"
                        className={styles.choiceButton}
                        disabled={isSyncing}
                        onClick={() => resolveConflict('server')}
                    >
                        <span className={styles.choiceLabel}>
                            サーバーのデータを残す
                        </span>
                        <span className={styles.choiceDescription}>
                            {isLegacyCandidate
                                ? 'このデバイスで空の部分を以前のデータで埋めて保存します'
                                : 'サーバーのデータでこのデバイスを上書きします'}
                        </span>
                    </button>
                </div>

                <button
                    type="button"
                    className={styles.laterButton}
                    disabled={isSyncing}
                    onClick={() => setDismissed(true)}
                >
                    あとで選ぶ（設定画面からいつでも選べます）
                </button>
            </div>
        </div>
    );
}
