import { describe, expect, it } from 'vitest';
import {
    customAggregationSchema,
    toCustomAggregation,
} from './customAggregation';

const base = {
    name: 'コア・サテライト',
    attributes: [
        { key: 'a', name: 'コア', color: '#2E7D32', targetRatio: '70' },
        { key: 'b', name: 'サテライト', color: '#1976D2', targetRatio: '' },
    ],
    assignments: { s1: 'a', s2: 'b', s3: '' },
};

describe('customAggregationSchema', () => {
    it('正しい入力を受け付け、空の理想比を未設定にする', () => {
        const result = customAggregationSchema.parse(base);
        expect(result.attributes[0].targetRatio).toBe(70);
        expect(result.attributes[1].targetRatio).toBeUndefined();
    });

    it('集計名が空ならエラーにする', () => {
        expect(
            customAggregationSchema.safeParse({ ...base, name: ' ' }).success
        ).toBe(false);
    });

    it.each(['-', 'abc', '-1'])('理想比 %s はエラーにする', (targetRatio) => {
        const result = customAggregationSchema.safeParse({
            ...base,
            attributes: [{ ...base.attributes[0], targetRatio }],
        });
        expect(result.success).toBe(false);
    });

    it('属性名がすべて空ならエラーにする', () => {
        const result = customAggregationSchema.safeParse({
            ...base,
            attributes: [
                { key: 'a', name: '', color: '#000', targetRatio: '' },
            ],
            assignments: {},
        });
        expect(result.success).toBe(false);
    });

    it('属性名が重複していればエラーにする', () => {
        const result = customAggregationSchema.safeParse({
            ...base,
            attributes: [
                { key: 'a', name: 'コア', color: '#000', targetRatio: '' },
                { key: 'b', name: ' コア ', color: '#111', targetRatio: '' },
            ],
        });
        expect(result.success).toBe(false);
    });

    it('銘柄に割り当てた属性の名前が空ならエラーにする', () => {
        const result = customAggregationSchema.safeParse({
            ...base,
            attributes: [
                base.attributes[0],
                { ...base.attributes[1], name: '' },
            ],
        });
        expect(result.success).toBe(false);
    });
});

describe('toCustomAggregation', () => {
    it('属性キーを属性名に変換し、未割り当て・空の属性・削除された銘柄を除く', () => {
        const values = customAggregationSchema.parse({
            ...base,
            attributes: [
                ...base.attributes,
                { key: 'c', name: '', color: '#000', targetRatio: '' },
            ],
            assignments: { ...base.assignments, removed: 'a' },
        });
        expect(toCustomAggregation(values, ['s1', 's2', 's3'])).toEqual({
            name: 'コア・サテライト',
            attributes: [
                { name: 'コア', color: '#2E7D32', targetRatio: 70 },
                { name: 'サテライト', color: '#1976D2' },
            ],
            stockAssignments: [
                { stockId: 's1', attributeName: 'コア' },
                { stockId: 's2', attributeName: 'サテライト' },
            ],
        });
    });
});
