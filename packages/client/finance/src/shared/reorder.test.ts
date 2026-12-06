import { describe, expect, it } from 'vitest';
import { moveItem } from './reorder';

const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
const ids = (list: { id: string }[]) => list.map((item) => item.id);

describe('moveItem', () => {
    it('should move an item down to the position of the target', () => {
        expect(ids(moveItem(items, 'a', 'c'))).toEqual(['b', 'c', 'a', 'd']);
    });

    it('should move an item up to the position of the target', () => {
        expect(ids(moveItem(items, 'd', 'b'))).toEqual(['a', 'd', 'b', 'c']);
    });

    it('should not mutate the original array', () => {
        moveItem(items, 'a', 'd');
        expect(ids(items)).toEqual(['a', 'b', 'c', 'd']);
    });

    it('should return the same array when ids are unknown or equal', () => {
        expect(moveItem(items, 'x', 'a')).toBe(items);
        expect(moveItem(items, 'a', 'x')).toBe(items);
        expect(moveItem(items, 'b', 'b')).toBe(items);
    });
});
