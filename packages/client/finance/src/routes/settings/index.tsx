import { createFileRoute } from '@tanstack/react-router';
import { AppInfo } from '@/components/AppInfo';
import {
    AccountSettings,
    FinanceSyncSettings,
} from '@/components/SyncSettings';
import { ThemeSettings } from '@/components/ThemeSettings';
import { PortfolioSettings } from '@/features/portfolio/components/PortfolioSettings';
import { styles } from '../styles';

export const Route = createFileRoute('/settings/')({
    component: SettingsPage,
});

function SettingsPage() {
    return (
        <div className={styles.pageStack}>
            <h1 className={styles.pageTitle}>設定</h1>
            <ThemeSettings />
            <AccountSettings />
            <FinanceSyncSettings />
            <PortfolioSettings />
            <AppInfo />
        </div>
    );
}
