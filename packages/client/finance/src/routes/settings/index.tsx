import { createFileRoute } from '@tanstack/react-router';
import { AppInfo } from '@/components/AppInfo';
import {
    AccountSettings,
    FinanceSyncSettings,
} from '@/components/SyncSettings';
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
            <FinanceSyncSettings />
            <PortfolioSettings />
            <AppInfo />
        </div>
    );
}
