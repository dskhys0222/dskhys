import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { BudgetItemForm } from '@/features/budget/components/BudgetItemForm';
import { INCOME_CATEGORIES } from '@/features/budget/constants/categories';
import { useIncomeStore } from '@/features/budget/store/incomeStore';

export const Route = createFileRoute('/cash-flow/income/add')({
    component: IncomeAddPage,
});

function IncomeAddPage() {
    const navigate = useNavigate();
    const addItem = useIncomeStore((state) => state.addItem);

    return (
        <BudgetItemForm
            title="収入を追加"
            categories={INCOME_CATEGORIES}
            submitLabel="追加"
            onSubmit={(item) => {
                addItem(item);
                navigate({ to: '/cash-flow' });
            }}
            onCancel={() => navigate({ to: '/cash-flow' })}
        />
    );
}
