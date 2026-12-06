import { describe, expect, it } from 'vitest';
import { budgetItemSchema, toBudgetItem } from './budgetItem';

const valid = {
    category: 'salary',
    name: '給与',
    pricePerMonth: 300000,
    pricePerYear: 3600000,
    remark: '',
    renewalMonth: '',
};

describe('budgetItemSchema', () => {
    it('正しい入力を受け付ける', () => {
        expect(budgetItemSchema.safeParse(valid).success).toBe(true);
    });

    it('名称が空白のみならエラーにする', () => {
        const result = budgetItemSchema.safeParse({ ...valid, name: '   ' });
        expect(result.success).toBe(false);
    });

    it('金額が未入力（NaN）ならエラーにする', () => {
        const result = budgetItemSchema.safeParse({
            ...valid,
            pricePerMonth: Number.NaN,
        });
        expect(result.success).toBe(false);
    });

    it('金額が負ならエラーにする', () => {
        const result = budgetItemSchema.safeParse({
            ...valid,
            pricePerYear: -1,
        });
        expect(result.success).toBe(false);
    });

    it.each([
        ['1', '1'],
        ['12', '12'],
        ['01', '1'],
        [' 4 ', '4'],
        ['', ''],
    ])('更新月 %j を %j として受け付ける', (renewalMonth, expected) => {
        const result = budgetItemSchema.safeParse({ ...valid, renewalMonth });
        expect(result.success && result.data.renewalMonth).toBe(expected);
    });

    it('100文字を超える名称も受け付ける（既存データを編集できるように）', () => {
        const result = budgetItemSchema.safeParse({
            ...valid,
            name: 'あ'.repeat(101),
        });
        expect(result.success).toBe(true);
    });

    it.each(['0', '13', 'a', '1e', '1.5'])(
        '更新月 %s はエラーにする',
        (renewalMonth) => {
            const result = budgetItemSchema.safeParse({
                ...valid,
                renewalMonth,
            });
            expect(result.success).toBe(false);
        }
    );
});

describe('toBudgetItem', () => {
    it('空の備考と更新月を undefined にする', () => {
        const item = toBudgetItem(budgetItemSchema.parse(valid));
        expect(item.remark).toBeUndefined();
        expect(item.renewalMonth).toBeUndefined();
    });

    it('名称の前後の空白を取り除く', () => {
        const item = toBudgetItem(
            budgetItemSchema.parse({ ...valid, name: '  給与 ' })
        );
        expect(item.name).toBe('給与');
    });
});
