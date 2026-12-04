"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { FilterConfig } from "../../types/filters";

type Field = FilterConfig["field"];
type FieldBindings = {
  filter?: FilterConfig;
  commit: (criterion?: FilterConfig) => void;
};

export const FilterFieldContext = createContext<{
  id: string;
  filters: FilterConfig[];
  add: (filter: FilterConfig) => void;
  remove: (id: string) => void;
} | null>(null);

export default function FilterField({
  field,
  children,
}: {
  field: Field;
  children: (bindings: FieldBindings) => ReactNode;
}) {
  const context = useContext(FilterFieldContext);
  if (!context) throw new Error("FilterField requires a FilterPanel");
  const filter = context.filters.find((entry) => entry.field === field);
  return (
    <div id={`${context.id}-field-${field}`}>
      {children({
        filter,
        commit: (criterion) => {
          if (criterion) context.add(criterion);
          else context.remove(filter?.id ?? field);
        },
      })}
    </div>
  );
}
