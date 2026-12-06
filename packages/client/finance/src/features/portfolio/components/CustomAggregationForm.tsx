import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import {
    type CustomAggregationFormInput,
    type CustomAggregationFormValues,
    createCustomAggregationSchema,
    toAssignmentKey,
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
        targetRatio: '',
    };
}

function toDefaultValues(
    aggregation?: CustomAggregation
): CustomAggregationFormInput {
    const attributes =
        aggregation && aggregation.attributes.length > 0
            ? aggregation.attributes.map((a) => ({
                  key: crypto.randomUUID(),
                  name: a.name,
                  color: a.color,
                  targetRatio:
                      a.targetRatio === undefined ? '' : String(a.targetRatio),
              }))
            : [newAttribute(0)];
    const keyByName = new Map(attributes.map((a) => [a.name, a.key]));

    return {
        name: aggregation?.name ?? '',
        attributes,
        assignments: Object.fromEntries(
            (aggregation?.stockAssignments ?? []).map((s) => [
                toAssignmentKey(s.stockId),
                keyByName.get(s.attributeName) ?? '',
            ])
        ),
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
        reset,
        formState: { errors, isDirty, isSubmitting },
    } = useForm<
        CustomAggregationFormInput,
        unknown,
        CustomAggregationFormValues
    >({
        resolver: zodResolver(
            createCustomAggregationSchema(stocks.map((stock) => stock.id))
        ),
        defaultValues: toDefaultValues(aggregation),
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: 'attributes',
        keyName: 'fieldId',
    });

    const attributes = useWatch({ control, name: 'attributes' });
    const assignments = useWatch({ control, name: 'assignments' });

    // 編集中に同期などで集計が更新された場合の扱い
    // 未編集なら最新の内容で作り直し、編集中なら上書きしてよいか確認する
    const [loadedUpdatedAt, setLoadedUpdatedAt] = useState(
        aggregation?.updatedAt
    );
    const isOutdated =
        aggregation !== undefined && aggregation.updatedAt !== loadedUpdatedAt;
    const reloadLatest = () => {
        reset(toDefaultValues(aggregation));
        setLoadedUpdatedAt(aggregation?.updatedAt);
    };
    useEffect(() => {
        if (isOutdated && !isDirty) {
            reset(toDefaultValues(aggregation));
            setLoadedUpdatedAt(aggregation?.updatedAt);
        }
    }, [aggregation, isDirty, isOutdated, reset]);

    const removeAttribute = (index: number) => {
        const removedKey = getValues(`attributes.${index}.key`);
        // 削除した属性を割り当てていた銘柄は未割り当てに戻す
        for (const [assignmentKey, attributeKey] of Object.entries(
            getValues('assignments')
        )) {
            if (attributeKey === removedKey) {
                setValue(`assignments.${assignmentKey}`, '');
            }
        }
        remove(index);
    };

    const submit = handleSubmit((values) => {
        if (
            isOutdated &&
            !window.confirm(
                'この集計は編集中に別の端末などで更新されています。編集した内容で上書きしますか？'
            )
        ) {
            return;
        }
        // 一覧にない銘柄（銘柄だけのインポートなどで一時的に消えたもの）の既存の割り当ても残す
        const stockIds = new Set([
            ...stocks.map((stock) => stock.id),
            ...(aggregation?.stockAssignments ?? []).map((s) => s.stockId),
        ]);
        onSubmit(toCustomAggregation(values, [...stockIds]));
    });

    const attributesError = errors.attributes?.root?.message;
    const ratioError = fields
        .map((_, index) => errors.attributes?.[index]?.targetRatio?.message)
        .find(Boolean);

    return (
        <form onSubmit={submit} className={styles.form} noValidate>
            {isOutdated && (
                <div className={styles.outdatedNotice} role="status">
                    <span>
                        編集中にこの集計が更新されました。保存すると更新後の内容を上書きします。
                    </span>
                    <button
                        type="button"
                        onClick={reloadLatest}
                        className={styles.outdatedReloadButton}
                    >
                        最新の内容を読み込む
                    </button>
                </div>
            )}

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
                        aria-describedby={
                            errors.name ? 'aggregation-name-error' : undefined
                        }
                        placeholder="例: コア・サテライト"
                    />
                    {errors.name && (
                        <span
                            id="aggregation-name-error"
                            className={styles.error}
                        >
                            {errors.name.message}
                        </span>
                    )}
                </div>
            </div>

            {/* 属性設定 */}
            <div className={styles.section}>
                <h3 className={styles.sectionTitle}>属性設定</h3>
                <div className={styles.attributeList}>
                    {fields.map((field, index) => {
                        const hasRatioError =
                            !!errors.attributes?.[index]?.targetRatio;
                        return (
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
                                    aria-describedby={
                                        attributesError
                                            ? 'attributes-error'
                                            : undefined
                                    }
                                    {...register(`attributes.${index}.name`)}
                                    className={`${styles.input} ${styles.attributeNameInput}`}
                                    placeholder="属性名（例: コア）"
                                />
                                {/* 不正な入力を空欄と区別できるよう、number ではなく text で受け取る */}
                                <input
                                    type="text"
                                    inputMode="decimal"
                                    aria-label={`属性${index + 1}の理想比`}
                                    aria-invalid={hasRatioError}
                                    aria-describedby={
                                        hasRatioError
                                            ? 'target-ratio-error'
                                            : undefined
                                    }
                                    {...register(
                                        `attributes.${index}.targetRatio`
                                    )}
                                    className={`${styles.input} ${styles.ratioInput} ${hasRatioError ? styles.inputError : ''}`}
                                    placeholder="理想比"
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
                        );
                    })}
                    <button
                        type="button"
                        onClick={() => append(newAttribute(fields.length))}
                        className={styles.addAttributeButton}
                    >
                        + 属性を追加
                    </button>
                </div>
                {attributesError && (
                    <span id="attributes-error" className={styles.error}>
                        {attributesError}
                    </span>
                )}
                {ratioError && (
                    <span id="target-ratio-error" className={styles.error}>
                        {ratioError}
                    </span>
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
                        {stocks.map((stock) => {
                            const assignmentKey = toAssignmentKey(stock.id);
                            return (
                                <div
                                    key={stock.id}
                                    className={styles.stockItem}
                                >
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
                                    {/* 割り当ては一覧の位置ではなく銘柄 ID で持つ */}
                                    <select
                                        aria-label={`${stock.name}の属性`}
                                        {...register(
                                            `assignments.${assignmentKey}`
                                        )}
                                        className={styles.select}
                                    >
                                        <option value="">未割り当て</option>
                                        {attributes
                                            // 名前のない属性は選べないようにする（割り当て済みのものは残す）
                                            .filter(
                                                (attr) =>
                                                    attr.name.trim() !== '' ||
                                                    assignments[
                                                        assignmentKey
                                                    ] === attr.key
                                            )
                                            .map((attr) => (
                                                <option
                                                    key={attr.key}
                                                    value={attr.key}
                                                >
                                                    {attr.name.trim() ||
                                                        '（名前未入力）'}
                                                </option>
                                            ))}
                                    </select>
                                </div>
                            );
                        })}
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
