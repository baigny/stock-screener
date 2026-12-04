import { expect, it } from "vitest";
import FILTER_PRESETS from "../../constants/FILTER_PRESETS";
import runStockFilters from "../../lib/filterEngine";
import { generateMockStocks } from "../../lib/mockDataGenerator";
import type { Stock } from "../../types/stock";

const [seed] = generateMockStocks(1);
const qualifying: Stock = {
  ...seed,
  pe: 12,
  roe: 18,
  debtToEquity: 0.4,
  dividendYield: 3,
  revenueGrowthYoY: 25,
  profitGrowthYoY: 30,
  rsi14: 60,
  lastPrice: 100,
  sma50: 90,
  sma200: 80,
  marketCap: 25000,
  roce: 20,
  promoterHolding: 55,
  avgVolume20D: 100,
  volume: 250,
  bollingerPosition: "Within",
};

it("finds real results for every preset in the seeded stock universe", () => {
  const universe = generateMockStocks();
  FILTER_PRESETS.forEach(({ name, filters }) => {
    expect(
      runStockFilters(universe, { operator: "and", children: filters }).matches
        .length,
      name,
    ).toBeGreaterThan(0);
  });
});

it.each<[string, Partial<Stock>, Partial<Stock>]>([
  ["Value Stocks", { pe: 15 }, { pe: null }],
  ["Growth Momentum", { profitGrowthYoY: 20 }, { sma50: 100 }],
  ["Large Cap Quality", { marketCap: 20000 }, { promoterHolding: 50 }],
  ["Technical Breakout", { volume: 200 }, { bollingerPosition: "Above" }],
])(
  "%s accepts a qualifying stock and excludes boundary failures",
  (name, first, second) => {
    const preset = FILTER_PRESETS.find((entry) => entry.name === name);
    expect(preset).toBeDefined();
    const { matches } = runStockFilters(
      [qualifying, { ...qualifying, ...first }, { ...qualifying, ...second }],
      { operator: "and", children: preset?.filters ?? [] },
    );
    expect(matches).toEqual([qualifying]);
  },
);
