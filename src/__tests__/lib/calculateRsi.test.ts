import { expect, it } from "vitest";
import calculateRsi from "../../lib/calculateRsi";
import { findMockStock, getMockHistory } from "../../lib/mockDataGenerator";

it("smooths both gains and losses after the initial window", () => {
  const result = calculateRsi([10, 12, 11, 13, 10], 2);
  expect(result.slice(0, 2)).toEqual([undefined, undefined]);
  expect(result[2]).toBeCloseTo(66.6667, 3);
  expect(result[3]).toBeCloseTo(85.7143, 3);
  expect(result[4]).toBeCloseTo(31.5789, 3);
});

it("handles rising, falling and flat sequences", () => {
  expect(calculateRsi([1, 2, 3], 2).at(-1)).toBe(100);
  expect(calculateRsi([3, 2, 1], 2).at(-1)).toBe(0);
  expect(calculateRsi([2, 2, 2], 2).at(-1)).toBe(50);
});

it("matches the displayed RSI to the latest year of chart history", () => {
  const candles = getMockHistory("SIM0001") ?? [];
  const displayed = findMockStock("SIM0001")?.stock.rsi14;
  const result = calculateRsi(candles.slice(-252).map(({ close }) => close)).at(
    -1,
  );
  expect(displayed).toBeCloseTo(result ?? NaN, 2);
});
