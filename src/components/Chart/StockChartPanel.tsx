"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import FeatureErrorBoundary from "../Layout/FeatureErrorBoundary";

const StockChart = dynamic(() => import("./StockChart"), {
  ssr: false,
  loading: () => <p role="status">Loading chart…</p>,
});

export default function StockChartPanel({
  symbol,
  onBackToGrid,
}: {
  symbol: string;
  onBackToGrid?: () => void;
}) {
  const region = useRef<HTMLDivElement>(null);
  useEffect(() => {
    region.current?.focus();
  }, [symbol]);
  return (
    <div
      ref={region}
      tabIndex={-1}
      role="region"
      aria-label="Stock chart"
      onKeyDown={(event) => {
        if (
          event.target === event.currentTarget &&
          event.key === "Tab" &&
          event.shiftKey &&
          onBackToGrid
        ) {
          event.preventDefault();
          onBackToGrid();
        }
      }}
    >
      <FeatureErrorBoundary name="Stock chart">
        <StockChart key={symbol} symbol={symbol} />
      </FeatureErrorBoundary>
    </div>
  );
}
