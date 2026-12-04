import type { FilterExpression } from "../types/filters";
import type { Stock } from "../types/stock";
import compileStockFilter from "./compileStockFilter";
import type { FilterContext } from "./readFilterValue";

export default function runStockFilters(
  stocks: Stock[],
  expression: FilterExpression,
  context: FilterContext = {},
) {
  const start = performance.now();
  const stride = Math.max(1, Math.ceil(stocks.length / 32));
  const sample = Array.from(
    { length: Math.ceil(stocks.length / stride) },
    (_, index) => stocks[index * stride],
  );
  const compiled = compileStockFilter(
    expression,
    { now: Date.now(), ...context },
    (predicates, operator) => {
      const direction = operator === "and" ? 1 : -1;
      return predicates
        .map((predicate) => ({
          predicate,
          matches: sample.filter(predicate).length,
        }))
        .sort((left, right) => direction * (left.matches - right.matches))
        .map(({ predicate }) => predicate);
    },
  );
  const matches = compiled ? stocks.filter(compiled) : stocks;
  const end = performance.now();
  if (process.env.NODE_ENV === "development") {
    performance.clearMeasures("stock-screener:filter");
    performance.measure("stock-screener:filter", { start, end });
  }
  return { matches, durationMs: end - start };
}
