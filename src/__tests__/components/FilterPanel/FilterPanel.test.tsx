import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import FilterPanel from "../../../components/FilterPanel/FilterPanel";
import { generateMockStocks } from "../../../lib/mockDataGenerator";
import { useStockStore } from "../../../stores/stockStore";

const stocks = generateMockStocks(5000);
const active = () => useStockStore.getState().activeFilters;

beforeEach(() => useStockStore.getState().clearAllFilters());
afterEach(cleanup);

describe("FilterPanel", () => {
  it("filters the list of controls and commits numeric bounds", () => {
    render(<FilterPanel stocks={stocks} count={42} />);
    expect(screen.getByRole("status").textContent).toBe(
      "Showing 42 of 5,000 stocks",
    );
    fireEvent.change(
      screen.getByRole("searchbox", { name: "Search filters" }),
      {
        target: { value: "last price" },
      },
    );
    expect(screen.queryByText("Earnings per share")).toBeNull();
    const minimum = screen.getByRole("spinbutton", {
      name: "Last price minimum",
    });
    fireEvent.change(minimum, { target: { value: "100" } });
    fireEvent.blur(minimum);
    expect(active()).toMatchObject([
      { field: "lastPrice", operator: "between", value: [100, 500000] },
    ]);
    const maximum = screen.getByRole("slider", {
      name: "Last price maximum slider",
    });
    fireEvent.change(maximum, { target: { value: "250" } });
    expect(active()[0].value).toEqual([100, 250]);
    fireEvent.click(screen.getByRole("button", { name: "Remove Last price" }));
    expect(active()).toHaveLength(0);
  });

  it("filters sector options and allows selecting and deselecting a match", () => {
    render(<FilterPanel stocks={stocks} count={stocks.length} />);
    fireEvent.click(screen.getByText("Classification"));
    fireEvent.click(screen.getByText("Sector"));
    const search = screen.getByRole("searchbox", { name: "Search sector" });
    fireEvent.change(search, { target: { value: "missing" } });
    expect(screen.getByText("No matches")).toBeDefined();
    fireEvent.change(search, { target: { value: "bank" } });
    const bank = screen.getByRole("checkbox", { name: "Banking" });
    fireEvent.click(bank);
    expect(active()).toMatchObject([
      { field: "sector", operator: "in", value: ["Banking"] },
    ]);
    fireEvent.click(bank);
    expect(active()).toHaveLength(0);
  });

  it("changes technical and custom filters and supports collapsing the panel", () => {
    render(<FilterPanel stocks={stocks} count={stocks.length} />);
    fireEvent.click(screen.getByText("Technical", { exact: true }));
    const macd = within(screen.getByRole("group", { name: "MACD signal" }));
    fireEvent.click(macd.getByRole("radio", { name: "Bullish" }));
    expect(active()).toMatchObject([{ field: "macdSignal", value: "Bullish" }]);
    fireEvent.click(macd.getByRole("radio", { name: "Any" }));
    fireEvent.click(screen.getByText("Custom", { exact: true }));
    const watchlist = screen.getByRole("switch", { name: "Watchlist only" });
    fireEvent.click(watchlist);
    expect(active()).toMatchObject([{ field: "watchlistOnly", value: true }]);
    fireEvent.click(watchlist);
    expect(active()).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Collapse filters" }));
    expect(
      screen.queryByRole("searchbox", { name: "Search filters" }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Expand filters" }));
    expect(
      screen.getByRole("searchbox", { name: "Search filters" }),
    ).toBeDefined();
  });

  it("replaces existing criteria with a preset and clears it", () => {
    render(<FilterPanel stocks={stocks} count={stocks.length} />);
    const select = screen.getByRole("combobox", { name: "Apply preset" });
    fireEvent.change(select, { target: { value: "Value Stocks" } });
    expect(active()).toHaveLength(4);
    fireEvent.change(select, { target: { value: "Large Cap Quality" } });
    expect(active().map(({ field }) => field)).toEqual([
      "marketCap",
      "roce",
      "promoterHolding",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Clear All Filters" }));
    expect(active()).toHaveLength(0);
  });
});
