import { getAppVersion } from '@/shared/appVersion';
import { css } from '../../../styled-system/css';

const styles = {
    section: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '2',
        padding: '6',
        backgroundColor: 'bg.surface',
        borderRadius: 'lg',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'border',
    }),
    sectionTitle: css({
        fontSize: 'md',
        fontWeight: 'bold',
        color: 'fg',
    }),
    list: css({
        display: 'grid',
        gridTemplateColumns: 'auto 1fr',
        columnGap: '4',
        rowGap: '1',
        fontSize: 'sm',
    }),
    term: css({ color: 'fg.muted' }),
    value: css({ color: 'fg', fontFamily: 'mono' }),
};

export function AppInfo() {
    const { commit, builtAt } = getAppVersion();
    return (
        <div className={styles.section}>
            <div className={styles.sectionTitle}>アプリ情報</div>
            <dl className={styles.list}>
                <dt className={styles.term}>バージョン</dt>
                <dd className={styles.value}>{commit}</dd>
                <dt className={styles.term}>ビルド日時</dt>
                <dd className={styles.value}>{builtAt ?? '-'}</dd>
            </dl>
        </div>
    );
}
