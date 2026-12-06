import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { CustomAggregationForm } from '@/features/portfolio/components/CustomAggregationForm';
import { customAggregationFormStyles as styles } from '@/features/portfolio/components/CustomAggregationForm.styles';
import {
    useCustomAggregationsStore,
    useStocksStore,
} from '@/features/portfolio/stores';

export const Route = createFileRoute('/portfolio/summary/$id/edit')({
    component: EditCustomAggregationPage,
});

function EditCustomAggregationPage() {
    const navigate = useNavigate();
    const { id } = Route.useParams();
    const stocks = useStocksStore((state) => state.stocks);
    const aggregation = useCustomAggregationsStore((state) =>
        state.customAggregations.find((a) => a.id === id)
    );
    const updateCustomAggregation = useCustomAggregationsStore(
        (state) => state.updateCustomAggregation
    );

    if (!aggregation) {
        return (
            <div className={styles.page}>
                <h2 className={styles.title}>カスタム集計が見つかりません</h2>
                <Link to="/portfolio/summary" className={styles.cancelButton}>
                    集計画面に戻る
                </Link>
            </div>
        );
    }

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <h2 className={styles.title}>カスタム集計を編集</h2>
            </div>
            <CustomAggregationForm
                // 別の集計の編集画面へ移ったときに前の値が残らないよう作り直す
                key={id}
                stocks={stocks}
                aggregation={aggregation}
                submitLabel="更新"
                onSubmit={(values) => {
                    updateCustomAggregation(id, values);
                    navigate({ to: '/portfolio/summary' });
                }}
            />
        </div>
    );
}
