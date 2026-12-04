"use client";

import useFilterEngine from "../../hooks/useFilterEngine";
import useStockData from "../../hooks/useStockData";
import type { Stock } from "../../types/stock";
import FilterPanel from "../FilterPanel/FilterPanel";
import FeatureErrorBoundary from "../Layout/FeatureErrorBoundary";
import DataGrid from "./DataGrid";

function FilteredResults({ stocks }: { stocks: Stock[] }) {
  const result = useFilterEngine(stocks);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 xl:flex-row">
      <FeatureErrorBoundary name="Filters">
        <FilterPanel stocks={stocks} count={result.matches.length} />
      </FeatureErrorBoundary>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {!result.matches.length && (
          <p className="mb-2 text-sm text-slate-600">
            No stocks match these filters.
          </p>
        )}
        <FeatureErrorBoundary name="Stock grid">
          <DataGrid stocks={result.matches} />
        </FeatureErrorBoundary>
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
