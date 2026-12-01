import type { ColumnDef } from "@tanstack/react-table";
import type { Stock } from "../../types/stock";

const labels: Record<keyof Stock, string> = {
  symbol: "Symbol",
  companyName: "Company",
  sector: "Sector",
  industry: "Industry",
  marketCapCategory: "Cap category",
  indexMembership: "Indices",
  lastPrice: "Last price",
  previousClose: "Previous close",
  dayOpen: "Open",
  dayHigh: "High",
  dayLow: "Low",
  changePercent: "Change %",
  changeAbsolute: "Change",
  volume: "Volume",
  avgVolume20D: "Avg volume (20D)",
  week52High: "52W high",
  week52Low: "52W low",
  marketCap: "Market cap",
  pe: "P/E",
  pb: "P/B",
  dividendYield: "Dividend yield %",
  eps: "EPS",
  roe: "ROE %",
  roce: "ROCE %",
  debtToEquity: "Debt/equity",
  currentRatio: "Current ratio",
  promoterHolding: "Promoter holding %",
  revenueGrowthYoY: "Revenue growth %",
  profitGrowthYoY: "Profit growth %",
  rsi14: "RSI (14)",
  sma50: "SMA 50",
  sma200: "SMA 200",
  beta: "Beta",
  atr: "ATR",
  macdSignal: "MACD signal",
  bollingerPosition: "Bollinger position",
  volumeVsAvg: "Volume vs average",
  volatility: "Volatility",
};

const priceFields = new Set<keyof Stock>([
  "lastPrice",
  "previousClose",
  "dayOpen",
  "dayHigh",
  "dayLow",
  "changeAbsolute",
  "week52High",
  "week52Low",
  "eps",
  "sma50",
  "sma200",
  "atr",
]);
const categories = new Set<keyof Stock>([
  "symbol",
  "companyName",
  "sector",
  "industry",
  "marketCapCategory",
  "indexMembership",
  "macdSignal",
  "bollingerPosition",
  "volumeVsAvg",
]);
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
});
const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

function formatValue(field: keyof Stock, value: Stock[keyof Stock]) {
  if (Array.isArray(value)) return value.join(", ") || "—";
  if (value === null) return "—";
  if (typeof value !== "number") return value;
  if (priceFields.has(field)) return inr.format(value);
  if (field === "marketCap") return `${number.format(value)} Cr`;
  return number.format(value);
}

export default function stockColumns(): ColumnDef<Stock>[] {
  return (Object.keys(labels) as (keyof Stock)[]).map((field) => ({
    id: field,
    header: labels[field],
    accessorFn: (stock) => stock[field] ?? undefined,
    size: field === "companyName" ? 230 : 148,
    minSize: 75,
    sortUndefined: "last",
    sortingFn: categories.has(field) ? "alphanumeric" : "basic",
    meta: { filterType: categories.has(field) ? "selection" : "range" },
    cell: ({ row }) => (
      <span className={categories.has(field) ? "" : "font-mono tabular-nums"}>
        {formatValue(field, row.original[field])}
      </span>
    ),
  }));
}
