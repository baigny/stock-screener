import { expect, test } from "vitest";
import { usePriceStore, useStockStore } from "../../stores/stockStore";
import type { PriceUpdate } from "../../types/stock";

test("stores filter criteria and persists only the watchlist", () => {
  const store = useStockStore.getState();
  store.addFilter({
    id: "cap",
    field: "marketCap",
    operator: "gte",
    value: 20000,
    enabled: true,
  });
  store.toggleWatchlist("SIM0001");
  expect(useStockStore.getState().activeFilters).toHaveLength(1);
  expect(JSON.parse(localStorage.getItem("stock-store") ?? "{}")).toEqual({
    state: { watchlist: ["SIM0001"] },
    version: 0,
  });
  store.clearAllFilters();
  store.toggleWatchlist("SIM0001");
});

test("ignores a quote older than the current symbol quote", () => {
  const quote: PriceUpdate = {
    symbol: "SIM0001",
    lastPrice: 100,
    changeAbsolute: 2,
    changePercent: 2,
    volume: 30,
    dayHigh: 101,
    dayLow: 97,
    timestamp: 20,
  };
  const { batchUpdatePrices } = usePriceStore.getState();
  batchUpdatePrices(new Map([[quote.symbol, quote]]));
  batchUpdatePrices(
    new Map([[quote.symbol, { ...quote, lastPrice: 98, timestamp: 10 }]]),
  );
  expect(usePriceStore.getState().livePrices.get(quote.symbol)?.lastPrice).toBe(
    100,
  );
});

test("replaces a criterion by ID and removes it without changing the sort", () => {
  const { addFilter, removeFilter, setSortConfig } = useStockStore.getState();
  const originalSort = useStockStore.getState().sortConfig;
  const sort = { column: "lastPrice", direction: "asc" } as const;
  const filter = {
    id: "price",
    field: "lastPrice",
    operator: "gte",
    enabled: true,
  } as const;

  try {
    setSortConfig(sort);
    addFilter({ ...filter, value: 100 });
    addFilter({ ...filter, value: 200 });
    expect(useStockStore.getState().activeFilters).toEqual([
      { ...filter, value: 200 },
    ]);
    removeFilter(filter.id);
    expect(useStockStore.getState().activeFilters).toEqual([]);
    expect(useStockStore.getState().sortConfig).toEqual(sort);
  } finally {
    removeFilter(filter.id);
    setSortConfig(originalSort);
  }
});
