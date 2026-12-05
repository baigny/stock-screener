"use client";

import { useRef, useState } from "react";
import useFilterEngine from "../../hooks/useFilterEngine";
import useStockData from "../../hooks/useStockData";
import { formatPrice } from "../../lib/stockFormatting";
import type { Stock } from "../../types/stock";
import StockChartPanel from "../Chart/StockChartPanel";
import FilterPanel from "../FilterPanel/FilterPanel";
import FeatureErrorBoundary from "../Layout/FeatureErrorBoundary";
import DataGrid from "./DataGrid";

function FilteredResults({ stocks }: { stocks: Stock[] }) {
  const result = useFilterEngine(stocks);
  const [chartStock, setChartStock] = useState<Stock>();
  const gridContainer = useRef<HTMLDivElement>(null);
  const chartContainer = useRef<HTMLDivElement>(null);
  const focusGrid = () =>
    gridContainer.current?.querySelector<HTMLElement>('[role="grid"]')?.focus();
  const openStock = (symbol: string) => {
    if (!window.matchMedia?.("(min-width: 1280px)").matches) return false;
    const stock = stocks.find((entry) => entry.symbol === symbol);
    if (!stock) return false;
    if (chartStock?.symbol === symbol)
      chartContainer.current
        ?.querySelector<HTMLElement>('[aria-label="Stock chart"]')
        ?.focus();
    setChartStock(stock);
    return true;
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 xl:flex-row">
      <FeatureErrorBoundary name="Filters">
        <FilterPanel stocks={stocks} count={result.matches.length} />
      </FeatureErrorBoundary>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 xl:flex-row">
        <div
          ref={gridContainer}
          className="flex min-h-0 min-w-0 flex-[3] flex-col"
        >
          {!result.matches.length && (
            <p className="mb-2 text-sm text-slate-600">
              No stocks match these filters.
            </p>
          )}
          <FeatureErrorBoundary name="Stock grid">
            <DataGrid
              stocks={result.matches}
              onOpenStock={openStock}
              onTabToChart={
                chartStock
                  ? () =>
                      chartContainer.current
                        ?.querySelector<HTMLElement>(
                          '[aria-label="Stock chart"]',
                        )
                        ?.focus()
                  : undefined
              }
            />
          </FeatureErrorBoundary>
        </div>
        {chartStock && (
          <div
            ref={chartContainer}
            className="min-h-0 min-w-0 flex-[2] overflow-auto rounded-xl border border-slate-200 bg-white p-3 max-xl:max-h-[45dvh]"
          >
            <div className="mb-2 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">
                  {chartStock.symbol} · {chartStock.companyName}
                </h2>
                <p className="text-sm tabular-nums">
                  {formatPrice(chartStock.lastPrice)}
                </p>
              </div>
              <button
                type="button"
                className="rounded border px-2 py-1 text-sm"
                aria-label="Close stock chart"
                onClick={() => {
                  setChartStock(undefined);
                  focusGrid();
                }}
              >
                Close
              </button>
            </div>
            <StockChartPanel
              symbol={chartStock.symbol}
              onBackToGrid={focusGrid}
            />
          </div>
        )}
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
