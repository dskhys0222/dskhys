import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { SUBSCRIPTION_CATEGORIES } from '@/features/budget/constants/categories';
import {
    useActiveSubscriptionStore,
    useSubscriptionCandidateStore,
} from '@/features/budget/store/subscriptionStore';
import { useCurrentMonth } from '@/features/budget/useCurrentMonth';
import { getSubscriptionReserve } from '@/features/budget/utils/subscriptionReserve';
import { button } from '@/shared/ui/button';
import { detailStyles } from '../../cash-flow/detail.styles';
import { styles } from '../../styles';

export const Route = createFileRoute('/subscription/$id/')({
    component: SubscriptionDetailPage,
});

function SubscriptionDetailPage() {
    const navigate = useNavigate();
    const { id } = Route.useParams();
    const currentMonth = useCurrentMonth();

    const activeSubItems = useActiveSubscriptionStore((state) => state.items);
    const removeActiveSubItem = useActiveSubscriptionStore(
        (state) => state.removeItem
    );

    const candidateSubItems = useSubscriptionCandidateStore(
        (state) => state.items
    );
    const removeCandidateSubItem = useSubscriptionCandidateStore(
        (state) => state.removeItem
    );

    const item = [...activeSubItems, ...candidateSubItems].find(
        (i) => i.id === id
    );

    if (!item) {
        return (
            <div className={styles.pageStack}>
                <p>サブスクが見つかりません</p>
                <button
                    type="button"
                    onClick={() => navigate({ to: '/subscription' })}
                    className={button({ variant: 'secondary' })}
                >
                    戻る
                </button>
            </div>
        );
    }

    const isActive = activeSubItems.some((i) => i.id === id);
    // 積み立てるのは契約中のものだけ
    const reserve = isActive
        ? getSubscriptionReserve(item, currentMonth)
        : null;
    const categoryName =
        SUBSCRIPTION_CATEGORIES[item.category]?.name || item.category;

    const handleDelete = () => {
        if (window.confirm('削除しますか？')) {
            if (isActive) {
                removeActiveSubItem(id);
            } else {
                removeCandidateSubItem(id);
            }
            navigate({ to: '/subscription' });
        }
    };

    const handleEdit = () => {
        navigate({ to: `/subscription/${id}/edit` });
    };

    const handleBack = () => {
        navigate({ to: '/subscription' });
    };

    return (
        <div className={styles.pageStack}>
            <div className={detailStyles.header}>
                <h1 className={detailStyles.title}>{item.name}</h1>
                <button
                    type="button"
                    onClick={handleBack}
                    aria-label="閉じる"
                    className={button({ variant: 'ghost', size: 'icon' })}
                >
                    ✕
                </button>
            </div>

            <dl className={detailStyles.card}>
                <div className={detailStyles.row}>
                    <dt className={detailStyles.term}>カテゴリ</dt>
                    <dd className={detailStyles.value}>{categoryName}</dd>
                </div>
                <div className={detailStyles.row}>
                    <dt className={detailStyles.term}>月額</dt>
                    <dd className={detailStyles.value}>
                        ¥{item.pricePerMonth.toLocaleString()}
                    </dd>
                </div>
                <div className={detailStyles.row}>
                    <dt className={detailStyles.term}>年額</dt>
                    <dd className={detailStyles.value}>
                        ¥{item.pricePerYear.toLocaleString()}
                    </dd>
                </div>
                {item.remark && (
                    <div className={detailStyles.column}>
                        <dt className={detailStyles.term}>備考</dt>
                        <dd className={detailStyles.remark}>{item.remark}</dd>
                    </div>
                )}
                {item.renewalMonth && (
                    <div className={detailStyles.row}>
                        <dt className={detailStyles.term}>更新月</dt>
                        <dd className={detailStyles.value}>
                            {item.renewalMonth}月
                        </dd>
                    </div>
                )}
                {reserve && (
                    <div className={detailStyles.row}>
                        <dt className={detailStyles.term}>
                            積立目安（{reserve.months}/12か月）
                        </dt>
                        <dd className={detailStyles.value}>
                            ¥{reserve.amount.toLocaleString()}
                        </dd>
                    </div>
                )}
                <div className={detailStyles.row}>
                    <dt className={detailStyles.term}>ステータス</dt>
                    <dd className={detailStyles.value}>
                        {isActive ? '契約中' : '追加候補'}
                    </dd>
                </div>
            </dl>

            <div className={detailStyles.actions}>
                <button
                    type="button"
                    onClick={handleEdit}
                    className={detailStyles.actionButton('primary')}
                >
                    編集
                </button>
                <button
                    type="button"
                    onClick={handleDelete}
                    className={detailStyles.actionButton('danger')}
                >
                    削除
                </button>
            </div>
        </div>
    );
}
