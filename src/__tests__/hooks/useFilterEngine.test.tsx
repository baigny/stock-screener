import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import useFilterEngine from "../../hooks/useFilterEngine";
import { generateMockStocks } from "../../lib/mockDataGenerator";
import { usePriceStore, useStockStore } from "../../stores/stockStore";

const [seed] = generateMockStocks(1);

afterEach(() => {
  cleanup();
  useStockStore.getState().clearAllFilters();
  usePriceStore.setState({ livePrices: new Map() });
  vi.useRealTimers();
});

it("combines an OR group with mandatory AND criteria", () => {
  const stocks = [
    { ...seed, symbol: "A", lastPrice: 20, roe: 20 },
    { ...seed, symbol: "B", lastPrice: 30, roe: 20 },
    { ...seed, symbol: "C", lastPrice: 20, roe: 5 },
    { ...seed, symbol: "D", lastPrice: 40, roe: 20 },
  ];
  const store = useStockStore.getState();
  store.setFilters([
    {
      id: "twenty",
      field: "lastPrice",
      operator: "eq",
      value: 20,
      enabled: true,
    },
    {
      id: "thirty",
      field: "lastPrice",
      operator: "eq",
      value: 30,
      enabled: true,
    },
    { id: "roe", field: "roe", operator: "gt", value: 15, enabled: true },
  ]);
  store.toggleOrFilter("twenty");
  store.toggleOrFilter("thirty");
  const { result } = renderHook(() => useFilterEngine(stocks));
  expect(result.current.matches.map(({ symbol }) => symbol)).toEqual([
    "A",
    "B",
  ]);
  act(() => store.setFilterOperator("or"));
  expect(result.current.matches).toEqual(stocks);
});

it("expires a recently updated quote without another batch", () => {
  vi.useFakeTimers();
  useStockStore.getState().setFilters([
    {
      id: "recent",
      field: "recentlyUpdated",
      operator: "eq",
      value: true,
      enabled: true,
    },
  ]);
  usePriceStore
    .getState()
    .batchUpdatePrices(
      new Map([[seed.symbol, { ...seed, timestamp: Date.now() }]]),
    );
  const { result } = renderHook(() => useFilterEngine([seed]));
  expect(result.current.matches).toEqual([seed]);
  act(() => vi.advanceTimersByTime(60_000));
  expect(result.current.matches).toEqual([]);
});
