import { describe, expect, it } from 'vitest';
import {
    createCustomAggregationSchema,
    toAssignmentKey,
    toCustomAggregation,
} from './customAggregation';

const stockIds = ['s1', 's2', 's3'];
const customAggregationSchema = createCustomAggregationSchema(stockIds);

const base = {
    name: 'コア・サテライト',
    attributes: [
        { key: 'a', name: 'コア', color: '#2E7D32', targetRatio: '70' },
        { key: 'b', name: 'サテライト', color: '#1976D2', targetRatio: '' },
    ],
    assignments: {
        [toAssignmentKey('s1')]: 'a',
        [toAssignmentKey('s2')]: 'b',
        [toAssignmentKey('s3')]: '',
    },
};

describe('toAssignmentKey', () => {
    it.each([
        'Apple Inc._SBI',
        'a[0].b',
        "it's",
        '3f2b6c1e-8d4a-4c1b-9a7e-2f1d3c4b5a69',
    ])('%s を区切り文字を含まない一意なキーに変換する', (stockId) => {
        const key = toAssignmentKey(stockId);
        expect(key).toMatch(/^s[0-9a-f]+$/);
        expect(key).not.toBe(toAssignmentKey(`${stockId}x`));
    });

    it('不正なサロゲートを含む ID 同士でも別のキーにする', () => {
        expect(toAssignmentKey('\uD800')).not.toBe(toAssignmentKey('\uD801'));
    });
});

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

    it('削除された銘柄の割り当ては名前の空な属性があっても検証しない', () => {
        const result = createCustomAggregationSchema(['s1']).safeParse({
            ...base,
            attributes: [
                base.attributes[0],
                { ...base.attributes[1], name: '' },
            ],
        });
        expect(result.success).toBe(true);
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
            assignments: {
                ...base.assignments,
                [toAssignmentKey('removed')]: 'a',
            },
        });
        expect(toCustomAggregation(values, stockIds)).toEqual({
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

    it('ピリオドを含む銘柄 ID の割り当てを保存できる', () => {
        const ids = ['Apple Inc._SBI', 's1'];
        const values = createCustomAggregationSchema(ids).parse({
            ...base,
            assignments: {
                [toAssignmentKey('Apple Inc._SBI')]: 'a',
                [toAssignmentKey('s1')]: 'b',
            },
        });
        expect(toCustomAggregation(values, ids).stockAssignments).toEqual([
            { stockId: 'Apple Inc._SBI', attributeName: 'コア' },
            { stockId: 's1', attributeName: 'サテライト' },
        ]);
    });
});
