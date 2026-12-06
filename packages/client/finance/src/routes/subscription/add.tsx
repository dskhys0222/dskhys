import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { BudgetItemForm } from '@/features/budget/components/BudgetItemForm';
import { SUBSCRIPTION_CATEGORIES } from '@/features/budget/constants/categories';
import { useSubscriptionCandidateStore } from '@/features/budget/store/subscriptionStore';

export const Route = createFileRoute('/subscription/add')({
    component: SubscriptionAddPage,
});

function SubscriptionAddPage() {
    const navigate = useNavigate();
    // 新しいサブスクは追加候補に入れる
    const addCandidateSubItem = useSubscriptionCandidateStore(
        (state) => state.addItem
    );

    return (
        <BudgetItemForm
            title="追加"
            categories={SUBSCRIPTION_CATEGORIES}
            nameLabel="サービス名"
            submitLabel="追加"
            showRenewalMonth
            onSubmit={(item) => {
                addCandidateSubItem(item);
                navigate({ to: '/subscription' });
            }}
            onCancel={() => navigate({ to: '/subscription' })}
        />
    );
}
