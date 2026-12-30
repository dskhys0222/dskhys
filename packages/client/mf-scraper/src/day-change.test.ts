import { describe, expect, it } from 'vitest';
import {
    findDayChangeColumn,
    parseDayChange,
    sumDayChange,
} from './day-change.js';

describe('findDayChangeColumn', () => {
    it('should find the column by its header', () => {
        expect(findDayChangeColumn(['銘柄名', '評価額', ' 前日比\n'])).toBe(2);
    });

    it('should return -1 when there is no such header', () => {
        expect(findDayChangeColumn(['銘柄名', '評価損益'])).toBe(-1);
    });
});

describe('parseDayChange', () => {
    it.each([
        ['1,234円', 1234],
        ['+1,234円', 1234],
        ['-1,234円', -1234],
        ['▲500円', -500],
        ['\n 0円 ', 0],
    ])('should read %j as an amount', (text, expected) => {
        expect(parseDayChange(text)).toBe(expected);
    });

    it.each(['', '-', '0.5%', null, undefined])(
        'should return undefined when %j is not an amount',
        (text) => {
            expect(parseDayChange(text)).toBeUndefined();
        }
    );
});

describe('sumDayChange', () => {
    it('should add up only the known values', () => {
        expect(
            sumDayChange([{ dayChange: 300 }, {}, { dayChange: -100 }])
        ).toBe(200);
    });

    it('should return undefined when no value is known', () => {
        expect(sumDayChange([{}, {}])).toBeUndefined();
    });
});
