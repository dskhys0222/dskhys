import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { EXPENSE_CATEGORIES } from '@/features/budget/constants/categories';
import { useExpenseStore } from '@/features/budget/store/expenseStore';
import { button } from '@/shared/ui/button';
import { styles } from '../../../styles';
import { detailStyles } from '../../detail.styles';

export const Route = createFileRoute('/cash-flow/expense/$id/')({
    component: ExpenseDetailPage,
});

function ExpenseDetailPage() {
    const navigate = useNavigate();
    const { id } = Route.useParams();

    const items = useExpenseStore((state) => state.items);
    const removeItem = useExpenseStore((state) => state.removeItem);

    const item = items.find((i) => i.id === id);

    if (!item) {
        return (
            <div className={styles.pageStack}>
                <p>支出が見つかりません</p>
                <button
                    type="button"
                    onClick={() => navigate({ to: '/cash-flow' })}
                    className={button({ variant: 'secondary' })}
                >
                    戻る
                </button>
            </div>
        );
    }

    const category = EXPENSE_CATEGORIES[item.category];
    const formatYen = (value: number) =>
        new Intl.NumberFormat('ja-JP', {
            style: 'currency',
            currency: 'JPY',
        }).format(value);

    return (
        <div className={styles.pageStack}>
            <h1 className={detailStyles.title}>{item.name}</h1>

            <dl className={detailStyles.card}>
                <div className={detailStyles.row}>
                    <dt className={detailStyles.term}>カテゴリー</dt>
                    <dd className={detailStyles.value}>
                        {category?.name || item.category}
                    </dd>
                </div>
                <div className={detailStyles.row}>
                    <dt className={detailStyles.term}>月額</dt>
                    <dd className={detailStyles.value}>
                        {formatYen(item.pricePerMonth)}
                    </dd>
                </div>
                <div className={detailStyles.row}>
                    <dt className={detailStyles.term}>年額</dt>
                    <dd className={detailStyles.value}>
                        {formatYen(item.pricePerYear)}
                    </dd>
                </div>
                {item.remark && (
                    <div className={detailStyles.column}>
                        <dt className={detailStyles.term}>備考</dt>
                        <dd className={detailStyles.remark}>{item.remark}</dd>
                    </div>
                )}
            </dl>

            <div className={detailStyles.actions}>
                <button
                    type="button"
                    onClick={() =>
                        navigate({ to: `/cash-flow/expense/${id}/edit` })
                    }
                    className={detailStyles.actionButton('primary')}
                >
                    編集
                </button>
                <button
                    type="button"
                    onClick={() => {
                        if (
                            window.confirm(`「${item.name}」を削除しますか？`)
                        ) {
                            removeItem(id);
                            navigate({ to: '/cash-flow' });
                        }
                    }}
                    className={detailStyles.actionButton('danger')}
                >
                    削除
                </button>
                <button
                    type="button"
                    onClick={() => navigate({ to: '/cash-flow' })}
                    className={detailStyles.actionButton('secondary')}
                >
                    戻る
                </button>
            </div>
        </div>
    );
}
