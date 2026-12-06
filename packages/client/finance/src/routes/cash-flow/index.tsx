import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { SubscriptionTable } from '@/features/budget/components/SubscriptionTable';
import {
    EXPENSE_CATEGORIES,
    INCOME_CATEGORIES,
} from '@/features/budget/constants/categories';
import { useExpenseStore } from '@/features/budget/store/expenseStore';
import { useIncomeStore } from '@/features/budget/store/incomeStore';
import { styles } from '../styles';

export const Route = createFileRoute('/cash-flow/')({
    component: CashFlowPage,
});

function CashFlowPage() {
    const navigate = useNavigate();

    const incomeItems = useIncomeStore((state) => state.items);
    const removeIncomeItem = useIncomeStore((state) => state.removeItem);

    const expenseItems = useExpenseStore((state) => state.items);
    const removeExpenseItem = useExpenseStore((state) => state.removeItem);

    return (
        <div className={styles.pageStack}>
            <h1
                style={{
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                }}
            >
                収支管理
            </h1>

            <SubscriptionTable
                title="収入"
                items={incomeItems}
                categories={INCOME_CATEGORIES}
                onAdd={() => navigate({ to: '/cash-flow/income/add' })}
                onCardClick={(id) =>
                    navigate({ to: `/cash-flow/income/${id}` })
                }
                onEdit={(id) =>
                    navigate({ to: `/cash-flow/income/${id}/edit` })
                }
                onRemove={removeIncomeItem}
            />

            <SubscriptionTable
                title="支出"
                items={expenseItems}
                categories={EXPENSE_CATEGORIES}
                onAdd={() => navigate({ to: '/cash-flow/expense/add' })}
                onCardClick={(id) =>
                    navigate({ to: `/cash-flow/expense/${id}` })
                }
                onEdit={(id) =>
                    navigate({ to: `/cash-flow/expense/${id}/edit` })
                }
                onRemove={removeExpenseItem}
            />
        </div>
    );
}
