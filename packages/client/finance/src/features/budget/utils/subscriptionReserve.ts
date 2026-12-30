import type { SubscriptionItem } from '@/features/budget/store/subscriptionStore';

const MONTHS_PER_YEAR = 12;

export interface SubscriptionReserve {
    /** 今月分までに積み立てているべき額 */
    amount: number;
    /** 今月分を含む積立回数（1〜12） */
    months: number;
}

/**
 * 年払いのサブスクを毎月積み立てる場合に、今月の時点であるべき額を求める。
 *
 * 更新月に年額を支払い、その月から次の更新に向けて年額の 1/12 ずつ積み立てるとみなす。
 * 更新月は 1 か月分、更新月の前月に 12 か月分（年額の全額）になる。
 * 更新月がないもの（月払いなど）と年額が 0 のものは積立の対象外で、null を返す。
 */
export function getSubscriptionReserve(
    item: Pick<SubscriptionItem, 'pricePerYear' | 'renewalMonth'>,
    currentMonth: number
): SubscriptionReserve | null {
    const renewalMonth = Number(item.renewalMonth);
    if (
        !Number.isInteger(renewalMonth) ||
        renewalMonth < 1 ||
        renewalMonth > MONTHS_PER_YEAR ||
        !(item.pricePerYear > 0)
    ) {
        return null;
    }

    const months =
        ((currentMonth - renewalMonth + MONTHS_PER_YEAR) % MONTHS_PER_YEAR) + 1;
    return {
        // 不足しないよう 1 円未満は切り上げる
        amount: Math.ceil((item.pricePerYear * months) / MONTHS_PER_YEAR),
        months,
    };
}

/** 積立の対象になるサブスクの、今月の時点であるべき額の合計 */
export function getTotalSubscriptionReserve(
    items: Pick<SubscriptionItem, 'pricePerYear' | 'renewalMonth'>[],
    currentMonth: number
): number {
    return items.reduce(
        (sum, item) =>
            sum + (getSubscriptionReserve(item, currentMonth)?.amount ?? 0),
        0
    );
}
