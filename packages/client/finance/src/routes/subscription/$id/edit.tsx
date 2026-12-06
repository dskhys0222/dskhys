import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { BudgetItemForm } from '@/features/budget/components/BudgetItemForm';
import { SUBSCRIPTION_CATEGORIES } from '@/features/budget/constants/categories';
import {
    useActiveSubscriptionStore,
    useSubscriptionCandidateStore,
} from '@/features/budget/store/subscriptionStore';
import { styles } from '../../styles';

export const Route = createFileRoute('/subscription/$id/edit')({
    component: SubscriptionEditPage,
});

function SubscriptionEditPage() {
    const navigate = useNavigate();
    const { id } = Route.useParams();

    const activeSubItems = useActiveSubscriptionStore((state) => state.items);
    const updateActiveSubItem = useActiveSubscriptionStore(
        (state) => state.updateItem
    );

    const candidateSubItems = useSubscriptionCandidateStore(
        (state) => state.items
    );
    const updateCandidateSubItem = useSubscriptionCandidateStore(
        (state) => state.updateItem
    );

    const item = [...activeSubItems, ...candidateSubItems].find(
        (i) => i.id === id
    );
    const isActive = activeSubItems.some((i) => i.id === id);

    if (!item) {
        return (
            <div className={styles.pageStack}>
                <p>サブスクが見つかりません</p>
                <button
                    type="button"
                    onClick={() => navigate({ to: '/subscription' })}
                >
                    戻る
                </button>
            </div>
        );
    }

    const backToDetail = () => navigate({ to: `/subscription/${id}` });

    return (
        <BudgetItemForm
            // 別の項目の編集画面へ移ったときに前の値が残らないよう作り直す
            key={id}
            title="編集"
            categories={SUBSCRIPTION_CATEGORIES}
            initialValues={{
                category: item.category,
                name: item.name,
                pricePerMonth: item.pricePerMonth,
                pricePerYear: item.pricePerYear,
                remark: item.remark ?? '',
                renewalMonth: item.renewalMonth ?? '',
            }}
            nameLabel="サービス名"
            submitLabel="保存"
            showRenewalMonth
            onSubmit={(values) => {
                if (isActive) {
                    updateActiveSubItem(id, values);
                } else {
                    updateCandidateSubItem(id, values);
                }
                backToDetail();
            }}
            onCancel={backToDetail}
        />
    );
}
