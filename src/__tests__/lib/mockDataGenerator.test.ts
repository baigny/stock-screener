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
