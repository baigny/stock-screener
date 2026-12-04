import type { Stock } from "./stock";

type FilterFields = Stock & {
  highProximity: number;
  lowProximity: number;
  priceVsSma50: "Above" | "Below" | "Neutral";
  priceVsSma200: "Above" | "Below" | "Neutral";
  volumeRatio: number;
  watchlistOnly: boolean;
  recentlyUpdated: boolean;
};

type Condition<T> = [T] extends [number]
  ? | { operator: "eq" | "neq" | "gt" | "gte" | "lt" | "lte"; value: number }
    | { operator: "between"; value: [number, number] }
    | { operator: "in" | "notIn"; value: number[] }
  : [T] extends [readonly (infer Item)[]]
    ? { operator: "in" | "notIn"; value: Item[] }
    : [T] extends [boolean]
      ? { operator: "eq" | "neq"; value: boolean }
      : | { operator: "eq" | "neq" | "contains" | "startsWith"; value: T }
        | { operator: "in" | "notIn"; value: T[] };

export type FilterConfig = {
  [Field in keyof FilterFields]: {
    id: string;
    field: Field;
    enabled: boolean;
  } & Condition<NonNullable<FilterFields[Field]>>;
}[keyof FilterFields];

export type FilterOperator = FilterConfig["operator"];
export type FilterValue = FilterConfig["value"];
export type FilterExpression =
  | FilterConfig
  | {
      operator: "and" | "or";
      children: FilterExpression[];
    };

export interface FilterPreset {
  id: string;
  name: string;
  expression: FilterExpression;
}
