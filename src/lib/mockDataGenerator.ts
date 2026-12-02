import SECTORS from "../constants/SECTORS";
import type { IndexName, MarketCapCategory, Stock } from "../types/stock";
import { generateOHLCV, round2, seededRandom } from "./ohlcvGenerator";

const UNIVERSE_SIZE = 5000;
const SEED = 271126;
const LARGE_CAP_FLOOR = 50000;
const CAPS: readonly [MarketCapCategory, number, number, number][] = [
  ["Large Cap", 100, LARGE_CAP_FLOOR, 2000000],
  ["Mid Cap", 400, 10000, 49999],
  ["Small Cap", 1500, 1000, 9999],
  ["Micro Cap", 3000, 50, 999],
];

type MetricSample = { value: number; min: number; max: number };

// Uniformly shift samples to meet a sector mean while honoring each stock?s range.
function fitSectorAverage(samples: MetricSample[], target: number): number[] {
  const bounded = ({ value, min, max }: MetricSample, shift: number) =>
    Math.min(max, Math.max(min, value + shift));
  let lower = Math.min(...samples.map(({ min, value }) => min - value));
  let upper = Math.max(...samples.map(({ max, value }) => max - value));
  for (let i = 0; i < 24; i += 1) {
    const shift = (lower + upper) / 2;
    const mean =
      samples.reduce((sum, sample) => sum + bounded(sample, shift), 0) /
      samples.length;
    if (mean < target) lower = shift;
    else upper = shift;
  }
  return samples.map((sample) => round2(bounded(sample, (lower + upper) / 2)));
}

function peBounds(growth: number, preliminaryPE: number): [number, number] {
  if (growth > 25) return [20, 80];
  if (growth <= 5) return preliminaryPE < 0 ? [-20, -0.01] : [5, 15];
  return [5, 80];
}

function makeUniverse() {
  const random = seededRandom(SEED);
  const sectors = SECTORS.flatMap((sector) =>
    Array.from({ length: sector.count }, () => sector),
  );
  for (let i = sectors.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [sectors[i], sectors[j]] = [sectors[j], sectors[i]];
  }
  const inputs = CAPS.flatMap(([category, count, min, max]) =>
    Array.from({ length: count }, () => ({
      category,
      marketCap: round2(
        category === "Large Cap"
          ? min + (max - min) * random() ** 0.45
          : min * (max / min) ** random(),
      ),
    })),
  ).sort((a, b) => b.marketCap - a.marketCap);
  const entries = inputs.map(({ category, marketCap }, index) => {
    const sector = sectors[index];
    const seed = SEED + index + 1;
    const between = (min: number, max: number) =>
      round2(min + (max - min) * random());
    const volatility = between(0.02, category === "Micro Cap" ? 0.09 : 0.045);
    const averageVolume = Math.round(
      marketCap ** 0.65 * between(70, 150) + 1000,
    );
    const startPrice = between(35, 8000);
    const history = generateOHLCV(seed, startPrice, volatility, averageVolume);
    const latest = history[251];
    const previousClose = history[250].close;
    const changeAbsolute = round2(latest.close - previousClose);
    const trailing = history.slice(-20);
    const avgVolume20D = Math.round(
      trailing.reduce((sum, candle) => sum + candle.volume, 0) / 20,
    );
    const avgClose = (period: number) =>
      history.slice(-period).reduce((sum, candle) => sum + candle.close, 0) /
      period;
    const last14 = history.slice(-15);
    const moves = last14
      .slice(1)
      .map((candle, i) => candle.close - last14[i].close);
    const gain = moves.reduce((sum, move) => sum + Math.max(0, move), 0);
    const loss = moves.reduce((sum, move) => sum + Math.max(0, -move), 0);
    const rsi14 = gain + loss === 0 ? 50 : round2((100 * gain) / (gain + loss));
    const middle = avgClose(20);
    const standardDeviation = Math.sqrt(
      trailing.reduce((sum, candle) => sum + (candle.close - middle) ** 2, 0) /
        20,
    );
    const ratio = latest.volume / avgVolume20D;
    const growth = between(-25, 45);
    let pe = between(5, Math.max(15, sector.pe * 1.5));
    if (growth > 25) pe = between(20, 80);
    if (growth < 0) pe = between(-20, 15);
    const indexMembership: IndexName[] = [];
    if (index < 50) indexMembership.push("NIFTY 50");
    if (index >= 50 && index < 100) indexMembership.push("NIFTY Next 50");
    if (index >= 100 && index < 200) indexMembership.push("NIFTY Midcap 100");
    if (index >= 500 && index < 750) indexMembership.push("NIFTY Smallcap 250");
    if (index < 30) indexMembership.push("BSE Sensex");
    const sectorDebt: Partial<Record<Stock["sector"], [number, number]>> = {
      Banking: [5, 15],
      IT: [0, 0.5],
      FMCG: [0, 0.5],
      Infrastructure: [0.5, 2],
    };
    let bollingerPosition: Stock["bollingerPosition"] = "Within";
    if (latest.close > middle + 2 * standardDeviation)
      bollingerPosition = "Above";
    if (latest.close < middle - 2 * standardDeviation)
      bollingerPosition = "Below";
    let volumeVsAvg: Stock["volumeVsAvg"] = "Below";
    if (ratio >= 1) volumeVsAvg = "Above";
    if (ratio >= 2) volumeVsAvg = "2x";
    if (ratio >= 3) volumeVsAvg = "3x";
    let fast = history[0].close;
    let slow = fast;
    let signal = 0;
    let previousHistogram = 0;
    let histogram = 0;
    history.slice(1).forEach(({ close }) => {
      fast += (close - fast) * (2 / 13);
      slow += (close - slow) * (2 / 27);
      signal += (fast - slow - signal) * (2 / 10);
      previousHistogram = histogram;
      histogram = fast - slow - signal;
    });
    let macdSignal: Stock["macdSignal"] = "Neutral";
    if (histogram > 0 && previousHistogram <= 0) macdSignal = "Bullish";
    if (histogram < 0 && previousHistogram >= 0) macdSignal = "Bearish";
    const stock: Stock = {
      symbol: `SIM${(index + 1).toString().padStart(4, "0")}`,
      companyName: `Simulated ${sector.name} ${index + 1} Ltd`,
      sector: sector.name,
      industry: sector.industries[index % sector.industries.length],
      marketCapCategory: category,
      indexMembership,
      lastPrice: latest.close,
      previousClose,
      dayOpen: latest.open,
      dayHigh: latest.high,
      dayLow: latest.low,
      changeAbsolute,
      changePercent: round2((changeAbsolute / previousClose) * 100),
      volume: latest.volume,
      avgVolume20D,
      week52High: Math.max(...history.map((candle) => candle.high)),
      week52Low: Math.min(...history.map((candle) => candle.low)),
      marketCap,
      pe: pe === 0 ? null : pe,
      pb: between(0.4, 9),
      dividendYield: between(0, sector.yield * 2),
      eps: pe === 0 ? 0 : round2(latest.close / pe),
      roe: between(-8, 34),
      roce: between(-4, 39),
      debtToEquity: between(...(sectorDebt[sector.name] ?? [0.15, 3])),
      currentRatio: between(0.5, 4),
      promoterHolding:
        category === "Large Cap" ? between(40, 75) : between(20, 90),
      revenueGrowthYoY: growth,
      profitGrowthYoY: round2(growth + between(-25, 30)),
      rsi14,
      sma50: round2(avgClose(50)),
      sma200: round2(avgClose(200)),
      beta: between(-0.06, 0.06),
      atr: round2(
        last14
          .slice(1)
          .reduce(
            (sum, candle, i) =>
              sum +
              Math.max(
                candle.high - candle.low,
                Math.abs(candle.high - last14[i].close),
                Math.abs(candle.low - last14[i].close),
              ),
            0,
          ) / 14,
      ),
      macdSignal,
      bollingerPosition,
      volumeVsAvg,
      volatility,
    };
    return { stock, seed, startPrice, averageVolume, sector };
  });
  SECTORS.forEach((sector) => {
    const stocks = entries
      .filter((entry) => entry.sector === sector)
      .map((entry) => entry.stock);
    const betas = fitSectorAverage(
      stocks.map((stock) => {
        const large = stock.marketCapCategory === "Large Cap";
        return {
          value: stock.beta - (0.6 * stock.marketCap) / LARGE_CAP_FLOOR,
          min: large ? 0.5 : 0.3,
          max: large ? 1.2 : 2.5,
        };
      }),
      sector.beta,
    );
    const priceEarnings = fitSectorAverage(
      stocks.map((stock) => {
        const value = stock.pe ?? 5;
        const [min, max] = peBounds(stock.revenueGrowthYoY, value);
        return { value, min, max };
      }),
      sector.pe,
    );
    const yields = fitSectorAverage(
      stocks.map((stock) => ({
        value: stock.dividendYield,
        min: 0,
        max: sector.yield * 3,
      })),
      sector.yield,
    );
    stocks.forEach((stock, index) => {
      const pe = priceEarnings[index];
      Object.assign(stock, {
        beta: betas[index],
        pe,
        eps: round2(stock.lastPrice / pe),
        dividendYield: yields[index],
      });
    });
  });
  return entries;
}

let universe: ReturnType<typeof makeUniverse> | undefined;

function getUniverse() {
  universe ??= makeUniverse();
  return universe;
}

export function generateMockStocks(count = UNIVERSE_SIZE): Stock[] {
  return getUniverse()
    .slice(0, count)
    .map(({ stock }) => stock);
}

export function findMockStock(symbol: string) {
  const match = /^SIM(\d{4})$/.exec(symbol.toUpperCase());
  if (!match) return undefined;
  return getUniverse()[Number(match[1]) - 1];
}

export function getMockHistory(symbol: string) {
  const input = findMockStock(symbol);
  return (
    input &&
    generateOHLCV(
      input.seed,
      input.startPrice,
      input.stock.volatility,
      input.averageVolume,
      1260,
    )
  );
}
