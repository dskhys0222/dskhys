import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { BudgetItemForm } from '@/features/budget/components/BudgetItemForm';
import { EXPENSE_CATEGORIES } from '@/features/budget/constants/categories';
import { useExpenseStore } from '@/features/budget/store/expenseStore';

export const Route = createFileRoute('/cash-flow/expense/add')({
    component: ExpenseAddPage,
});

function ExpenseAddPage() {
    const navigate = useNavigate();
    const addItem = useExpenseStore((state) => state.addItem);

    return (
        <BudgetItemForm
            title="支出を追加"
            categories={EXPENSE_CATEGORIES}
            submitLabel="追加"
            onSubmit={(item) => {
                addItem(item);
                navigate({ to: '/cash-flow' });
            }}
            onCancel={() => navigate({ to: '/cash-flow' })}
        />
    );
}
