import type { SVGProps } from 'react';

const base: SVGProps<SVGSVGElement> = {
    width: 24,
    height: 24,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
};

/** 予算: 財布 */
export const BudgetIcon = () => (
    <svg {...base} aria-hidden="true">
        <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5" />
        <path d="M16 14h.01" />
    </svg>
);

/** 収支: 上下の矢印 */
export const CashFlowIcon = () => (
    <svg {...base} aria-hidden="true">
        <path d="M7 20V4" />
        <path d="m3 8 4-4 4 4" />
        <path d="M17 4v16" />
        <path d="m21 16-4 4-4-4" />
    </svg>
);

/** サブスク: 繰り返し */
export const SubscriptionIcon = () => (
    <svg {...base} aria-hidden="true">
        <path d="M21 12a9 9 0 0 0-15-6.7L3 8" />
        <path d="M3 3v5h5" />
        <path d="M3 12a9 9 0 0 0 15 6.7l3-2.7" />
        <path d="M21 21v-5h-5" />
    </svg>
);

/** 銘柄: 折れ線グラフ */
export const StocksIcon = () => (
    <svg {...base} aria-hidden="true">
        <path d="M3 3v18h18" />
        <path d="m7 14 4-4 3 3 6-6" />
    </svg>
);

/** 資産: 円グラフ */
export const AssetsIcon = () => (
    <svg {...base} aria-hidden="true">
        <path d="M21 12A9 9 0 1 1 12 3" />
        <path d="M21 12a9 9 0 0 0-9-9v9z" />
    </svg>
);

/** 設定: 歯車 */
export const SettingsIcon = () => (
    <svg {...base} aria-hidden="true">
        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);
