import { describe, expect, it } from 'vitest';
import {
    customAggregationSchema,
    toCustomAggregation,
} from './customAggregation';

const base = {
    name: 'コア・サテライト',
    attributes: [
        { key: 'a', name: 'コア', color: '#2E7D32', targetRatio: 70 },
        { key: 'b', name: 'サテライト', color: '#1976D2', targetRatio: NaN },
    ],
    assignments: [
        { stockId: 's1', attributeKey: 'a' },
        { stockId: 's2', attributeKey: 'b' },
        { stockId: 's3', attributeKey: '' },
    ],
};

describe('customAggregationSchema', () => {
    it('正しい入力を受け付け、空の理想比を未設定にする', () => {
        const result = customAggregationSchema.parse(base);
        expect(result.attributes[1].targetRatio).toBeUndefined();
    });

    it('集計名が空ならエラーにする', () => {
        expect(
            customAggregationSchema.safeParse({ ...base, name: ' ' }).success
        ).toBe(false);
    });

    it('属性名がすべて空ならエラーにする', () => {
        const result = customAggregationSchema.safeParse({
            ...base,
            attributes: [{ key: 'a', name: '', color: '#000' }],
        });
        expect(result.success).toBe(false);
    });

    it('属性名が重複していればエラーにする', () => {
        const result = customAggregationSchema.safeParse({
            ...base,
            attributes: [
                { key: 'a', name: 'コア', color: '#000' },
                { key: 'b', name: ' コア ', color: '#111' },
            ],
        });
        expect(result.success).toBe(false);
    });
});

describe('toCustomAggregation', () => {
    it('属性キーを属性名に変換し、未割り当てと空の属性を除く', () => {
        const values = customAggregationSchema.parse({
            ...base,
            attributes: [
                ...base.attributes,
                { key: 'c', name: '', color: '#000' },
            ],
            assignments: [
                ...base.assignments,
                { stockId: 's4', attributeKey: 'c' },
            ],
        });
        expect(toCustomAggregation(values)).toEqual({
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
