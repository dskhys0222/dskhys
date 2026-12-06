import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import {
    type CustomAggregationFormInput,
    type CustomAggregationFormValues,
    customAggregationSchema,
    toCustomAggregation,
} from '../schemas/customAggregation';
import type { CustomAggregation, Stock } from '../types';
import { customAggregationFormStyles as styles } from './CustomAggregationForm.styles';

const DEFAULT_COLORS = [
    '#2E7D32', // 緑
    '#1976D2', // 青
    '#F57C00', // オレンジ
    '#7B1FA2', // 紫
    '#C62828', // 赤
    '#00838F', // シアン
    '#558B2F', // ライム
    '#6D4C41', // 茶
    '#FFD700', // 金
];

function formatCurrency(value: number): string {
    return new Intl.NumberFormat('ja-JP', {
        style: 'currency',
        currency: 'JPY',
        maximumFractionDigits: 0,
    }).format(value);
}

function newAttribute(index: number) {
    return {
        key: crypto.randomUUID(),
        name: '',
        color: DEFAULT_COLORS[index % DEFAULT_COLORS.length],
        targetRatio: undefined,
    };
}

function toDefaultValues(
    stocks: Stock[],
    aggregation?: CustomAggregation
): CustomAggregationFormInput {
    const attributes =
        aggregation && aggregation.attributes.length > 0
            ? aggregation.attributes.map((a) => ({
                  ...a,
                  key: crypto.randomUUID(),
              }))
            : [newAttribute(0)];
    const keyByName = new Map(attributes.map((a) => [a.name, a.key]));
    const assigned = new Map(
        aggregation?.stockAssignments.map((s) => [
            s.stockId,
            keyByName.get(s.attributeName) ?? '',
        ])
    );

    return {
        name: aggregation?.name ?? '',
        attributes,
        assignments: stocks.map((stock) => ({
            stockId: stock.id,
            attributeKey: assigned.get(stock.id) ?? '',
        })),
    };
}

interface CustomAggregationFormProps {
    stocks: Stock[];
    /** 編集時は現在の集計を渡す */
    aggregation?: CustomAggregation;
    submitLabel: string;
    onSubmit: (values: ReturnType<typeof toCustomAggregation>) => void;
}

/**
 * カスタム集計の追加・編集フォーム
 */
export function CustomAggregationForm({
    stocks,
    aggregation,
    submitLabel,
    onSubmit,
}: CustomAggregationFormProps) {
    const {
        control,
        register,
        handleSubmit,
        getValues,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm<
        CustomAggregationFormInput,
        unknown,
        CustomAggregationFormValues
    >({
        resolver: zodResolver(customAggregationSchema),
        defaultValues: toDefaultValues(stocks, aggregation),
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: 'attributes',
        keyName: 'fieldId',
    });

    const attributes = useWatch({ control, name: 'attributes' });

    const removeAttribute = (index: number) => {
        const removedKey = getValues(`attributes.${index}.key`);
        // 削除した属性を割り当てていた銘柄は未割り当てに戻す
        getValues('assignments').forEach((assignment, i) => {
            if (assignment.attributeKey === removedKey) {
                setValue(`assignments.${i}.attributeKey`, '');
            }
        });
        remove(index);
    };

    const attributesError = errors.attributes?.root?.message;
    const ratioError = fields
        .map((_, index) => errors.attributes?.[index]?.targetRatio?.message)
        .find(Boolean);

    return (
        <form
            onSubmit={handleSubmit((values) =>
                onSubmit(toCustomAggregation(values))
            )}
            className={styles.form}
            noValidate
        >
            {/* 集計名 */}
            <div className={styles.section}>
                <h3 className={styles.sectionTitle}>
                    <label htmlFor="aggregation-name">集計名称</label>
                </h3>
                <div className={styles.field}>
                    <input
                        id="aggregation-name"
                        type="text"
                        {...register('name')}
                        className={`${styles.input} ${errors.name ? styles.inputError : ''}`}
                        aria-invalid={!!errors.name}
                        placeholder="例: コア・サテライト"
                    />
                    {errors.name && (
                        <span className={styles.error}>
                            {errors.name.message}
                        </span>
                    )}
                </div>
            </div>

            {/* 属性設定 */}
            <div className={styles.section}>
                <h3 className={styles.sectionTitle}>属性設定</h3>
                <div className={styles.attributeList}>
                    {fields.map((field, index) => (
                        <div
                            key={field.fieldId}
                            className={styles.attributeItem}
                        >
                            <input
                                type="color"
                                aria-label={`属性${index + 1}の色`}
                                {...register(`attributes.${index}.color`)}
                                className={styles.colorInput}
                            />
                            <input
                                type="text"
                                aria-label={`属性${index + 1}の名前`}
                                {...register(`attributes.${index}.name`)}
                                className={`${styles.input} ${styles.attributeNameInput}`}
                                placeholder="属性名（例: コア）"
                            />
                            <input
                                type="number"
                                aria-label={`属性${index + 1}の理想比`}
                                {...register(
                                    `attributes.${index}.targetRatio`,
                                    {
                                        valueAsNumber: true,
                                    }
                                )}
                                className={`${styles.input} ${styles.ratioInput} ${errors.attributes?.[index]?.targetRatio ? styles.inputError : ''}`}
                                placeholder="理想比"
                                min="0"
                                step="0.1"
                            />
                            {fields.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => removeAttribute(index)}
                                    className={styles.removeButton}
                                >
                                    削除
                                </button>
                            )}
                        </div>
                    ))}
                    <button
                        type="button"
                        onClick={() => append(newAttribute(fields.length))}
                        className={styles.addAttributeButton}
                    >
                        + 属性を追加
                    </button>
                </div>
                {attributesError && (
                    <span className={styles.error}>{attributesError}</span>
                )}
                {ratioError && (
                    <span className={styles.error}>{ratioError}</span>
                )}
            </div>

            {/* 銘柄への属性割り当て */}
            <div className={styles.section}>
                <h3 className={styles.sectionTitle}>銘柄への属性割り当て</h3>
                {stocks.length === 0 ? (
                    <div className={styles.emptyState}>
                        銘柄が登録されていません
                    </div>
                ) : (
                    <div className={styles.stockList}>
                        {stocks.map((stock, index) => (
                            <div key={stock.id} className={styles.stockItem}>
                                <div className={styles.stockInfo}>
                                    <span className={styles.stockTicker}>
                                        {stock.ticker}
                                    </span>
                                    <span className={styles.stockName}>
                                        {stock.name}
                                    </span>
                                    <span className={styles.stockValue}>
                                        {formatCurrency(stock.value)}
                                    </span>
                                </div>
                                <select
                                    aria-label={`${stock.name}の属性`}
                                    {...register(
                                        `assignments.${index}.attributeKey`
                                    )}
                                    className={styles.select}
                                >
                                    <option value="">未割り当て</option>
                                    {attributes.map((attr, i) => (
                                        <option key={attr.key} value={attr.key}>
                                            {attr.name.trim() ||
                                                `属性${i + 1}（名前未入力）`}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ボタン */}
            <div className={styles.buttons}>
                <Link to="/portfolio/summary" className={styles.cancelButton}>
                    キャンセル
                </Link>
                <button
                    type="submit"
                    className={styles.submitButton}
                    disabled={isSubmitting}
                >
                    {submitLabel}
                </button>
            </div>
        </form>
    );
}
