import { expect, it } from "vitest";
import isFilterExpression from "../../lib/isFilterExpression";

const leaf = { id: "test", enabled: true };
const criterion = (field: string, operator: string, value: unknown) => ({
  ...leaf,
  field,
  operator,
  value,
});

it.each([
  { input: criterion("roe", "between", [10, 20]), valid: true },
  { input: criterion("roe", "between", [20, 10]), valid: false },
  { input: criterion("roe", "between", [10, Infinity]), valid: false },
  { input: criterion("roe", "in", [10, 20]), valid: true },
  { input: criterion("roe", "in", [10, "20"]), valid: false },
  { input: criterion("sector", "in", ["Banking", "IT"]), valid: true },
  { input: criterion("sector", "in", ["Unknown"]), valid: false },
  { input: criterion("sector", "in", "IT"), valid: false },
  { input: criterion("sector", "eq", "IT"), valid: true },
  { input: criterion("sector", "eq", 42), valid: false },
  { input: criterion("industry", "contains", "Services"), valid: true },
  { input: criterion("indexMembership", "eq", "NIFTY 50"), valid: false },
  { input: criterion("indexMembership", "notIn", ["BSE Sensex"]), valid: true },
  { input: criterion("watchlistOnly", "eq", true), valid: true },
  { input: criterion("watchlistOnly", "eq", "true"), valid: false },
  { input: criterion("recentlyUpdated", "neq", false), valid: true },
  { input: criterion("unknown", "eq", "anything"), valid: false },
])(
  "checks $input.field $input.operator with $input.value",
  ({ input, valid }) => {
    expect(isFilterExpression(input)).toBe(valid);
  },
);

it("checks nested preset groups and rejects excessive nesting", () => {
  const filter = criterion("roe", "gte", 15);
  const group = {
    operator: "and",
    children: [{ operator: "or", children: [filter] }],
  };
  expect(isFilterExpression(group)).toBe(true);
  const nested = Array.from({ length: 13 }).reduce<unknown>(
    (child) => ({ operator: "or", children: [child] }),
    filter,
  );
  expect(isFilterExpression(nested)).toBe(false);
});
