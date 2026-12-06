import {
    isThemePreference,
    type ThemePreference,
    useThemeStore,
} from '@/shared/theme';
import { css } from '../../../styled-system/css';

const OPTIONS: { value: ThemePreference; label: string }[] = [
    { value: 'light', label: 'ライト' },
    { value: 'dark', label: 'ダーク' },
    { value: 'system', label: 'システム' },
];

const styles = {
    section: css({
        display: 'flex',
        flexDirection: 'column',
        gap: '3',
        padding: '6',
        backgroundColor: 'bg.surface',
        borderRadius: 'lg',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderColor: 'border',
    }),
    title: css({
        fontSize: 'md',
        fontWeight: 'bold',
        color: 'fg',
    }),
    description: css({
        fontSize: 'sm',
        color: 'fg.muted',
    }),
    group: css({
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '1',
        padding: '1',
        borderRadius: 'lg',
        backgroundColor: 'bg.muted',
    }),
    option: css({
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '9',
        borderRadius: 'md',
        fontSize: 'sm',
        fontWeight: 'semibold',
        color: 'fg.secondary',
        cursor: 'pointer',
        transitionProperty: 'background-color, color',
        transitionDuration: 'fast',
        _hover: { color: 'fg' },
        // 選択中
        '&:has(input:checked)': {
            backgroundColor: 'bg.surface',
            color: 'accent.fg',
            boxShadow: 'sm',
        },
        '&:has(input:focus-visible)': {
            outline: '2px solid',
            outlineColor: 'focusRing',
            outlineOffset: '2px',
        },
    }),
    radio: css({
        srOnly: true,
    }),
};

export function ThemeSettings() {
    const preference = useThemeStore((s) => s.preference);
    const setPreference = useThemeStore((s) => s.setPreference);

    return (
        <section className={styles.section} aria-labelledby="theme-title">
            <h2 id="theme-title" className={styles.title}>
                表示モード
            </h2>
            <div
                role="radiogroup"
                aria-labelledby="theme-title"
                className={styles.group}
            >
                {OPTIONS.map((option) => (
                    <label key={option.value} className={styles.option}>
                        <input
                            type="radio"
                            name="theme"
                            value={option.value}
                            checked={preference === option.value}
                            onChange={(e) => {
                                if (isThemePreference(e.target.value)) {
                                    setPreference(e.target.value);
                                }
                            }}
                            className={styles.radio}
                        />
                        {option.label}
                    </label>
                ))}
            </div>
            <p className={styles.description}>
                「システム」を選ぶと、端末のライト・ダークの設定に合わせて切り替わります。
            </p>
        </section>
    );
}
