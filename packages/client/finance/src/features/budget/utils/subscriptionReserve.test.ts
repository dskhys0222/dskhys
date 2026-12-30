import { describe, expect, it } from 'vitest';
import {
    getSubscriptionReserve,
    getTotalSubscriptionReserve,
} from './subscriptionReserve';

const yearly = (pricePerYear: number, renewalMonth?: string) => ({
    pricePerYear,
    renewalMonth,
});

describe('getSubscriptionReserve', () => {
    it.each([
        [4, 1, 1000],
        [5, 2, 2000],
        [12, 9, 9000],
        [1, 10, 10000],
        [3, 12, 12000],
    ])(
        '4月更新・年額12,000円は %d月に %dか月分の %d円',
        (month, months, amount) => {
            expect(getSubscriptionReserve(yearly(12000, '4'), month)).toEqual({
                months,
                amount,
            });
        }
    );

    it('1円未満は切り上げ、更新月の前月にはちょうど年額になる', () => {
        expect(getSubscriptionReserve(yearly(5900, '4'), 4)?.amount).toBe(492);
        expect(getSubscriptionReserve(yearly(5900, '4'), 3)?.amount).toBe(5900);
    });

    it.each([undefined, '', '0', '13', '1.5', '不明'])(
        '更新月が %j なら対象外',
        (renewalMonth) => {
            expect(
                getSubscriptionReserve(yearly(12000, renewalMonth), 4)
            ).toBeNull();
        }
    );

    it('年額が0なら対象外', () => {
        expect(getSubscriptionReserve(yearly(0, '4'), 4)).toBeNull();
    });
});

describe('getTotalSubscriptionReserve', () => {
    it('対象外を除いて合計する', () => {
        expect(
            getTotalSubscriptionReserve(
                [yearly(12000, '4'), yearly(6000, '6'), yearly(9999)],
                6
            )
        ).toBe(3500);
    });
});
