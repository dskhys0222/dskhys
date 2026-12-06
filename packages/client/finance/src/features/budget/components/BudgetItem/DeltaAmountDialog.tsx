import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { styles } from './styles';

const deltaAmountSchema = z.object({
    deltaAmount: z
        .string()
        .regex(/^\d+$/, '1以上の整数で入力してください')
        .transform(Number)
        .refine(
            (value) => Number.isSafeInteger(value) && value > 0,
            '1以上の整数で入力してください'
        ),
});

type DeltaAmountFormInput = z.input<typeof deltaAmountSchema>;
type DeltaAmountFormValues = z.output<typeof deltaAmountSchema>;

interface DeltaAmountDialogProps {
    name: string;
    mode: 'increase' | 'decrease';
    onConfirm: (deltaAmount: number) => void;
    onCancel: () => void;
}

/**
 * 増額・減額する金額を入力するダイアログ
 */
export function DeltaAmountDialog({
    name,
    mode,
    onConfirm,
    onCancel,
}: DeltaAmountDialogProps) {
    const title = mode === 'increase' ? '増額' : '減額';
    const inputId = `${name}-delta-amount`;

    const {
        register,
        handleSubmit,
        setFocus,
        formState: { isValid },
    } = useForm<DeltaAmountFormInput, unknown, DeltaAmountFormValues>({
        resolver: zodResolver(deltaAmountSchema),
        mode: 'onChange',
        defaultValues: { deltaAmount: '' },
    });

    useEffect(() => {
        setFocus('deltaAmount');
    }, [setFocus]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                onCancel();
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [onCancel]);

    return (
        <div className={styles.dialogOverlay}>
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className={styles.dialog}
            >
                <form
                    className={styles.form}
                    onSubmit={handleSubmit(({ deltaAmount }) =>
                        onConfirm(deltaAmount)
                    )}
                    noValidate
                >
                    <h2 className={styles.dialogTitle}>{title}</h2>
                    <div className={styles.field}>
                        <label className={styles.label} htmlFor={inputId}>
                            差分金額
                        </label>
                        <input
                            id={inputId}
                            type="number"
                            inputMode="numeric"
                            step={1}
                            min={1}
                            className={styles.input}
                            {...register('deltaAmount')}
                        />
                    </div>
                    <div className={styles.footer}>
                        <button
                            type="button"
                            className={styles.footerButton({
                                intent: 'ghost',
                            })}
                            onClick={onCancel}
                        >
                            キャンセル
                        </button>
                        <button
                            type="submit"
                            className={styles.footerButton({
                                intent: 'primary',
                            })}
                            disabled={!isValid}
                        >
                            確定
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
