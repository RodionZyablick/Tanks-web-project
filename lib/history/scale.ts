import { dayTime } from './progress';

/** Круглые деления оси, которые целиком накрывают значения. step не бывает мельче minStep. */
export function niceTicks(values: number[], minStep: number, count = 4) {
  let low = Math.min(...values);
  let high = Math.max(...values);
  if (high - low < minStep) {
    low -= minStep;
    high += minStep;
  }
  const rough = (high - low) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(minStep, ([1, 2, 5, 10].find((k) => k * power >= rough) ?? 10) * power);
  const from = Math.floor(low / step + 1e-9);
  const to = Math.ceil(high / step - 1e-9);
  // Умножение вместо накопления, чтобы не копить ошибку округления
  const ticks = Array.from({ length: to - from + 1 }, (_, i) => Number(((from + i) * step).toFixed(6)));
  return { ticks, digits: Math.max(0, -Math.floor(Math.log10(step) + 1e-9)) };
}

/** Даты для подписей: первая, последняя и равномерно между ними, без повторов. */
export function dayTicks(first: string, last: string, count: number) {
  const start = dayTime(first);
  const span = dayTime(last) - start;
  const days = Array.from({ length: count }, (_, i) =>
    new Date(start + (span * i) / (count - 1)).toISOString().slice(0, 10),
  );
  return [...new Set(days)];
}
