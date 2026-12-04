"use client";

import { enableMapSet } from "immer";
import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import type { FilterConfig } from "../types/filters";
import type { PriceUpdate, SortConfig } from "../types/stock";

enableMapSet();

interface StockStore {
  activeFilters: FilterConfig[];
  filterOperator: "and" | "or";
  orFilterIds: string[];
  sortConfig: SortConfig | null;
  selectedSymbol: string | null;
  watchlist: string[];
  addFilter: (filter: FilterConfig) => void;
  setFilters: (filters: FilterConfig[]) => void;
  setFilterOperator: (operator: "and" | "or") => void;
  toggleOrFilter: (id: string) => void;
  removeFilter: (id: string) => void;
  clearAllFilters: () => void;
  setSortConfig: (sort: SortConfig | null) => void;
  setSelectedSymbol: (symbol: string | null) => void;
  toggleWatchlist: (symbol: string) => void;
}

export const useStockStore = create<StockStore>()(
  devtools(
    persist(
      immer((set) => ({
        activeFilters: [],
        filterOperator: "and",
        orFilterIds: [],
        sortConfig: { column: "marketCap", direction: "desc" },
        selectedSymbol: null,
        watchlist: [],
        addFilter: (filter) =>
          set(({ activeFilters }) => {
            const index = activeFilters.findIndex(({ id }) => id === filter.id);
            if (index < 0) activeFilters.push(filter);
            else activeFilters.splice(index, 1, filter);
          }),
        setFilters: (activeFilters) =>
          set({ activeFilters, filterOperator: "and", orFilterIds: [] }),
        setFilterOperator: (filterOperator) => set({ filterOperator }),
        toggleOrFilter: (id) =>
          set(({ orFilterIds }) => ({
            orFilterIds: orFilterIds.includes(id)
              ? orFilterIds.filter((item) => item !== id)
              : [...orFilterIds, id],
          })),
        removeFilter: (id) =>
          set(({ activeFilters, orFilterIds }) => ({
            activeFilters: activeFilters.filter((filter) => filter.id !== id),
            orFilterIds: orFilterIds.filter((item) => item !== id),
          })),
        clearAllFilters: () =>
          set({ activeFilters: [], filterOperator: "and", orFilterIds: [] }),
        setSortConfig: (sortConfig) => set({ sortConfig }),
        setSelectedSymbol: (selectedSymbol) => set({ selectedSymbol }),
        toggleWatchlist: (symbol) =>
          set((state) => {
            const index = state.watchlist.indexOf(symbol);
            if (index < 0) state.watchlist.push(symbol);
            else state.watchlist.splice(index, 1);
          }),
      })),
      { name: "stock-store", partialize: ({ watchlist }) => ({ watchlist }) },
    ),
    { name: "stock-store", enabled: process.env.NODE_ENV === "development" },
  ),
);

interface PriceStore {
  livePrices: Map<string, PriceUpdate>;
  batchUpdatePrices: (updates: ReadonlyMap<string, PriceUpdate>) => void;
}

export const usePriceStore = create<PriceStore>()(
  devtools(
    immer((set) => ({
      livePrices: new Map(),
      batchUpdatePrices: (updates) =>
        set((state) => {
          updates.forEach((update, symbol) => {
            const current = state.livePrices.get(symbol);
            if (!current || update.timestamp >= current.timestamp)
              state.livePrices.set(symbol, update);
          });
        }),
    })),
    { name: "price-store", enabled: process.env.NODE_ENV === "development" },
  ),
);
