import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import FilterField, {
  FilterFieldContext,
} from "../../../components/FilterPanel/FilterField";
import type { FilterConfig } from "../../../types/filters";

afterEach(cleanup);

it.each([
  { filters: [], expectedId: "lastPrice" },
  {
    filters: [
      {
        id: "saved-price",
        field: "lastPrice",
        operator: "gt",
        value: 100,
        enabled: true,
      },
    ] satisfies FilterConfig[],
    expectedId: "saved-price",
  },
])(
  "clears the expected criterion ID $expectedId",
  ({ filters, expectedId }) => {
    const remove = vi.fn();
    render(
      <FilterFieldContext.Provider
        value={{ id: "filters", filters, add: vi.fn(), remove }}
      >
        <FilterField field="lastPrice">
          {({ filter, commit }) => (
            <button type="button" onClick={() => commit()}>
              {filter ? "Clear saved threshold" : "Clear threshold"}
            </button>
          )}
        </FilterField>
      </FilterFieldContext.Provider>,
    );
    fireEvent.click(screen.getByRole("button", { name: /clear.*threshold/i }));
    expect(remove).toHaveBeenCalledWith(expectedId);
  },
);
