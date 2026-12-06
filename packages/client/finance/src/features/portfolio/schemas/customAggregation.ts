import { z } from 'zod';
import type {
    CustomAggregationAttribute,
    CustomAggregationStockAssignment,
} from '../types';

// 空欄（NaN）を未設定として扱う
const optionalRatio = z.preprocess(
    (val) =>
        val === '' ||
        val === null ||
        (typeof val === 'number' && Number.isNaN(val))
            ? undefined
            : val,
    z.number().nonnegative('理想比は0以上で入力してください').optional()
);

export const customAggregationSchema = z
    .object({
        name: z.string().trim().min(1, '集計名を入力してください'),
        attributes: z.array(
            z.object({
                // 名前を変えても銘柄の割り当てが外れないよう、属性はキーで識別する
                key: z.string(),
                name: z.string(),
                color: z.string(),
                targetRatio: optionalRatio,
            })
        ),
        assignments: z.array(
            z.object({
                stockId: z.string(),
                attributeKey: z.string(),
            })
        ),
    })
    .superRefine((data, ctx) => {
        const names = data.attributes
            .map((a) => a.name.trim())
            .filter((name) => name !== '');
        if (names.length === 0) {
            ctx.addIssue({
                code: 'custom',
                path: ['attributes', 'root'],
                message: '少なくとも1つの属性を入力してください',
            });
        } else if (new Set(names).size !== names.length) {
            ctx.addIssue({
                code: 'custom',
                path: ['attributes', 'root'],
                message: '属性名が重複しています',
            });
        }
    });

export type CustomAggregationFormInput = z.input<
    typeof customAggregationSchema
>;
export type CustomAggregationFormValues = z.output<
    typeof customAggregationSchema
>;

/** フォームの値をストアに保存する形に変換する */
export function toCustomAggregation(values: CustomAggregationFormValues): {
    name: string;
    attributes: CustomAggregationAttribute[];
    stockAssignments: CustomAggregationStockAssignment[];
} {
    const attributes = values.attributes
        .map((a) => ({ ...a, name: a.name.trim() }))
        .filter((a) => a.name !== '');
    const nameByKey = new Map(attributes.map((a) => [a.key, a.name]));

    return {
        name: values.name,
        attributes: attributes.map(({ name, color, targetRatio }) =>
            targetRatio === undefined
                ? { name, color }
                : { name, color, targetRatio }
        ),
        stockAssignments: values.assignments.flatMap(
            ({ stockId, attributeKey }) => {
                const attributeName = nameByKey.get(attributeKey);
                return attributeName ? [{ stockId, attributeName }] : [];
            }
        ),
    };
}
