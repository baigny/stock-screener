import { expect, it } from "vitest";
import {
  calculateBollinger,
  calculateEma,
  calculateSma,
  calculateVolumeProfile,
} from "../../lib/chartIndicators";
import type { OHLCV } from "../../types/chart";

const PRICES = [100, 102, 104, 103, 105, 107, 106, 108, 110, 109];
const candle = (low: number, high: number, volume: number): OHLCV => ({
  time: 0,
  open: low,
  close: high,
  low,
  high,
  volume,
});

it("matches the brief's five-period SMA example", () => {
  expect(calculateSma(PRICES, 5).slice(4)).toEqual([
    102.8, 104.2, 105, 105.8, 107.2, 108,
  ]);
});

it("returns no SMA until the full period is available", () => {
  expect(calculateSma([5, 6], 3)).toEqual([undefined, undefined]);
});

it("uses each close directly for a one-period SMA", () => {
  expect(calculateSma([5, 6], 1)).toEqual([5, 6]);
});

it("seeds EMA with SMA and matches the brief's first two values", () => {
  const ema = calculateEma(PRICES, 5);
  expect(ema[4]).toBeCloseTo(102.8);
  expect(ema[5]).toBeCloseTo(104.2);
});

it("returns no EMA for an incomplete period", () => {
  expect(calculateEma([1, 2], 3)).toEqual([undefined, undefined]);
});

it("uses population deviation in Bollinger Bands", () => {
  const band = calculateBollinger([8, 12], 2).at(-1);
  expect(band).toEqual({ middle: 10, lower: 6, upper: 14 });
});

it("collapses bands when prices are flat", () => {
  expect(calculateBollinger([9, 9], 2).at(-1)).toEqual({
    middle: 9,
    lower: 9,
    upper: 9,
  });
});

it("distributes candle volume proportionally and conserves the total", () => {
  const profile = calculateVolumeProfile(
    [candle(10, 20, 200), candle(10, 15, 100)],
    2,
  );
  expect(profile).toEqual([
    { low: 10, high: 15, volume: 200 },
    { low: 15, high: 20, volume: 100 },
  ]);
});

it("puts a candle with one traded price in a single bucket", () => {
  expect(calculateVolumeProfile([candle(15, 15, 50)], 4)).toEqual([
    { low: 15, high: 15, volume: 50 },
  ]);
});

it("returns no volume buckets without candles", () => {
  expect(calculateVolumeProfile([], 4)).toEqual([]);
});
