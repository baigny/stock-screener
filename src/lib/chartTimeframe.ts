import type { OHLCV } from "../types/chart";

export const CHART_TIMEFRAMES = ["1D", "1W", "1M", "3M", "1Y", "5Y"] as const;
export type ChartTimeframe = (typeof CHART_TIMEFRAMES)[number];
const SESSIONS: Record<ChartTimeframe, number> = {
  "1D": 1,
  "1W": 5,
  "1M": 21,
  "3M": 63,
  "1Y": 252,
  "5Y": 1260,
};

export function visibleCandleWindow(
  length: number,
  range: { from: number; to: number },
) {
  const start = Math.min(length, Math.max(0, Math.ceil(range.from)));
  const end = Math.min(length, Math.max(start, Math.floor(range.to) + 1));
  return { start, end };
}

export function selectChartTimeframe(
  candles: readonly OHLCV[],
  timeframe: ChartTimeframe,
) {
  const sessions = SESSIONS[timeframe];
  // Keep the latest session exact. Aggregate the five-year view in calendar weeks.
  if (timeframe !== "5Y") return { candles, sessions };
  const weeks: OHLCV[] = [];
  let currentWeek: number | undefined;
  candles.forEach((candle) => {
    const week = Math.floor((candle.time + 3 * 86400) / (7 * 86400));
    const last = weeks.at(-1);
    if (last && week === currentWeek) {
      last.high = Math.max(last.high, candle.high);
      last.low = Math.min(last.low, candle.low);
      last.close = candle.close;
      last.volume += candle.volume;
    } else {
      weeks.push({ ...candle });
      currentWeek = week;
    }
  });
  return { candles: weeks, sessions: weeks.length };
}
