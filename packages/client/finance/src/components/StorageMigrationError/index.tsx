import { css } from '../../../styled-system/css';

const styles = {
    container: css({
        maxWidth: '480px',
        margin: '0 auto',
        padding: '32px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
    }),
    title: css({ fontSize: 'lg', fontWeight: 'bold' }),
    button: css({
        alignSelf: 'flex-start',
        padding: '8px 16px',
        borderRadius: 'md',
        borderWidth: '1px',
        cursor: 'pointer',
    }),
};

/**
 * 予算の残高キーの移行に失敗したときの画面。
 * 移行が終わる前に通常の画面を出すと、新しいキーにまだない残高を 0 として表示・編集してしまうため、ここで止める。
 * 旧データは消していないので、空き容量を作って再読み込みすればやり直せる。
 */
export function StorageMigrationError() {
    return (
        <section role="alert" className={styles.container}>
            <h1 className={styles.title}>データの更新に失敗しました</h1>
            <p>
                予算の残高を新しい保存形式に移せませんでした。保存領域の空き容量が足りない可能性があります。
                データは消えていないので、ほかのサイトのデータを削除するなどして空きを作ってから、再読み込みしてください。
            </p>
            <button
                type="button"
                className={styles.button}
                onClick={() => window.location.reload()}
            >
                再読み込み
            </button>
        </section>
    );
}
