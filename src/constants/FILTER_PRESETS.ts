import type { FilterConfig } from "../types/filters";

type PresetCriteria = FilterConfig extends infer Filter
  ? Filter extends FilterConfig
    ? Omit<Filter, "id" | "enabled">
    : never
  : never;

function preset(name: string, criteria: PresetCriteria[]) {
  return {
    name,
    filters: criteria.map((filter) => ({
      ...filter,
      id: filter.field,
      enabled: true,
    })),
  };
}

const FILTER_PRESETS = [
  preset("Value Stocks", [
    { field: "pe", operator: "lt", value: 15 },
    { field: "roe", operator: "gt", value: 15 },
    { field: "debtToEquity", operator: "lt", value: 0.5 },
    { field: "dividendYield", operator: "gt", value: 2 },
  ]),
  preset("Growth Momentum", [
    { field: "revenueGrowthYoY", operator: "gt", value: 20 },
    { field: "profitGrowthYoY", operator: "gt", value: 20 },
    { field: "rsi14", operator: "between", value: [40, 70] },
    { field: "priceVsSma50", operator: "eq", value: "Above" },
  ]),
  preset("Large Cap Quality", [
    { field: "marketCap", operator: "gt", value: 20000 },
    { field: "roce", operator: "gt", value: 15 },
    { field: "promoterHolding", operator: "gt", value: 50 },
  ]),
  preset("Technical Breakout", [
    { field: "priceVsSma200", operator: "eq", value: "Above" },
    { field: "rsi14", operator: "between", value: [50, 70] },
    { field: "volumeRatio", operator: "gt", value: 2 },
    { field: "bollingerPosition", operator: "eq", value: "Within" },
  ]),
];

export default FILTER_PRESETS;
