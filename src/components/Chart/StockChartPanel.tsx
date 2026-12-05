"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import FeatureErrorBoundary from "../Layout/FeatureErrorBoundary";

const StockChart = dynamic(() => import("./StockChart"), {
  ssr: false,
  loading: () => <p role="status">Loading chart…</p>,
});

export default function StockChartPanel({ symbol }: { symbol: string }) {
  const region = useRef<HTMLDivElement>(null);
  useEffect(() => {
    region.current?.focus();
  }, [symbol]);
  return (
    <div ref={region} tabIndex={-1} role="region" aria-label="Stock chart">
      <FeatureErrorBoundary name="Stock chart">
        <StockChart key={symbol} symbol={symbol} />
      </FeatureErrorBoundary>
    </div>
  );
}
