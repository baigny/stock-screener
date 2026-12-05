import type { FilterConfig, FilterExpression } from "../types/filters";
import type { Stock } from "../types/stock";
import readFilterValue, {
  type FilterContext,
  type StockValue,
} from "./readFilterValue";

export type Predicate = (stock: Stock) => boolean;
function createPredicate(
  filter: FilterConfig,
  context: FilterContext,
): Predicate {
  if (
    filter.field === "volumeVsAvg" &&
    filter.operator === "eq" &&
    filter.value === "Above"
  ) {
    return ({ volume, avgVolume20D }) =>
      avgVolume20D > 0 && volume > avgVolume20D;
  }

  const matches = (value: StockValue): boolean => {
    if (value == null || (typeof value === "number" && !Number.isFinite(value)))
      return false;
    switch (filter.operator) {
      case "eq":
        return value === filter.value;
      case "neq":
        return value !== filter.value;
      case "gt":
        return typeof value === "number" && value > filter.value;
      case "gte":
        return typeof value === "number" && value >= filter.value;
      case "lt":
        return typeof value === "number" && value < filter.value;
      case "lte":
        return typeof value === "number" && value <= filter.value;
      case "between":
        return (
          typeof value === "number" &&
          value >= filter.value[0] &&
          value <= filter.value[1]
        );
      case "in":
      case "notIn": {
        const found = filter.value.some((option) =>
          Array.isArray(value)
            ? value.some((item) => item === option)
            : value === option,
        );
        return filter.operator === "in" ? found : !found;
      }
      case "contains":
        return (
          typeof value === "string" &&
          value.toLowerCase().includes(filter.value.toLowerCase())
        );
      case "startsWith":
        return (
          typeof value === "string" &&
          value.toLowerCase().startsWith(filter.value.toLowerCase())
        );
      default:
        return false;
    }
  };
  return (stock) => matches(readFilterValue(stock, filter.field, context));
}

export default function compileStockFilter(
  expression: FilterExpression,
  context: FilterContext,
  order: (predicates: Predicate[], operator: "and" | "or") => Predicate[] = (
    predicates,
  ) => predicates,
): Predicate | undefined {
  if ("field" in expression)
    return expression.enabled
      ? createPredicate(expression, context)
      : undefined;

  const predicates = expression.children.flatMap((child) => {
    const predicate = compileStockFilter(child, context, order);
    return predicate ? [predicate] : [];
  });
  if (!predicates.length) return undefined;
  const ordered = order(predicates, expression.operator);
  return expression.operator === "and"
    ? (stock) => ordered.every((predicate) => predicate(stock))
    : (stock) => ordered.some((predicate) => predicate(stock));
}
