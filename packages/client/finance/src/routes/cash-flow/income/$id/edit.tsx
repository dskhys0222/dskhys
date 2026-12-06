import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { BudgetItemForm } from '@/features/budget/components/BudgetItemForm';
import { INCOME_CATEGORIES } from '@/features/budget/constants/categories';
import { useIncomeStore } from '@/features/budget/store/incomeStore';
import { styles } from '../../../styles';

export const Route = createFileRoute('/cash-flow/income/$id/edit')({
    component: IncomeEditPage,
});

function IncomeEditPage() {
    const navigate = useNavigate();
    const { id } = Route.useParams();

    const item = useIncomeStore((state) =>
        state.items.find((i) => i.id === id)
    );
    const updateItem = useIncomeStore((state) => state.updateItem);

    if (!item) {
        return (
            <div className={styles.pageStack}>
                <p>収入が見つかりません</p>
                <button
                    type="button"
                    onClick={() => navigate({ to: '/cash-flow' })}
                >
                    戻る
                </button>
            </div>
        );
    }

    const backToDetail = () => navigate({ to: `/cash-flow/income/${id}` });

    return (
        <BudgetItemForm
            // 別の項目の編集画面へ移ったときに前の値が残らないよう作り直す
            key={id}
            title="収入を編集"
            categories={INCOME_CATEGORIES}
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
