"use client";

import { useEffect, useMemo, useState } from "react";
import RECENT_QUOTE_WINDOW_MS from "../constants/FILTER_TIMING";
import runStockFilters from "../lib/filterEngine";
import { usePriceStore, useStockStore } from "../stores/stockStore";
import type { FilterExpression } from "../types/filters";
import type { Stock } from "../types/stock";

export default function useFilterEngine(stocks: Stock[]) {
  const filters = useStockStore((state) => state.activeFilters);
  const operator = useStockStore((state) => state.filterOperator);
  const orFilterIds = useStockStore((state) => state.orFilterIds);
  const watchlist = useStockStore((state) => state.watchlist);
  const usesRecency = filters.some(
    (filter) => filter.enabled && filter.field === "recentlyUpdated",
  );
  const livePrices = usePriceStore((state) =>
    usesRecency ? state.livePrices : undefined,
  );
  const [clock, setClock] = useState(0);

  useEffect(() => {
    if (!livePrices?.size) return undefined;
    const now = Date.now();
    let nextExpiry = Infinity;
    livePrices.forEach(({ timestamp }) => {
      const expiry = timestamp + RECENT_QUOTE_WINDOW_MS;
      if (expiry > now) nextExpiry = Math.min(nextExpiry, expiry);
    });
    if (!Number.isFinite(nextExpiry)) return undefined;
    const timer = window.setTimeout(
      () => setClock((value) => value + 1),
      nextExpiry - now,
    );
    return () => window.clearTimeout(timer);
  }, [livePrices, clock]);

  const result = useMemo(
    () => {
      const children: FilterExpression[] = filters.filter(
        ({ id }) => operator === "or" || !orFilterIds.includes(id),
      );
      if (operator === "and" && orFilterIds.length) {
        children.push({
          operator: "or",
          children: filters.filter(({ id }) => orFilterIds.includes(id)),
        });
      }
      return runStockFilters(
        stocks,
        { operator, children },
        {
          watchlist: new Set(watchlist),
          livePrices,
        },
      );
    },
    // The clock invalidates results when a quote ages out without a new batch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stocks, filters, operator, orFilterIds, watchlist, livePrices, clock],
  );

  return result;
}
