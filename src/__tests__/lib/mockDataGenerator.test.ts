import { describe, expect, test } from "vitest";
import {
  findMockStock,
  generateMockStocks,
  getMockHistory,
} from "../../lib/mockDataGenerator";

describe("mock stock universe", () => {
  test("generates 5,000 unique symbols with the specified cap counts", () => {
    const stocks = generateMockStocks();
    expect(stocks).toHaveLength(5000);
    expect(new Set(stocks.map(({ symbol }) => symbol)).size).toBe(5000);
    expect(
      stocks.filter(
        ({ marketCapCategory }) => marketCapCategory === "Large Cap",
      ),
    ).toHaveLength(100);
    expect(
      stocks.filter(({ marketCapCategory }) => marketCapCategory === "Mid Cap"),
    ).toHaveLength(400);
    expect(
      stocks.filter(
        ({ marketCapCategory }) => marketCapCategory === "Small Cap",
      ),
    ).toHaveLength(1500);
    expect(
      stocks.filter(
        ({ marketCapCategory }) => marketCapCategory === "Micro Cap",
      ),
    ).toHaveLength(3000);
  });

  test("returns coherent OHLCV and quotes for the same symbol", () => {
    const history = getMockHistory("SIM0001");
    const stock = findMockStock("SIM0001")?.stock;
    expect(history).toHaveLength(1260);
    expect(history?.at(-1)?.close).toBe(stock?.lastPrice);
    expect(history?.at(-2)?.close).toBe(stock?.previousClose);
    expect(
      history?.every(
        ({ open, close, low, high, volume }) =>
          low > 0 &&
          low <= Math.min(open, close) &&
          high >= Math.max(open, close) &&
          volume > 0,
      ),
    ).toBe(true);
    expect(findMockStock("SIM9999")).toBeUndefined();
  });
});

function mean(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function correlation(xs: number[], ys: number[]) {
  const xMean = mean(xs);
  const yMean = mean(ys);
  const xVariance = mean(xs.map((x) => (x - xMean) ** 2));
  const yVariance = mean(ys.map((y) => (y - yMean) ** 2));
  const covariance = mean(
    xs.map((x, index) => (x - xMean) * (ys[index] - yMean)),
  );
  return covariance / Math.sqrt(xVariance * yVariance);
}

describe("PDF B5 simulation targets", () => {
  test("matches all 12 sector counts and calibrates their three averages", () => {
    const stocks = generateMockStocks();
    const targets = [
      ["Banking", 750, 18.5, 1.1, 1.2],
      ["IT", 600, 25, 0.85, 1.5],
      ["Pharma", 500, 30, 0.7, 0.8],
      ["FMCG", 400, 35, 0.6, 1.8],
      ["Auto", 350, 22, 1.05, 1],
      ["Metal", 300, 12, 1.4, 2.5],
      ["Energy", 300, 14, 0.95, 3],
      ["Realty", 350, 20, 1.3, 0.5],
      ["Telecom & Media", 200, 28, 0.9, 0.3],
      ["Infrastructure", 400, 18, 1.15, 1],
      ["Chemicals & Fertilisers", 350, 22, 0.8, 1.2],
      ["Others", 500, 16, 1, 1.5],
    ] as const;
    const group = (stock: (typeof stocks)[number]) => {
      if (stock.industry === "Chemicals & Fertilisers") return stock.industry;
      if (stock.sector === "Telecom" || stock.sector === "Media")
        return "Telecom & Media";
      return stock.sector;
    };
    targets.forEach(([name, count, pe, beta, yieldTarget]) => {
      const matches = stocks.filter((stock) => group(stock) === name);
      expect(matches).toHaveLength(count);
      expect(mean(matches.flatMap((stock) => stock.pe ?? []))).toBeCloseTo(
        pe,
        2,
      );
      expect(mean(matches.map((stock) => stock.beta))).toBeCloseTo(beta, 2);
      expect(mean(matches.map((stock) => stock.dividendYield))).toBeCloseTo(
        yieldTarget,
        2,
      );
    });
  });

  test("honors cap bands and the beta, promoter holding, P/E and debt rules", () => {
    const stocks = generateMockStocks();
    const capBands = {
      "Large Cap": [50000, 2000000],
      "Mid Cap": [10000, 49999],
      "Small Cap": [1000, 9999],
      "Micro Cap": [50, 999],
    } as const;
    const debtBands: Partial<
      Record<(typeof stocks)[number]["sector"], [number, number]>
    > = {
      Banking: [5, 15],
      IT: [0, 0.5],
      FMCG: [0, 0.5],
      Infrastructure: [0.5, 2],
    };
    const inRange = (value: number, min: number, max: number) =>
      value >= min && value <= max;
    const invalid = stocks.filter((stock) => {
      const {
        marketCap,
        marketCapCategory,
        promoterHolding,
        beta,
        pe,
        revenueGrowthYoY,
        sector,
        debtToEquity,
      } = stock;
      const [minCap, maxCap] = capBands[marketCapCategory];
      if (!inRange(marketCap, minCap, maxCap)) return true;
      if (
        marketCapCategory === "Large Cap" &&
        (!inRange(beta, 0.5, 1.2) || !inRange(promoterHolding, 40, 75))
      )
        return true;
      if (
        marketCapCategory === "Micro Cap" &&
        (!inRange(beta, 0.3, 2.5) || !inRange(promoterHolding, 20, 90))
      )
        return true;
      if (revenueGrowthYoY > 25 && (pe === null || !inRange(pe, 20, 80)))
        return true;
      if (
        revenueGrowthYoY <= 5 &&
        (pe === null || (pe >= 0 && !inRange(pe, 5, 15)))
      )
        return true;
      const debtBand = debtBands[sector];
      return Boolean(debtBand && !inRange(debtToEquity, ...debtBand));
    });
    expect(invalid).toHaveLength(0);
    const capBeta = correlation(
      stocks.map((stock) => stock.marketCap),
      stocks.map((stock) => stock.beta),
    );
    expect(Math.abs(capBeta + 0.3)).toBeLessThan(0.035);
  });

  test("ties RSI to recent returns and volume to absolute price movement", () => {
    const stocks = generateMockStocks();
    const sample = stocks
      .filter((_, index) => index % 20 === 0)
      .map((stock) => {
        const candles = getMockHistory(stock.symbol);
        const latest = candles?.at(-1)?.close;
        const previous = candles?.at(-6)?.close;
        if (latest === undefined || previous === undefined)
          throw new Error("Missing generated stock history");
        return { gain: latest / previous - 1, rsi: stock.rsi14 };
      });
    expect(
      mean(sample.filter(({ gain }) => gain > 0).map(({ rsi }) => rsi)),
    ).toBeGreaterThan(50);
    expect(
      mean(sample.filter(({ gain }) => gain < 0).map(({ rsi }) => rsi)),
    ).toBeLessThan(50);
    const volumeCorrelation = correlation(
      stocks.map((stock) => Math.abs(stock.changePercent)),
      stocks.map((stock) => stock.volume / stock.avgVolume20D),
    );
    expect(volumeCorrelation).toBeGreaterThan(0);
  });
});
