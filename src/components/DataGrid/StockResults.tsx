"use client";

import { useMemo } from "react";
import useStockData from "../../hooks/useStockData";
import runStockFilters from "../../lib/filterEngine";
import { usePriceStore, useStockStore } from "../../stores/stockStore";
import type { Stock } from "../../types/stock";
import FilterPanel from "../FilterPanel/FilterPanel";
import DataGrid from "./DataGrid";

function FilteredResults({ stocks }: { stocks: Stock[] }) {
  const filters = useStockStore((state) => state.activeFilters);
  const watchlist = useStockStore((state) => state.watchlist);
  const livePrices = usePriceStore((state) => state.livePrices);
  const result = useMemo(
    () =>
      runStockFilters(
        stocks,
        { operator: "and", children: filters },
        {
          watchlist: new Set(watchlist),
          livePrices,
        },
      ),
    [stocks, filters, watchlist, livePrices],
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 md:flex-row">
      <FilterPanel stocks={stocks} count={result.matches.length} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {!result.matches.length && (
          <p className="mb-2 text-sm text-slate-600">
            No stocks match these filters.
          </p>
        )}
        <DataGrid stocks={result.matches} />
      </div>
    </div>
  );
}

export default function StockResults() {
  const stocks = useStockData();
  if (stocks.isPending) {
    return (
      <div
        role="status"
        className="flex min-h-0 flex-1 items-center justify-center gap-3 text-sm text-slate-600"
      >
        <span
          aria-hidden="true"
          className="size-5 rounded-full border-2 border-slate-200 border-t-blue-600 motion-safe:animate-spin"
        />
        Loading simulated stocks…
      </div>
    );
  }
  if (stocks.isError) {
    return (
      <div role="alert">
        <p>Unable to load the simulated stock universe.</p>
        <button
          type="button"
          onClick={async () => {
            await stocks.refetch();
          }}
        >
          Retry
        </button>
      </div>
    );
  }
  return <FilteredResults stocks={stocks.data} />;
}
