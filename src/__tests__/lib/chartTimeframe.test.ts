import { expect, it } from "vitest";
import {
  selectChartTimeframe,
  visibleCandleWindow,
} from "../../lib/chartTimeframe";
import type { OHLCV } from "../../types/chart";

const prices: OHLCV[] = [
  {
    time: Date.UTC(2026, 10, 23) / 1000,
    open: 10,
    high: 15,
    low: 9,
    close: 14,
    volume: 100,
  },
  {
    time: Date.UTC(2026, 10, 24) / 1000,
    open: 14,
    high: 19,
    low: 12,
    close: 17,
    volume: 200,
  },
  {
    time: Date.UTC(2026, 10, 30) / 1000,
    open: 17,
    high: 20,
    low: 15,
    close: 19,
    volume: 300,
  },
];

it("preserves daily values for short lookbacks", () => {
  expect(selectChartTimeframe(prices, "1W")).toEqual({
    candles: prices,
    sessions: 5,
  });
});

it("aggregates five-year candles by week", () => {
  expect(selectChartTimeframe(prices, "5Y")).toEqual({
    candles: [{ ...prices[0], high: 19, close: 17, volume: 300 }, prices[2]],
    sessions: 2,
  });
});

it("excludes adjacent candles at fractional viewport edges", () => {
  const { start, end } = visibleCandleWindow(prices.length, {
    from: 0.2,
    to: 1.8,
  });
  expect(prices.slice(start, end)).toEqual([prices[1]]);
});

it("clips visible windows to the loaded candle bounds", () => {
  expect(visibleCandleWindow(3, { from: -3, to: 8 })).toEqual({
    start: 0,
    end: 3,
  });
  expect(visibleCandleWindow(3, { from: 5, to: 8 })).toEqual({
    start: 3,
    end: 3,
  });
});
