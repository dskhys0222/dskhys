import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { CustomAggregationForm } from '@/features/portfolio/components/CustomAggregationForm';
import { customAggregationFormStyles as styles } from '@/features/portfolio/components/CustomAggregationForm.styles';
import {
    useCustomAggregationsStore,
    useStocksStore,
} from '@/features/portfolio/stores';

export const Route = createFileRoute('/portfolio/summary/new')({
    component: NewCustomAggregationPage,
});

function NewCustomAggregationPage() {
    const navigate = useNavigate();
    const stocks = useStocksStore((state) => state.stocks);
    const addCustomAggregation = useCustomAggregationsStore(
        (state) => state.addCustomAggregation
    );

    return (
        <div className={styles.page}>
            <div className={styles.header}>
                <h2 className={styles.title}>カスタム集計を追加</h2>
            </div>
            <CustomAggregationForm
                stocks={stocks}
                submitLabel="追加"
                onSubmit={(values) => {
                    addCustomAggregation(values);
                    navigate({ to: '/portfolio/summary' });
                }}
            />
        </div>
    );
}
