"use client";

import { useId, useState } from "react";
import RANGE_CRITERIA from "../../constants/FILTER_CRITERIA";
import FILTER_PRESETS from "../../constants/FILTER_PRESETS";
import { useStockStore } from "../../stores/stockStore";
import type { FilterConfig } from "../../types/filters";
import type { Stock } from "../../types/stock";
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
  const [query, setQuery] = useState("");
  const id = useId();
  const filters = useStockStore((state) => state.activeFilters);
  const add = useStockStore((state) => state.addFilter);
  const remove = useStockStore((state) => state.removeFilter);
  const clear = useStockStore((state) => state.clearAllFilters);
  const setFilters = useStockStore((state) => state.setFilters);
  const find = (field: FilterConfig["field"]) =>
    filters.find((filter) => filter.field === field);
  const enabled = filters.filter((filter) => filter.enabled);
  const matchesLabel = (label: string) =>
    label.toLowerCase().includes(query.trim().toLowerCase());
  const sector = find("sector");
  const industryStocks =
    sector?.operator === "in" && sector.field === "sector"
      ? stocks.filter((stock) => sector.value.includes(stock.sector))
      : stocks;

  function renderRanges(group: keyof typeof RANGE_CRITERIA) {
    return RANGE_CRITERIA[group]
      .filter(([, label]) => matchesLabel(label))
      .map(([field, label, min, max]) => {
        const filter = find(field);
        return (
          <RangeFilter
            key={field}
            label={label}
            min={min}
            max={max}
            value={filter?.operator === "between" ? filter.value : undefined}
            onChange={(value) => {
              if (value)
                add({
                  id: field,
                  field,
                  enabled: true,
                  operator: "between",
                  value,
                });
              else remove(field);
            }}
          />
        );
      });
  }

  return (
    <aside
      aria-label="Filters"
      className={`shrink-0 overflow-auto rounded-lg border border-slate-200 bg-white p-3 text-sm ${collapsed ? "md:w-12" : "max-h-[45dvh] md:max-h-none md:w-80"}`}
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
          Showing {count.toLocaleString("en-IN")} of{" "}
          {stocks.length.toLocaleString("en-IN")} stocks
        </p>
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
          <div className="my-2 flex flex-wrap gap-1">
            {enabled.map(({ id: filterId, field, value }) => {
              const label =
                RANGE_LABELS.get(field) ??
                (field in LABELS
                  ? LABELS[field as keyof typeof LABELS]
                  : field);
              return (
                <button
                  type="button"
                  key={filterId}
                  aria-label={`Remove ${label}`}
                  className="rounded bg-slate-100 px-2 py-1"
                  onClick={() => remove(filterId)}
                >
                  {label}
                  {typeof value === "boolean" ? "" : `: ${String(value)}`} ×
                </button>
              );
            })}
            <button
              type="button"
              className="px-2 py-1 text-blue-700 underline"
              onClick={clear}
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
            {CLASSIFICATION.filter((field) => matchesLabel(LABELS[field])).map(
              (field) => {
                const filter = find(field);
                const source = field === "industry" ? industryStocks : stocks;
                const options = Array.from(
                  new Set(source.flatMap((stock) => stock[field])),
                ).sort();
                const selected =
                  filter?.operator === "in" ? filter.value.map(String) : [];
                return (
                  <MultiSelectFilter
                    key={field}
                    label={LABELS[field]}
                    options={options}
                    selected={selected}
                    onChange={(value) => {
                      if (!value.length) remove(field);
                      else {
                        // Options and selections are derived from the same stock field.
                        add({
                          id: field,
                          field,
                          enabled: true,
                          operator: "in",
                          value,
                        } as FilterConfig);
                      }
                    }}
                  />
                );
              },
            )}
          </div>
        </details>
        <details className={groupStyle} open={Boolean(query) || undefined}>
          <summary className={summaryStyle}>Technical</summary>
          <div className="space-y-3">
            {renderRanges("Technical")}
            {(Object.keys(TECHNICAL) as (keyof typeof TECHNICAL)[])
              .filter((field) => matchesLabel(LABELS[field]))
              .map((field) => {
                const filter = find(field);
                return (
                  <SingleSelectFilter<string>
                    key={field}
                    name={`${id}-${field}`}
                    label={LABELS[field]}
                    options={TECHNICAL[field]}
                    value={
                      filter?.operator === "eq"
                        ? String(filter.value)
                        : undefined
                    }
                    onChange={(value) => {
                      if (value === undefined) remove(field);
                      else
                        add({
                          id: field,
                          field,
                          enabled: true,
                          operator: "eq",
                          value,
                        } as FilterConfig);
                    }}
                  />
                );
              })}
          </div>
        </details>
        <details className={groupStyle} open={Boolean(query) || undefined}>
          <summary className={summaryStyle}>Custom</summary>
          <div className="space-y-2">
            {(["watchlistOnly", "recentlyUpdated"] as const)
              .filter((field) => matchesLabel(LABELS[field]))
              .map((field) => (
                <BooleanFilter
                  key={field}
                  label={LABELS[field]}
                  checked={Boolean(find(field))}
                  onChange={(checked) => {
                    if (checked)
                      add({
                        id: field,
                        field,
                        enabled: true,
                        operator: "eq",
                        value: true,
                      });
                    else remove(field);
                  }}
                />
              ))}
          </div>
        </details>
      </div>
    </aside>
  );
}
