import { z } from 'zod';

const amount = (label: string) =>
    z
        .number({ message: `${label}は数値で入力してください` })
        .nonnegative(`${label}は0以上で入力してください`);

/**
 * 収入・支出・サブスクの登録・変更フォームで共通のスキーマ
 */
export const budgetItemSchema = z.object({
    category: z.string().min(1, 'カテゴリを選択してください'),
    name: z
        .string()
        .trim()
        .min(1, '名称は必須です')
        .max(100, '名称は100文字以内で入力してください'),
    pricePerMonth: amount('月額'),
    pricePerYear: amount('年額'),
    remark: z.string().max(500, '備考は500文字以内で入力してください'),
    renewalMonth: z
        .string()
        .regex(/^(|[1-9]|1[0-2])$/, '更新月は1〜12で入力してください'),
});

export type BudgetItemFormValues = z.infer<typeof budgetItemSchema>;

/** フォームの値をストアに保存する形に変換する（空欄は未設定として扱う） */
export function toBudgetItem(values: BudgetItemFormValues) {
    return {
        category: values.category,
        name: values.name,
        pricePerMonth: values.pricePerMonth,
        pricePerYear: values.pricePerYear,
        remark: values.remark || undefined,
        renewalMonth: values.renewalMonth || undefined,
    };
}
