import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { BudgetItemForm } from '@/features/budget/components/BudgetItemForm';
import { EXPENSE_CATEGORIES } from '@/features/budget/constants/categories';
import { useExpenseStore } from '@/features/budget/store/expenseStore';
import { styles } from '../../../styles';

export const Route = createFileRoute('/cash-flow/expense/$id/edit')({
    component: ExpenseEditPage,
});

function ExpenseEditPage() {
    const navigate = useNavigate();
    const { id } = Route.useParams();

    const item = useExpenseStore((state) =>
        state.items.find((i) => i.id === id)
    );
    const updateItem = useExpenseStore((state) => state.updateItem);

    if (!item) {
        return (
            <div className={styles.pageStack}>
                <p>支出が見つかりません</p>
                <button
                    type="button"
                    onClick={() => navigate({ to: '/cash-flow' })}
                >
                    戻る
                </button>
            </div>
        );
    }

    const backToDetail = () => navigate({ to: `/cash-flow/expense/${id}` });

    return (
        <BudgetItemForm
            // 別の項目の編集画面へ移ったときに前の値が残らないよう作り直す
            key={id}
            title="支出を編集"
            categories={EXPENSE_CATEGORIES}
            initialValues={{
                category: item.category,
                name: item.name,
                pricePerMonth: item.pricePerMonth,
                pricePerYear: item.pricePerYear,
                remark: item.remark ?? '',
            }}
            submitLabel="保存"
            onSubmit={(values) => {
                updateItem(id, values);
                backToDetail();
            }}
            onCancel={backToDetail}
        />
    );
}
