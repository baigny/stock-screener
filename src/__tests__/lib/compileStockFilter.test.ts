import { expect, it } from "vitest";
import compileStockFilter from "../../lib/compileStockFilter";
import { generateMockStocks } from "../../lib/mockDataGenerator";
import type { FilterConfig } from "../../types/filters";

it("matches an index inside a stock's membership list using the default predicate order", () => {
  const [seed] = generateMockStocks(1);
  const membership: FilterConfig = {
    id: "index",
    field: "indexMembership",
    enabled: true,
    operator: "in",
    value: ["NIFTY 50"],
  };
  const predicate = compileStockFilter(
    { operator: "and", children: [membership] },
    {},
  );
  expect(
    predicate?.({ ...seed, indexMembership: ["BSE Sensex", "NIFTY 50"] }),
  ).toBe(true);
  expect(predicate?.({ ...seed, indexMembership: ["BSE Sensex"] })).toBe(false);
  expect(predicate?.({ ...seed, indexMembership: [] })).toBe(false);
});
