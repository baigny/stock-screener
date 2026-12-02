export type Sector =
  | "IT"
  | "Banking"
  | "Pharma"
  | "Auto"
  | "FMCG"
  | "Metal"
  | "Energy"
  | "Realty"
  | "Telecom"
  | "Infrastructure"
  | "Media"
  | "Others";

export type MarketCapCategory =
  "Large Cap" | "Mid Cap" | "Small Cap" | "Micro Cap";
export type IndexName =
  | "NIFTY 50"
  | "NIFTY Next 50"
  | "NIFTY Midcap 100"
  | "NIFTY Smallcap 250"
  | "BSE Sensex";

export interface Stock {
  symbol: string;
  companyName: string;
  sector: Sector;
  industry: string;
  marketCapCategory: MarketCapCategory;
  indexMembership: IndexName[];
  lastPrice: number;
  previousClose: number;
  dayOpen: number;
  dayHigh: number;
  dayLow: number;
  changePercent: number;
  changeAbsolute: number;
  volume: number;
  avgVolume20D: number;
  week52High: number;
  week52Low: number;
  marketCap: number;
  pe: number | null;
  pb: number;
  dividendYield: number;
  eps: number;
  roe: number;
  roce: number;
  debtToEquity: number;
  currentRatio: number;
  promoterHolding: number;
  revenueGrowthYoY: number;
  profitGrowthYoY: number;
  rsi14: number;
  sma50: number;
  sma200: number;
  beta: number;
  atr: number;
  macdSignal: "Bullish" | "Bearish" | "Neutral";
  bollingerPosition: "Above" | "Within" | "Below";
  volumeVsAvg: "Below" | "Above" | "2x" | "3x";
  volatility: number;
}

export type SortConfig = { column: keyof Stock; direction: "asc" | "desc" };
export type PriceUpdate = Pick<
  Stock,
  | "symbol"
  | "lastPrice"
  | "changeAbsolute"
  | "changePercent"
  | "volume"
  | "dayHigh"
  | "dayLow"
> & {
  timestamp: number;
};

export interface Fundamentals {
  balanceSheet: { assets: number; liabilities: number; equity: number };
  profitAndLoss: {
    revenue: number;
    operatingProfit: number;
    netProfit: number;
  };
  ratios: Pick<
    Stock,
    "pe" | "pb" | "roe" | "roce" | "debtToEquity" | "currentRatio"
  >;
}
