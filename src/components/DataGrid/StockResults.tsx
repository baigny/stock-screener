"use client";

import useStockData from "../../hooks/useStockData";
import DataGrid from "./DataGrid";

export default function StockResults() {
  const stocks = useStockData();
  if (stocks.isPending) return <p role="status">Loading simulated stocks…</p>;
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
