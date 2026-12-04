import type { FilterConfig } from "../types/filters";

type FieldFor<Operator extends FilterConfig["operator"]> = Extract<
  FilterConfig,
  { operator: Operator }
>["field"];
type RangeField = FieldFor<"between">;

const RANGE_CRITERIA = {
  Fundamentals: [
    ["marketCap", "Market cap (Cr)", 0, 5000000],
    ["pe", "P/E", -100, 500],
    ["pb", "P/B", 0, 100],
    ["dividendYield", "Dividend yield (%)", 0, 25],
    ["eps", "Earnings per share", -500, 5000],
    ["roe", "ROE (%)", -100, 200],
    ["roce", "ROCE (%)", -100, 200],
    ["debtToEquity", "Debt / equity", 0, 10],
    ["currentRatio", "Current ratio", 0, 20],
    ["promoterHolding", "Promoter holding (%)", 0, 100],
    ["revenueGrowthYoY", "Revenue growth (%)", -100, 500],
    ["profitGrowthYoY", "Profit growth (%)", -100, 1000],
  ],
  "Market Data": [
    ["lastPrice", "Last price", 0, 500000],
    ["highProximity", "52-week high distance (%)", 0, 100],
    ["lowProximity", "52-week low distance (%)", 0, 100],
    ["avgVolume20D", "Average volume (20D)", 0, 100000000],
    ["beta", "Beta", -2, 5],
    ["changePercent", "Day change (%)", -20, 20],
  ],
  Technical: [
    ["rsi14", "RSI (14)", 0, 100],
    ["atr", "Average true range", 0, 500],
  ],
} satisfies Record<string, [RangeField, string, number, number][]>;

export default RANGE_CRITERIA;
