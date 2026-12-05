import type { OHLCV } from "../types/chart";

export function calculateSma(values: readonly number[], period: number) {
  let sum = 0;
  return values.map((value, index) => {
    sum += value;
    if (index >= period) sum -= values[index - period];
    return index >= period - 1 ? sum / period : undefined;
  });
}

export function calculateEma(values: readonly number[], period: number) {
  const seed = calculateSma(values.slice(0, period), period).at(-1);
  const alpha = 2 / (period + 1);
  let average = seed;
  return values.map((value, index) => {
    if (index < period - 1) return undefined;
    if (index >= period && average !== undefined)
      average += (value - average) * alpha;
    return average;
  });
}

export function calculateBollinger(
  values: readonly number[],
  period: number,
  multiplier = 2,
) {
  return calculateSma(values, period).map((middle, index) => {
    if (middle === undefined) return undefined;
    const range = values.slice(index - period + 1, index + 1);
    const deviation = Math.sqrt(
      range.reduce((sum, value) => sum + (value - middle) ** 2, 0) / period,
    );
    return {
      middle,
      upper: middle + multiplier * deviation,
      lower: middle - multiplier * deviation,
    };
  });
}

export function calculateVolumeProfile(
  candles: readonly OHLCV[],
  count: number,
) {
  if (!candles.length) return [];
  const min = Math.min(...candles.map(({ low }) => low));
  const max = Math.max(...candles.map(({ high }) => high));
  if (min === max)
    return [
      {
        low: min,
        high: max,
        volume: candles.reduce((sum, candle) => sum + candle.volume, 0),
      },
    ];
  const width = (max - min) / count;
  const buckets = Array.from({ length: count }, (_, index) => ({
    low: min + index * width,
    high: index === count - 1 ? max : min + (index + 1) * width,
    volume: 0,
  }));
  candles.forEach(({ low, high, volume }) => {
    if (low === high) {
      const index = Math.min(count - 1, Math.floor((low - min) / width));
      buckets[index].volume += volume;
      return;
    }
    buckets.forEach((bucket, index) => {
      const overlap = Math.max(
        0,
        Math.min(high, bucket.high) - Math.max(low, bucket.low),
      );
      buckets[index].volume += (volume * overlap) / (high - low);
    });
  });
  return buckets;
}
