"use client";

import useStockData from "../../hooks/useStockData";
import DataGrid from "./DataGrid";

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
  return <DataGrid stocks={stocks.data} />;
}
