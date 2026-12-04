"use client";

import { useMemo, useSyncExternalStore } from "react";

const MOBILE = "(max-width: 767px)";
const TABLET = "(max-width: 1279px)";
const MOBILE_COLUMNS = new Set([
  "symbol",
  "lastPrice",
  "changePercent",
  "volume",
]);
const TABLET_COLUMNS = new Set([
  ...MOBILE_COLUMNS,
  "companyName",
  "sector",
  "marketCap",
  "pe",
  "rsi14",
]);

function getViewport() {
  if (window.matchMedia?.(MOBILE).matches) return "mobile";
  if (window.matchMedia?.(TABLET).matches) return "tablet";
  return "desktop";
}

function subscribe(listener: () => void) {
  const queries = [window.matchMedia?.(MOBILE), window.matchMedia?.(TABLET)];
  queries.forEach((query) => query?.addEventListener("change", listener));
  return () =>
    queries.forEach((query) => query?.removeEventListener("change", listener));
}

export default function useGridColumnVisibility(fields: readonly string[]) {
  const viewport = useSyncExternalStore(
    subscribe,
    getViewport,
    () => "desktop",
  );
  return useMemo(() => {
    if (viewport === "desktop") return {};
    const visible = viewport === "mobile" ? MOBILE_COLUMNS : TABLET_COLUMNS;
    return Object.fromEntries(
      fields.map((field) => [field, visible.has(field)]),
    );
  }, [fields, viewport]);
}
