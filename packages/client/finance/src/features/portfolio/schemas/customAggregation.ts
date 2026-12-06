import { z } from 'zod';
import type {
    CustomAggregationAttribute,
    CustomAggregationStockAssignment,
} from '../types';

/**
 * 銘柄 ID をフォームの割り当てフィールド名に変換する
 *
 * React Hook Form はフィールド名の `.` や `[` をパスの区切りとして扱うため、
 * `Apple Inc._SBI` のような ID をそのまま使うとネストしたオブジェクトになってしまう。
 * 区切り文字を含まない16進表記（UTF-16 のコード単位ごとに4桁）に変換して使う。
 * 不正なサロゲートを含む ID でも別の ID と同じキーにならないよう、UTF-8 ではなくコード単位をそのまま使う
 */
export function toAssignmentKey(stockId: string): string {
    let key = 's';
    for (let i = 0; i < stockId.length; i++) {
        key += stockId.charCodeAt(i).toString(16).padStart(4, '0');
    }
    return key;
}

/**
 * カスタム集計フォームのスキーマを作る
 * @param stockIds 現在登録されている銘柄 ID（削除された銘柄の割り当ては検証しない）
 */
export const createCustomAggregationSchema = (stockIds: readonly string[]) =>
    z
        .object({
            name: z.string().trim().min(1, '集計名を入力してください'),
            attributes: z.array(
                z.object({
                    // 名前を変えても銘柄の割り当てが外れないよう、属性はキーで識別する
                    key: z.string(),
                    name: z.string(),
                    color: z.string(),
                    // 空欄は未設定。数値として読めない入力は未設定にせずエラーにする
                    targetRatio: z
                        .string()
                        .trim()
                        .refine(
                            (value) =>
                                value === '' ||
                                (Number.isFinite(Number(value)) &&
                                    Number(value) >= 0),
                            '理想比は0以上の数値で入力してください'
                        )
                        .transform((value) =>
                            value === '' ? undefined : Number(value)
                        ),
                })
            ),
            // toAssignmentKey(銘柄 ID) → 属性キー（未割り当ては空文字）
            assignments: z.record(z.string(), z.string()),
        })
        .superRefine((data, ctx) => {
            const names = data.attributes
                .map((a) => a.name.trim())
                .filter((name) => name !== '');
            const assignedKeys = new Set(
                stockIds
                    .map(
                        (stockId) => data.assignments[toAssignmentKey(stockId)]
                    )
                    .filter(Boolean)
            );

            let message: string | undefined;
            if (names.length === 0) {
                message = '少なくとも1つの属性を入力してください';
            } else if (new Set(names).size !== names.length) {
                message = '属性名が重複しています';
            } else if (
                data.attributes.some(
                    (a) => assignedKeys.has(a.key) && a.name.trim() === ''
                )
            ) {
                message = '銘柄に割り当てている属性の名前を入力してください';
            }

            if (message) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['attributes', 'root'],
                    message,
                });
            }
        });

type CustomAggregationSchema = ReturnType<typeof createCustomAggregationSchema>;
export type CustomAggregationFormInput = z.input<CustomAggregationSchema>;
export type CustomAggregationFormValues = z.output<CustomAggregationSchema>;

/**
 * フォームの値をストアに保存する形に変換する
 * @param stockIds 割り当てを保存する銘柄 ID（ここにない銘柄の割り当ては保存しない）
 */
export function toCustomAggregation(
    values: CustomAggregationFormValues,
    stockIds: readonly string[]
): {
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
        stockAssignments: stockIds.flatMap((stockId) => {
            const attributeName = nameByKey.get(
                values.assignments[toAssignmentKey(stockId)] ?? ''
            );
            return attributeName ? [{ stockId, attributeName }] : [];
        }),
    };
}
