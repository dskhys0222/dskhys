import type { Active, Over } from '@dnd-kit/core';
import { describe, expect, it } from 'vitest';
import { createAnnouncements } from './index';

const item = (id: string, label?: string) =>
    ({ id, data: { current: { label } } }) as unknown as Active & Over;

describe('createAnnouncements', () => {
    const announcements = createAnnouncements(['a', 'b', 'c']);

    it('should announce the current position when an item is picked up', () => {
        expect(announcements.onDragStart({ active: item('b', '食費') })).toBe(
            '「食費」を持ち上げました。いまは3件中2番目です。'
        );
    });

    it('should announce the target position while moving', () => {
        expect(
            announcements.onDragOver({
                active: item('a', '食費'),
                over: item('c'),
            })
        ).toBe('「食費」を3件中3番目に移動しています。');
    });

    it('should announce the final position when the item is dropped', () => {
        expect(
            announcements.onDragEnd({
                active: item('c', '交際費'),
                over: item('a'),
            })
        ).toBe('「交際費」を3件中1番目に置きました。');
    });

    it('should fall back to a generic name when no label is given', () => {
        expect(announcements.onDragEnd({ active: item('a'), over: null })).toBe(
            '項目の移動先がないため元に戻しました。'
        );
    });

    it('should announce that the position is unchanged when cancelled', () => {
        expect(
            announcements.onDragCancel({
                active: item('a', '食費'),
                over: null,
            })
        ).toBe('「食費」の並び替えを取り消しました。3件中1番目のままです。');
    });
});
