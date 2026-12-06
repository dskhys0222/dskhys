import { createFileRoute } from '@tanstack/react-router';
import { AccountSettings, BudgetSyncSettings } from '@/components/SyncSettings';
import { PortfolioSettings } from '@/features/portfolio/components/PortfolioSettings';
import { styles } from '../styles';

export const Route = createFileRoute('/settings/')({
    component: SettingsPage,
});

function SettingsPage() {
    return (
        <div className={styles.pageStack}>
            <h1
                style={{
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                }}
            >
                設定
            </h1>
            <AccountSettings />
            <h2
                style={{
                    fontSize: '1.25rem',
                    fontWeight: 'bold',
                }}
            >
                家計簿
            </h2>
            <BudgetSyncSettings />
            <PortfolioSettings />
        </div>
    );
}
