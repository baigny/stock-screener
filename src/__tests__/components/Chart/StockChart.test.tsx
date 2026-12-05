import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createChart, type IChartApi } from "lightweight-charts";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import StockChart from "../../../components/Chart/StockChart";

vi.mock("lightweight-charts", () => ({ createChart: vi.fn() }));

const HISTORY = Array.from({ length: 42 }, (_, index) => ({
  time: Date.UTC(2026, 8, index + 1) / 1000,
  open: 100 + index,
  high: 105 + index,
  low: 97 + index,
  close: 102 + index,
  volume: 1000 + index,
}));

function makeChart() {
  let range = { from: 0, to: HISTORY.length - 1 };
  let onRangeChange: (() => void) | undefined;
  const series = {
    setData: vi.fn(),
    priceToCoordinate: vi.fn((price: number) => 200 - price),
    createPriceLine: vi.fn(),
  };
  const scale = {
    getVisibleLogicalRange: vi.fn(() => range),
    setVisibleLogicalRange: vi.fn((next: typeof range) => {
      range = next;
      onRangeChange?.();
    }),
    subscribeVisibleLogicalRangeChange: vi.fn((listener: () => void) => {
      onRangeChange = listener;
    }),
    unsubscribeVisibleLogicalRangeChange: vi.fn(() => {
      onRangeChange = undefined;
    }),
  };
  return {
    series,
    scale,
    timeScale: () => scale,
    addCandlestickSeries: vi.fn(() => series),
    addAreaSeries: vi.fn(() => series),
    addLineSeries: vi.fn(() => series),
    subscribeCrosshairMove: vi.fn<
      [
        listener: (event: {
          time?: number;
          point?: { x: number; y: number };
        }) => void,
      ],
      void
    >(),
    setCrosshairPosition: vi.fn(),
    takeScreenshot: vi.fn(() => document.createElement("canvas")),
    remove: vi.fn(),
  };
}

const charts: ReturnType<typeof makeChart>[] = [];

function renderStockChart() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <StockChart symbol="SIM0001" />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  charts.length = 0;
  vi.mocked(createChart).mockImplementation(() => {
    const chart = makeChart();
    charts.push(chart);
    return chart as unknown as IChartApi;
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("loads candles and switches to the accessible OHLCV table", async () => {
  const fetchHistory = vi
    .fn()
    .mockResolvedValue(Response.json({ success: true, data: HISTORY }));
  vi.stubGlobal("fetch", fetchHistory);
  const { unmount } = renderStockChart();
  expect(screen.getByRole("status").textContent).toMatch(
    /loading price history/i,
  );
  await screen.findByRole("application");
  expect(fetchHistory).toHaveBeenCalledWith("/api/stocks/SIM0001/history", {
    signal: expect.any(AbortSignal),
  });
  expect(charts[0].series.setData).toHaveBeenCalledWith(HISTORY);
  fireEvent.click(screen.getByRole("button", { name: "1W" }));
  expect(charts.at(-1)?.scale.setVisibleLogicalRange).toHaveBeenCalledWith({
    from: 36.5,
    to: 41.5,
  });
  const zoomed = { from: 35.3, to: 38.2 };
  act(() => charts.at(-1)?.scale.setVisibleLogicalRange(zoomed));
  fireEvent.click(screen.getByRole("button", { name: "Show data table" }));
  const table = within(screen.getByRole("table"));
  expect(table.getAllByRole("row")).toHaveLength(4);
  expect(table.getAllByRole("rowheader")[0].textContent).toBe(
    new Date(HISTORY[36].time * 1000).toISOString().slice(0, 10),
  );
  expect(screen.getByRole("button", { name: "Download PNG" })).toHaveProperty(
    "disabled",
    true,
  );
  fireEvent.click(screen.getByRole("button", { name: "Show chart" }));
  const chart = charts.at(-1);
  expect(chart?.scale.setVisibleLogicalRange).toHaveBeenCalledWith(zoomed);
  fireEvent.doubleClick(screen.getByRole("application"));
  expect(chart?.scale.setVisibleLogicalRange).toHaveBeenLastCalledWith({
    from: 36.5,
    to: 41.5,
  });
  unmount();
  expect(chart?.remove).toHaveBeenCalledOnce();
});

it("updates indicators and supports keyboard inspection, reset, and PNG export", async () => {
  const drawImage = vi.fn();
  const fillRect = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage,
    fillRect,
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
    "data:image/png;base64,",
  );
  let filename = "";
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
    function captureDownload(this: HTMLAnchorElement) {
      filename = this.download;
    },
  );
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(600);
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(Response.json({ success: true, data: HISTORY })),
  );
  renderStockChart();
  const plot = await screen.findByRole("application");
  ["EMA", "Bollinger Bands", "RSI", "Volume Profile"].forEach((name) =>
    fireEvent.click(screen.getByRole("checkbox", { name })),
  );
  expect(screen.getByText("RSI 14")).toBeDefined();
  expect(charts.at(-2)?.addAreaSeries).toHaveBeenCalledTimes(2);
  expect(charts.at(-1)?.series.createPriceLine).toHaveBeenCalledWith(
    expect.objectContaining({ price: 70 }),
  );
  fireEvent.click(screen.getByText("Indicator settings"));
  fireEvent.change(
    screen.getByRole("spinbutton", { name: "RSI parameter 1" }),
    { target: { value: "7" } },
  );
  expect(screen.getByText("RSI 7")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "High contrast" }));
  const main = charts.at(-2);
  expect(main?.addCandlestickSeries).toHaveBeenCalledWith(
    expect.objectContaining({ upColor: "#0891b2" }),
  );
  act(() =>
    main?.subscribeCrosshairMove.mock.calls[0][0]({
      time: HISTORY[10].time,
      point: { x: 180, y: 90 },
    }),
  );
  expect(screen.getByRole("tooltip").textContent).toContain("Volume");
  fireEvent.keyDown(plot, { key: "ArrowRight" });
  expect(screen.queryByRole("tooltip")).toBeNull();
  expect(main?.setCrosshairPosition).toHaveBeenCalledWith(
    HISTORY[11].close,
    HISTORY[11].time,
    main?.series,
  );
  fireEvent.keyDown(plot, { key: "Enter" });
  expect(screen.getByRole("status").textContent).toContain("Volume");
  fireEvent.doubleClick(plot);
  expect(main?.scale.setVisibleLogicalRange).toHaveBeenLastCalledWith({
    from: -0.5,
    to: 41.5,
  });
  fireEvent.click(screen.getByRole("button", { name: "Full screen" }));
  expect(
    screen
      .getByRole("button", { name: "Exit full screen" })
      .getAttribute("aria-pressed"),
  ).toBe("true");
  await waitFor(() =>
    expect(
      screen.getByLabelText("Volume profile", { exact: true })
        .childElementCount,
    ).toBeGreaterThan(0),
  );
  fireEvent.click(screen.getByRole("button", { name: "Download PNG" }));
  expect(drawImage).toHaveBeenCalledTimes(2);
  expect(fillRect).toHaveBeenCalled();
  expect(filename).toBe("SIM0001-1Y.png");
  fireEvent.click(screen.getByRole("checkbox", { name: "EMA" }));
  expect(screen.queryByText("EMA 12")).toBeNull();
});

it.each([
  { success: false, error: { message: "Unavailable" } },
  { success: true, data: [] },
])("retries a failed history response", async (body) => {
  const fetchHistory = vi
    .fn()
    .mockResolvedValueOnce(Response.json(body, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ success: true, data: HISTORY }));
  vi.stubGlobal("fetch", fetchHistory);
  renderStockChart();
  expect(await screen.findByRole("alert")).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByRole("application");
  expect(fetchHistory).toHaveBeenCalledTimes(2);
});
