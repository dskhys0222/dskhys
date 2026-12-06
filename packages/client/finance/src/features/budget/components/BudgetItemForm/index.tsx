import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { Category } from '@/features/budget/constants/categories';
import {
    type BudgetItemFormInput,
    type BudgetItemFormValues,
    budgetItemSchema,
    toBudgetItem,
} from '@/features/budget/schemas/budgetItem';
import { formStyles } from './styles';

export type BudgetItemFormResult = ReturnType<typeof toBudgetItem>;

interface BudgetItemFormProps {
    title: string;
    categories: Record<string, Category>;
    /** 変更画面で現在の値を入れる。登録画面では省略する */
    initialValues?: Partial<BudgetItemFormInput>;
    nameLabel?: string;
    submitLabel: string;
    /** サブスクのみ更新月を入力する */
    showRenewalMonth?: boolean;
    onSubmit: (item: BudgetItemFormResult) => void;
    onCancel: () => void;
}

/**
 * 収入・支出・サブスクの登録・変更フォーム
 */
export function BudgetItemForm({
    title,
    categories,
    initialValues,
    nameLabel = '名称',
    submitLabel,
    showRenewalMonth = false,
    onSubmit,
    onCancel,
}: BudgetItemFormProps) {
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<BudgetItemFormInput, unknown, BudgetItemFormValues>({
        resolver: zodResolver(budgetItemSchema),
        defaultValues: {
            category: Object.keys(categories)[0] ?? '',
            name: '',
            pricePerMonth: undefined,
            pricePerYear: undefined,
            remark: '',
            renewalMonth: '',
            ...initialValues,
        },
    });

    // エラー文を入力欄の説明として読み上げられるよう、id で関連付ける
    const errorId = (field: keyof BudgetItemFormInput) =>
        errors[field] ? `${field}-error` : undefined;

    return (
        <div className={formStyles.page}>
            <div className={formStyles.header}>
                <h1 className={formStyles.title}>{title}</h1>
                <button
                    type="button"
                    className={formStyles.closeButton}
                    onClick={onCancel}
                    aria-label="閉じる"
                >
                    ✕
                </button>
            </div>

            <form
                className={formStyles.form}
                onSubmit={handleSubmit((values) =>
                    onSubmit(toBudgetItem(values))
                )}
                noValidate
            >
                <div className={formStyles.fields}>
                    <div className={formStyles.field}>
                        <label htmlFor="category" className={formStyles.label}>
                            カテゴリ
                        </label>
                        <select
                            id="category"
                            className={formStyles.control(!!errors.category)}
                            aria-invalid={!!errors.category}
                            aria-describedby={errorId('category')}
                            {...register('category')}
                        >
                            {Object.entries(categories).map(
                                ([key, category]) => (
                                    <option key={key} value={key}>
                                        {category.name}
                                    </option>
                                )
                            )}
                        </select>
                        {errors.category && (
                            <span
                                id="category-error"
                                className={formStyles.error}
                            >
                                {errors.category.message}
                            </span>
                        )}
                    </div>

                    <div className={formStyles.field}>
                        <label htmlFor="name" className={formStyles.label}>
                            {nameLabel}
                            <span className={formStyles.required}>*</span>
                        </label>
                        <input
                            id="name"
                            type="text"
                            className={formStyles.control(!!errors.name)}
                            aria-invalid={!!errors.name}
                            aria-describedby={errorId('name')}
                            {...register('name')}
                        />
                        {errors.name && (
                            <span id="name-error" className={formStyles.error}>
                                {errors.name.message}
                            </span>
                        )}
                    </div>

                    <div className={formStyles.field}>
                        <label
                            htmlFor="pricePerMonth"
                            className={formStyles.label}
                        >
                            月額 (¥)
                            <span className={formStyles.required}>*</span>
                        </label>
                        <input
                            id="pricePerMonth"
                            type="number"
                            inputMode="numeric"
                            className={formStyles.control(
                                !!errors.pricePerMonth
                            )}
                            aria-invalid={!!errors.pricePerMonth}
                            aria-describedby={errorId('pricePerMonth')}
                            {...register('pricePerMonth', {
                                valueAsNumber: true,
                            })}
                        />
                        {errors.pricePerMonth && (
                            <span
                                id="pricePerMonth-error"
                                className={formStyles.error}
                            >
                                {errors.pricePerMonth.message}
                            </span>
                        )}
                    </div>

                    <div className={formStyles.field}>
                        <label
                            htmlFor="pricePerYear"
                            className={formStyles.label}
                        >
                            年額 (¥)
                            <span className={formStyles.required}>*</span>
                        </label>
                        <input
                            id="pricePerYear"
                            type="number"
                            inputMode="numeric"
                            className={formStyles.control(
                                !!errors.pricePerYear
                            )}
                            aria-invalid={!!errors.pricePerYear}
                            aria-describedby={errorId('pricePerYear')}
                            {...register('pricePerYear', {
                                valueAsNumber: true,
                            })}
                        />
                        {errors.pricePerYear && (
                            <span
                                id="pricePerYear-error"
                                className={formStyles.error}
                            >
                                {errors.pricePerYear.message}
                            </span>
                        )}
                    </div>

                    <div className={formStyles.field}>
                        <label htmlFor="remark" className={formStyles.label}>
                            備考
                        </label>
                        <textarea
                            id="remark"
                            rows={3}
                            className={formStyles.control(!!errors.remark)}
                            aria-invalid={!!errors.remark}
                            aria-describedby={errorId('remark')}
                            {...register('remark')}
                        />
                        {errors.remark && (
                            <span
                                id="remark-error"
                                className={formStyles.error}
                            >
                                {errors.remark.message}
                            </span>
                        )}
                    </div>

                    {showRenewalMonth && (
                        <div className={formStyles.field}>
                            <label
                                htmlFor="renewalMonth"
                                className={formStyles.label}
                            >
                                更新月
                            </label>
                            <input
                                id="renewalMonth"
                                type="text"
                                inputMode="numeric"
                                placeholder="1〜12"
                                className={formStyles.control(
                                    !!errors.renewalMonth
                                )}
                                aria-invalid={!!errors.renewalMonth}
                                aria-describedby={errorId('renewalMonth')}
                                {...register('renewalMonth')}
                            />
                            {errors.renewalMonth && (
                                <span
                                    id="renewalMonth-error"
                                    className={formStyles.error}
                                >
                                    {errors.renewalMonth.message}
                                </span>
                            )}
                        </div>
                    )}
                </div>

                <div className={formStyles.buttons}>
                    <button
                        type="submit"
                        className={formStyles.submitButton}
                        disabled={isSubmitting}
                    >
                        {submitLabel}
                    </button>
                    <button
                        type="button"
                        className={formStyles.cancelButton}
                        onClick={onCancel}
                    >
                        キャンセル
                    </button>
                </div>
            </form>
        </div>
    );
}
