import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import useStockData from "../../hooks/useStockData";
import { generateMockStocks } from "../../lib/mockDataGenerator";

function renderStockData() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  }
  return renderHook(useStockData, { wrapper: Wrapper });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useStockData", () => {
  it("aborts a pending fetch when its last observer unmounts", async () => {
    const abort = vi.fn();
    const fetchStocks = vi.fn((_url: string, options: RequestInit) => {
      options.signal?.addEventListener("abort", abort, { once: true });
      return new Promise<Response>(() => {});
    });
    vi.stubGlobal("fetch", fetchStocks);
    const { unmount } = renderStockData();
    await waitFor(() => expect(fetchStocks).toHaveBeenCalledOnce());
    unmount();
    expect(abort).toHaveBeenCalledOnce();
  });
  it("loads the stock universe with a cancellable request", async () => {
    const stocks = generateMockStocks(1);
    const fetchStocks = vi
      .fn()
      .mockResolvedValue(Response.json({ success: true, data: stocks }));
    vi.stubGlobal("fetch", fetchStocks);
    const { result } = renderStockData();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(stocks);
    expect(fetchStocks).toHaveBeenCalledWith("/api/stocks", {
      signal: expect.any(AbortSignal),
    });
  });

  it.each([
    {
      body: { success: false, error: { message: "Stock service unavailable" } },
      expected: "Stock service unavailable",
    },
    {
      body: { success: true, data: [] },
      expected: "Unable to load simulated stocks.",
    },
  ])("surfaces a failed request as $expected", async ({ body, expected }) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json(body, { status: 503 })),
    );
    const { result } = renderStockData();

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe(expected);
    expect(result.current.data).toBeUndefined();
  });
});
