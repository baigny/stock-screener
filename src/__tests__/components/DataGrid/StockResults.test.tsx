import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import StockResults from "../../../components/DataGrid/StockResults";
import { generateMockStocks } from "../../../lib/mockDataGenerator";
import { useStockStore } from "../../../stores/stockStore";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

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
