import { css } from '../../../styled-system/css';

const positive = css({ color: 'success.fg' });
const negative = css({ color: 'danger.fg' });
const neutral = css({ color: 'fg' });

/**
 * 損益の色（プラスは緑、マイナスは赤、値がなければ本文の色）。
 * 同じ要素に color を持つ別のクラスを付けると、どちらが勝つかは生成される CSS の順で決まってしまうため、
 * この関数を使う要素には color を指定しないこと
 */
export const profitLossClass = (value: number | undefined): string =>
    value === undefined ? neutral : value >= 0 ? positive : negative;
