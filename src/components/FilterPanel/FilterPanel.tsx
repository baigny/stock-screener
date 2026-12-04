"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import RANGE_CRITERIA from "../../constants/FILTER_CRITERIA";
import FILTER_PRESETS from "../../constants/FILTER_PRESETS";
import readFilterValue from "../../lib/readFilterValue";
import { useStockStore } from "../../stores/stockStore";
import type { FilterConfig } from "../../types/filters";
import type { Stock } from "../../types/stock";
import FilterField, { FilterFieldContext } from "./FilterField";
import {
  BooleanFilter,
  MultiSelectFilter,
  RangeFilter,
  SingleSelectFilter,
} from "./FilterControls";

const CLASSIFICATION = [
  "sector",
  "industry",
  "marketCapCategory",
  "indexMembership",
] as const;
const TECHNICAL = {
  macdSignal: ["Bullish", "Bearish", "Neutral"],
  priceVsSma50: ["Above", "Below", "Neutral"],
  priceVsSma200: ["Above", "Below", "Neutral"],
  bollingerPosition: ["Above", "Within", "Below"],
  volumeVsAvg: ["Below", "Above", "2x", "3x"],
} as const;
const LABELS = {
  sector: "Sector",
  industry: "Industry",
  marketCapCategory: "Market cap category",
  indexMembership: "Index membership",
  macdSignal: "MACD signal",
  priceVsSma50: "Price vs SMA 50",
  priceVsSma200: "Price vs SMA 200",
  bollingerPosition: "Bollinger band position",
  volumeVsAvg: "Volume vs 20D average",
  volumeRatio: "Volume / 20D average",
  watchlistOnly: "Watchlist only",
  recentlyUpdated: "Recently updated",
};
const RANGE_LABELS = new Map<string, string>(
  Object.values(RANGE_CRITERIA)
    .flat()
    .map(([field, label]) => [field, label]),
);
const groupStyle = "border-t border-slate-200 py-2";
const summaryStyle = "cursor-pointer py-1 font-semibold";

export default function FilterPanel({
  stocks,
  count,
}: {
  stocks: Stock[];
  count: number;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [query, setQuery] = useState("");
  const [cleared, setCleared] = useState(false);
  const id = useId();
  const toggleButton = useRef<HTMLButtonElement>(null);
  const filters = useStockStore((state) => state.activeFilters);
  const operator = useStockStore((state) => state.filterOperator);
  const setOperator = useStockStore((state) => state.setFilterOperator);
  const orFilterIds = useStockStore((state) => state.orFilterIds);
  const toggleOrFilter = useStockStore((state) => state.toggleOrFilter);
  const add = useStockStore((state) => state.addFilter);
  const remove = useStockStore((state) => state.removeFilter);
  const clear = useStockStore((state) => state.clearAllFilters);
  const setFilters = useStockStore((state) => state.setFilters);
  const find = (field: FilterConfig["field"]) =>
    filters.find((filter) => filter.field === field);
  const enabled = filters.filter((filter) => filter.enabled);
  const rangeBounds = useMemo(
    () =>
      new Map(
        Object.values(RANGE_CRITERIA)
          .flat()
          .map(([field, , min, max]) => {
            let lower = min;
            let upper = max;
            stocks.forEach((stock) => {
              const value = readFilterValue(stock, field, {});
              if (typeof value !== "number" || !Number.isFinite(value)) return;
              lower = Math.min(lower, Math.floor(value));
              upper = Math.max(upper, Math.ceil(value));
            });
            return [field, { lower, upper }] as const;
          }),
      ),
    [stocks],
  );
  useEffect(() => {
    const queryList = window.matchMedia?.("(max-width: 767px)");
    if (!queryList) return undefined;
    function update(event: MediaQueryList | MediaQueryListEvent) {
      setMobile(event.matches);
      setCollapsed(event.matches);
    }
    update(queryList);
    queryList.addEventListener("change", update);
    return () => queryList.removeEventListener("change", update);
  }, []);
  const matchesLabel = (label: string) =>
    label.toLowerCase().includes(query.trim().toLowerCase());
  const sector = find("sector");
  const industryStocks =
    operator === "and" && sector?.operator === "in" && sector.field === "sector"
      ? stocks.filter((stock) => sector.value.includes(stock.sector))
      : stocks;

  function renderRanges(group: keyof typeof RANGE_CRITERIA) {
    return RANGE_CRITERIA[group]
      .filter(([, label]) => matchesLabel(label))
      .map(([field, label, min, max]) => {
        const bounds = rangeBounds.get(field);
        return (
          <FilterField key={field} field={field}>
            {({ filter, commit }) => (
              <RangeFilter
                label={label}
                min={bounds?.lower ?? min}
                max={bounds?.upper ?? max}
                value={
                  filter?.operator === "between" ? filter.value : undefined
                }
                onChange={(value) => {
                  commit(
                    value
                      ? {
                          id: field,
                          field,
                          enabled: true,
                          operator: "between",
                          value,
                        }
                      : undefined,
                  );
                }}
              />
            )}
          </FilterField>
        );
      });
  }

  return (
    <FilterFieldContext.Provider value={{ id, filters, add, remove }}>
      <aside
        aria-label="Filters"
        role={mobile && !collapsed ? "dialog" : undefined}
        aria-modal={mobile && !collapsed ? true : undefined}
        className={`shrink-0 overflow-auto rounded-lg border border-slate-200 bg-white p-3 text-sm ${collapsed ? "xl:w-14" : "max-md:fixed max-md:inset-0 max-md:z-40 md:max-h-[45dvh] xl:max-h-none xl:w-80"}`}
        onKeyDown={(event) => {
          if (!mobile || collapsed) return;
          if (event.key === "Escape") {
            event.preventDefault();
            setCollapsed(true);
            toggleButton.current?.focus();
          }
          if (event.key !== "Tab") return;
          const focusable = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              "button:not(:disabled), input:not(:disabled), select:not(:disabled), summary, a[href]",
            ),
          ).filter(
            (element) =>
              element.getClientRects().length > 0 &&
              (!element.matches('input[type="radio"]') ||
                (element as HTMLInputElement).checked),
          );
          const first = focusable[0];
          const last = focusable.at(-1);
          if (event.shiftKey && event.target === first && last) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && event.target === last && first) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        <header className="flex items-center justify-between gap-2">
          {!collapsed && (
            <h2 className="font-semibold">
              Filters{" "}
              <span className="ml-1 rounded bg-slate-100 px-1.5">
                {enabled.length}
              </span>
            </h2>
          )}
          <button
            ref={toggleButton}
            type="button"
            aria-label={collapsed ? "Expand filters" : "Collapse filters"}
            aria-expanded={!collapsed}
            aria-controls={id}
            className="rounded border border-slate-300 px-2 py-1"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? "+" : "−"}
          </button>
        </header>
        <div id={id} hidden={collapsed}>
          <p role="status" className="my-2 text-slate-600">
            {cleared && enabled.length === 0 ? "All filters cleared. " : ""}
            Showing {count.toLocaleString("en-IN")} of{" "}
            {stocks.length.toLocaleString("en-IN")} stocks
          </p>
          <label className="mb-2 block font-medium">
            Match criteria
            <select
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1"
              value={operator}
              onChange={(event) =>
                setOperator(event.target.value === "or" ? "or" : "and")
              }
            >
              <option value="and">All criteria (AND)</option>
              <option value="or">Any criterion (OR)</option>
            </select>
          </label>
          <label className="mb-2 block font-medium">
            Apply preset
            <select
              className="mt-1 w-full rounded border border-slate-300 px-2 py-1"
              value=""
              onChange={(event) => {
                const preset = FILTER_PRESETS.find(
                  ({ name }) => name === event.target.value,
                );
                if (preset) setFilters(preset.filters);
              }}
            >
              <option value="">Choose a preset</option>
              {FILTER_PRESETS.map(({ name }) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="sr-only">Search filters</span>
            <input
              className="w-full rounded border border-slate-300 px-2 py-1"
              type="search"
              placeholder="Search filters"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          {enabled.length > 0 && (
            <div
              className="my-2 flex flex-wrap gap-1"
              aria-live="polite"
              aria-relevant="all"
            >
              {enabled.map(({ id: filterId, field, value }) => {
                const label =
                  RANGE_LABELS.get(field) ??
                  (field in LABELS
                    ? LABELS[field as keyof typeof LABELS]
                    : field);
                return (
                  <div
                    className="inline-flex items-center rounded bg-slate-100"
                    key={filterId}
                  >
                    <button
                      type="button"
                      aria-label={`Remove ${label}`}
                      className="rounded px-2 py-1"
                      onClick={() => remove(filterId)}
                    >
                      {label}
                      {typeof value === "boolean" ? "" : `: ${String(value)}`} ×
                    </button>
                    {operator === "and" && enabled.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Include ${label} in OR group`}
                        aria-pressed={orFilterIds.includes(filterId)}
                        className="rounded px-1 py-1 text-xs text-brand-700 aria-pressed:bg-brand-100"
                        onClick={() => toggleOrFilter(filterId)}
                      >
                        OR
                      </button>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                className="px-2 py-1 text-blue-700 underline"
                onClick={() => {
                  clear();
                  setCleared(true);
                }}
              >
                Clear All Filters
              </button>
            </div>
          )}
          <details className={groupStyle} open={Boolean(query) || undefined}>
            <summary className={summaryStyle}>Fundamentals</summary>
            <div className="space-y-3">{renderRanges("Fundamentals")}</div>
          </details>
          <details className={groupStyle} open={Boolean(query) || undefined}>
            <summary className={summaryStyle}>Market Data</summary>
            <div className="space-y-3">{renderRanges("Market Data")}</div>
          </details>
          <details className={groupStyle} open={Boolean(query) || undefined}>
            <summary className={summaryStyle}>Classification</summary>
            <div className="space-y-2">
              {CLASSIFICATION.filter((field) =>
                matchesLabel(LABELS[field]),
              ).map((field) => {
                const source = field === "industry" ? industryStocks : stocks;
                const options = Array.from(
                  new Set(source.flatMap((stock) => stock[field])),
                ).sort();
                return (
                  <FilterField key={field} field={field}>
                    {({ filter, commit }) => (
                      <MultiSelectFilter
                        label={LABELS[field]}
                        options={options}
                        selected={
                          filter?.operator === "in"
                            ? filter.value.map(String)
                            : []
                        }
                        onChange={(value) => {
                          // Options and selections are derived from the same stock field.
                          commit(
                            value.length
                              ? ({
                                  id: field,
                                  field,
                                  enabled: true,
                                  operator: "in",
                                  value,
                                } as FilterConfig)
                              : undefined,
                          );
                        }}
                      />
                    )}
                  </FilterField>
                );
              })}
            </div>
          </details>
          <details className={groupStyle} open={Boolean(query) || undefined}>
            <summary className={summaryStyle}>Technical</summary>
            <div className="space-y-3">
              {renderRanges("Technical")}
              {(Object.keys(TECHNICAL) as (keyof typeof TECHNICAL)[])
                .filter((field) => matchesLabel(LABELS[field]))
                .map((field) => (
                  <FilterField key={field} field={field}>
                    {({ filter, commit }) => (
                      <SingleSelectFilter<string>
                        name={`${id}-${field}`}
                        label={LABELS[field]}
                        options={TECHNICAL[field]}
                        value={
                          filter?.operator === "eq"
                            ? String(filter.value)
                            : undefined
                        }
                        onChange={(value) => {
                          commit(
                            value === undefined
                              ? undefined
                              : ({
                                  id: field,
                                  field,
                                  enabled: true,
                                  operator: "eq",
                                  value,
                                } as FilterConfig),
                          );
                        }}
                      />
                    )}
                  </FilterField>
                ))}
            </div>
          </details>
          <details className={groupStyle} open={Boolean(query) || undefined}>
            <summary className={summaryStyle}>Custom</summary>
            <div className="space-y-2">
              {(["watchlistOnly", "recentlyUpdated"] as const)
                .filter((field) => matchesLabel(LABELS[field]))
                .map((field) => (
                  <FilterField key={field} field={field}>
                    {({ filter, commit }) => (
                      <BooleanFilter
                        label={LABELS[field]}
                        checked={Boolean(
                          filter?.enabled && filter.value === true,
                        )}
                        onChange={(checked) => {
                          commit(
                            checked
                              ? {
                                  id: field,
                                  field,
                                  enabled: true,
                                  operator: "eq",
                                  value: true,
                                }
                              : undefined,
                          );
                        }}
                      />
                    )}
                  </FilterField>
                ))}
            </div>
          </details>
        </div>
      </aside>
    </FilterFieldContext.Provider>
  );
}
