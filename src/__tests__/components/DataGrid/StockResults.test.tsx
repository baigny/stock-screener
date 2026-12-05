import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import StockResults from "../../../components/DataGrid/StockResults";
import { generateMockStocks } from "../../../lib/mockDataGenerator";
import { useStockStore } from "../../../stores/stockStore";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../../components/Chart/StockChart", () => ({
  default: ({ symbol }: { symbol: string }) => <p>{symbol} mocked chart</p>,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  useStockStore.getState().clearAllFilters();
});

it("recovers from an API error and updates the grid when a filter changes", async () => {
  const stocks = generateMockStocks(50);
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(
        Response.json(
          { success: false, error: { message: "Unavailable" } },
          { status: 503 },
        ),
      )
      .mockResolvedValueOnce(Response.json({ success: true, data: stocks })),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <StockResults />
    </QueryClientProvider>,
  );

  expect(await screen.findByRole("alert")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  const grid = await screen.findByRole("grid");
  expect(grid.getAttribute("aria-rowcount")).toBe("51");

  fireEvent.click(screen.getByText("Custom", { exact: true }));
  fireEvent.click(screen.getByRole("switch", { name: "Watchlist only" }));
  expect(screen.getByText("No stocks match these filters.")).toBeDefined();
  expect(grid.getAttribute("aria-rowcount")).toBe("1");
  fireEvent.click(screen.getByRole("button", { name: "Clear All Filters" }));
  expect(grid.getAttribute("aria-rowcount")).toBe("51");
});

it("opens the desktop chart from the grid and supports Tab navigation both ways", async () => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("min-width"),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  const stocks = generateMockStocks(5);
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ success: true, data: stocks })),
  );
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <StockResults />
    </QueryClientProvider>,
  );
  const grid = await screen.findByRole("grid");
  grid.focus();
  fireEvent.keyDown(grid, { key: "Enter" });
  const chart = screen.getByRole("region", { name: "Stock chart" });
  expect(document.activeElement).toBe(chart);
  fireEvent.keyDown(chart, { key: "Tab", shiftKey: true });
  expect(document.activeElement).toBe(grid);
  fireEvent.keyDown(grid, { key: "Tab" });
  expect(document.activeElement).toBe(chart);
  fireEvent.click(screen.getByRole("button", { name: "Close stock chart" }));
  expect(screen.queryByRole("region", { name: "Stock chart" })).toBeNull();
  expect(document.activeElement).toBe(grid);
});
