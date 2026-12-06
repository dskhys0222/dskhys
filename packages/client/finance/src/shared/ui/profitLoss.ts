import { css } from '../../../styled-system/css';

const positive = css({ color: 'success.fg' });
const negative = css({ color: 'danger.fg' });

/** 損益の色（プラスは緑、マイナスは赤）。値がなければ色を付けない */
export const profitLossClass = (value: number | undefined): string =>
    value === undefined ? '' : value >= 0 ? positive : negative;
