import RECENT_QUOTE_WINDOW_MS from "../constants/FILTER_TIMING";
import type { FilterConfig } from "../types/filters";
import type { PriceUpdate, Stock } from "../types/stock";

export interface FilterContext {
  watchlist?: ReadonlySet<string>;
  livePrices?: ReadonlyMap<string, PriceUpdate>;
  now?: number;
}

export type StockValue = Stock[keyof Stock] | boolean | undefined;

function comparePrice(price: number, average: number) {
  if (price === average) return "Neutral";
  return price > average ? "Above" : "Below";
}

export default function readFilterValue(
  stock: Stock,
  field: FilterConfig["field"],
  context: FilterContext,
): StockValue {
  switch (field) {
    case "highProximity":
      return ((stock.week52High - stock.lastPrice) / stock.week52High) * 100;
    case "lowProximity":
      return ((stock.lastPrice - stock.week52Low) / stock.week52Low) * 100;
    case "priceVsSma50":
      return comparePrice(stock.lastPrice, stock.sma50);
    case "priceVsSma200":
      return comparePrice(stock.lastPrice, stock.sma200);
    case "volumeRatio":
      return stock.volume / stock.avgVolume20D;
    case "watchlistOnly":
      return context.watchlist?.has(stock.symbol) ?? false;
    case "recentlyUpdated": {
      const update = context.livePrices?.get(stock.symbol);
      if (!update || context.now === undefined) return false;
      const age = context.now - update.timestamp;
      return age >= 0 && age < RECENT_QUOTE_WINDOW_MS;
    }
    default:
      return stock[field];
  }
}
