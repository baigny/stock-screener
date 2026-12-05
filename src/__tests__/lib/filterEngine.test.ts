import { describe, expect, it } from "vitest";
import runStockFilters from "../../lib/filterEngine";
import { generateMockStocks } from "../../lib/mockDataGenerator";
import type { FilterConfig, FilterExpression } from "../../types/filters";

const [seed] = generateMockStocks(1);
const stock = { ...seed, lastPrice: 20, pe: null, sma50: 10 };
const base = { id: "test", enabled: true };

describe("stock filter execution", () => {
  it("includes the 2x and 3x buckets in above-average volume", () => {
    const avgVolume20D = 100;
    const stocks = [
      { ...stock, avgVolume20D, volume: 99, volumeVsAvg: "Below" },
      { ...stock, avgVolume20D, volume: 100, volumeVsAvg: "Above" },
      { ...stock, avgVolume20D, volume: 101, volumeVsAvg: "Above" },
      { ...stock, avgVolume20D, volume: 200, volumeVsAvg: "2x" },
      { ...stock, avgVolume20D, volume: 300, volumeVsAvg: "3x" },
    ] satisfies (typeof stock)[];

    expect(
      runStockFilters(stocks, {
        ...base,
        field: "volumeVsAvg",
        operator: "eq",
        value: "Above",
      }).matches,
    ).toEqual(stocks.slice(2));
  });

  it.each<[FilterConfig, boolean]>([
    [{ ...base, field: "lastPrice", operator: "eq", value: 20 }, true],
    [{ ...base, field: "lastPrice", operator: "neq", value: 20 }, false],
    [{ ...base, field: "lastPrice", operator: "gt", value: 20 }, false],
    [{ ...base, field: "lastPrice", operator: "gte", value: 20 }, true],
    [{ ...base, field: "lastPrice", operator: "lt", value: 20 }, false],
    [{ ...base, field: "lastPrice", operator: "lte", value: 20 }, true],
    [
      { ...base, field: "lastPrice", operator: "between", value: [20, 30] },
      true,
    ],
    [{ ...base, field: "lastPrice", operator: "in", value: [10, 20] }, true],
    [{ ...base, field: "lastPrice", operator: "notIn", value: [20] }, false],
    [{ ...base, field: "pe", operator: "lt", value: 15 }, false],
    [{ ...base, field: "pe", operator: "neq", value: 15 }, false],
    [{ ...base, field: "symbol", operator: "contains", value: "im" }, true],
    [{ ...base, field: "symbol", operator: "startsWith", value: "sim" }, true],
    [{ ...base, field: "priceVsSma50", operator: "eq", value: "Above" }, true],
  ])("evaluates $operator on $field at the boundary", (filter, expected) => {
    expect(runStockFilters([stock], filter).matches).toHaveLength(
      expected ? 1 : 0,
    );
  });

  it("combines nested groups and skips disabled predicates", () => {
    const stocks = [
      stock,
      { ...stock, lastPrice: 30 },
      { ...stock, lastPrice: 50 },
    ];
    const expression: FilterExpression = {
      operator: "and",
      children: [
        { ...base, field: "lastPrice", operator: "lt", value: 50 },
        { ...base, field: "watchlistOnly", operator: "eq", value: true },
        {
          operator: "or",
          children: [
            { ...base, field: "lastPrice", operator: "eq", value: 20 },
            { ...base, field: "lastPrice", operator: "eq", value: 30 },
            {
              ...base,
              enabled: false,
              field: "lastPrice",
              operator: "eq",
              value: 50,
            },
          ],
        },
      ],
    };
    expect(
      runStockFilters(stocks, expression, {
        watchlist: new Set([stock.symbol]),
      }).matches,
    ).toEqual(stocks.slice(0, 2));
  });

  it("evaluates five criteria on 5,000 stocks in under 200 ms", () => {
    const stocks = generateMockStocks(5_000);
    const { matches, durationMs } = runStockFilters(stocks, {
      operator: "and",
      children: [
        { ...base, field: "lastPrice", operator: "gt", value: 50 },
        { ...base, field: "marketCap", operator: "gte", value: 100 },
        { ...base, field: "roe", operator: "gt", value: 10 },
        { ...base, field: "rsi14", operator: "between", value: [30, 70] },
        { ...base, field: "sector", operator: "in", value: ["IT", "Banking"] },
      ],
    });
    expect(matches.length).toBeGreaterThan(0);
    expect(durationMs).toBeLessThan(200);
  });
});
