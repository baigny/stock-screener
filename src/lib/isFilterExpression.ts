import RANGE_CRITERIA from "../constants/FILTER_CRITERIA";
import SECTORS from "../constants/SECTORS";
import type { FilterExpression } from "../types/filters";

const NUMERIC_FIELDS = new Set<string>([
  ...Object.values(RANGE_CRITERIA)
    .flat()
    .map(([field]) => field),
  "previousClose",
  "dayOpen",
  "dayHigh",
  "dayLow",
  "changeAbsolute",
  "volume",
  "week52High",
  "week52Low",
  "sma50",
  "sma200",
  "volatility",
  "volumeRatio",
]);
const COMPARISONS = new Set(["eq", "neq", "gt", "gte", "lt", "lte"]);
const TEXT_OPTIONS: Record<string, readonly string[]> = {
  sector: SECTORS.map(({ name }) => name),
  marketCapCategory: ["Large Cap", "Mid Cap", "Small Cap", "Micro Cap"],
  indexMembership: [
    "NIFTY 50",
    "NIFTY Next 50",
    "NIFTY Midcap 100",
    "NIFTY Smallcap 250",
    "BSE Sensex",
  ],
  macdSignal: ["Bullish", "Bearish", "Neutral"],
  priceVsSma50: ["Above", "Below", "Neutral"],
  priceVsSma200: ["Above", "Below", "Neutral"],
  bollingerPosition: ["Above", "Within", "Below"],
  volumeVsAvg: ["Below", "Above", "2x", "3x"],
};
const FREE_TEXT_FIELDS = new Set(["symbol", "companyName", "industry"]);
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

export default function isFilterExpression(
  input: unknown,
  depth = 0,
): input is FilterExpression {
  if (!input || typeof input !== "object" || Array.isArray(input) || depth > 12)
    return false;
  const { id, field, enabled, operator, value, children } = input as Record<
    string,
    unknown
  >;
  if (operator === "and" || operator === "or") {
    return (
      field === undefined &&
      Array.isArray(children) &&
      children.length <= 100 &&
      children.every((child) => isFilterExpression(child, depth + 1))
    );
  }
  if (
    typeof id !== "string" ||
    !id.trim() ||
    typeof enabled !== "boolean" ||
    typeof field !== "string" ||
    typeof operator !== "string"
  )
    return false;
  const membership = operator === "in" || operator === "notIn";
  if (NUMERIC_FIELDS.has(field)) {
    if (membership) return Array.isArray(value) && value.every(isFiniteNumber);
    if (operator === "between")
      return (
        Array.isArray(value) &&
        value.length === 2 &&
        value.every(isFiniteNumber) &&
        value[0] <= value[1]
      );
    return COMPARISONS.has(operator) && isFiniteNumber(value);
  }
  if (field === "watchlistOnly" || field === "recentlyUpdated") {
    return (
      (operator === "eq" || operator === "neq") && typeof value === "boolean"
    );
  }
  const options = Object.hasOwn(TEXT_OPTIONS, field)
    ? TEXT_OPTIONS[field]
    : undefined;
  if (!options && !FREE_TEXT_FIELDS.has(field)) return false;
  const validText = (item: unknown) =>
    typeof item === "string" && (!options || options.includes(item));
  if (membership) return Array.isArray(value) && value.every(validText);
  return (
    field !== "indexMembership" &&
    ["eq", "neq", "contains", "startsWith"].includes(operator) &&
    validText(value)
  );
}
