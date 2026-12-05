"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  createChart,
  type IChartApi,
  type ISeriesApi,
  type LogicalRange,
  type UTCTimestamp,
} from "lightweight-charts";
import calculateRsi from "../../lib/calculateRsi";
import {
  calculateBollinger,
  calculateEma,
  calculateSma,
  calculateVolumeProfile,
} from "../../lib/chartIndicators";
import {
  CHART_TIMEFRAMES,
  selectChartTimeframe,
  visibleCandleWindow,
  type ChartTimeframe,
} from "../../lib/chartTimeframe";
import { formatPrice, formatVolume } from "../../lib/stockFormatting";
import type { ApiResponse } from "../../types/api";
import type { OHLCV } from "../../types/chart";

const OPTIONS = {
  SMA: [20, 50, 200],
  EMA: [12, 26],
  "Bollinger Bands": [20, 2],
  RSI: [14],
  "Volume Profile": [40],
};
type Indicator = keyof typeof OPTIONS;
const INDICATORS = Object.keys(OPTIONS) as Indicator[];
const COLORS = {
  SMA: ["#2563eb", "#ea580c", "#7c3aed"],
  EMA: ["#0891b2", "#db2777"],
};

function candleDate(time: number) {
  return new Date(time * 1000).toISOString().slice(0, 10);
}

async function loadHistory(symbol: string, signal: AbortSignal) {
  const response = await fetch(
    `/api/stocks/${encodeURIComponent(symbol)}/history`,
    { signal },
  );
  const body = (await response.json()) as ApiResponse<OHLCV[]>;
  if (!body.success) throw new Error(body.error.message);
  if (!response.ok) throw new Error("Price history could not load.");
  return body.data;
}

function ChartView({ history, symbol }: { history: OHLCV[]; symbol: string }) {
  const [timeframe, setTimeframe] = useState<ChartTimeframe>("1Y");
  const [enabled, setEnabled] = useState<Indicator[]>(["SMA"]);
  const [settings, setSettings] = useState(OPTIONS);
  const [focused, setFocused] = useState<number>();
  const [cursor, setCursor] = useState<{ x: number; y: number }>();
  const [announcement, setAnnouncement] = useState("");
  const [visibleWindow, setVisibleWindow] =
    useState<ReturnType<typeof visibleCandleWindow>>();
  const [table, setTable] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [profile, setProfile] = useState<
    { low: number; volume: number; top: number; height: number }[]
  >([]);
  const container = useRef<HTMLDivElement>(null);
  const rsiContainer = useRef<HTMLDivElement>(null);
  const chartApi = useRef<IChartApi | null>(null);
  const candleApi = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const rsiApi = useRef<IChartApi | null>(null);
  const savedRange = useRef<LogicalRange | null>(null);
  const { candles, sessions } = useMemo(
    () => selectChartTimeframe(history, timeframe),
    [history, timeframe],
  );
  const showRsi = enabled.includes("RSI");
  const initialRange = useMemo(
    () => ({
      from: Math.max(-0.5, candles.length - sessions - 0.5),
      to: candles.length - 0.5,
    }),
    [candles.length, sessions],
  );
  const window =
    visibleWindow ?? visibleCandleWindow(candles.length, initialRange);
  const firstVisible =
    window.start < window.end ? candles[window.start] : undefined;
  const lastVisible = firstVisible ? candles[window.end - 1] : undefined;
  const visibleDates =
    firstVisible && lastVisible
      ? `${candleDate(firstVisible.time)} to ${candleDate(lastVisible.time)}`
      : "";

  useEffect(() => {
    if (!container.current || table || !candles.length) return undefined;
    const chart = createChart(container.current, {
      autoSize: true,
      rightPriceScale: { minimumWidth: 68 },
    });
    chartApi.current = chart;
    const data = candles.map((candle) => ({
      ...candle,
      time: candle.time as UTCTimestamp,
    }));
    const values = candles.map(({ close }) => close);
    const seriesData = (points: readonly (number | undefined)[]) =>
      points.map((value, index) => ({ time: data[index].time, value }));

    if (enabled.includes("Bollinger Bands")) {
      const bands = calculateBollinger(
        values,
        settings["Bollinger Bands"][0],
        settings["Bollinger Bands"][1],
      );
      chart
        .addAreaSeries({
          lineColor: "#2563eb",
          topColor: "#3b82f620",
          bottomColor: "#3b82f620",
          priceLineVisible: false,
          lastValueVisible: false,
        })
        .setData(seriesData(bands.map((band) => band?.upper)));
      chart
        .addAreaSeries({
          lineColor: "#2563eb",
          topColor: "#ffffff",
          bottomColor: "#ffffff",
          priceLineVisible: false,
          lastValueVisible: false,
        })
        .setData(seriesData(bands.map((band) => band?.lower)));
      chart
        .addLineSeries({
          color: "#2563eb",
          lineWidth: 1,
          priceLineVisible: false,
          lastValueVisible: false,
        })
        .setData(seriesData(bands.map((band) => band?.middle)));
    }
    const prices = chart.addCandlestickSeries({
      upColor: highContrast ? "#0891b2" : "#166534",
      downColor: highContrast ? "#c026d3" : "#b91c1c",
      wickUpColor: highContrast ? "#0891b2" : "#166534",
      wickDownColor: highContrast ? "#c026d3" : "#b91c1c",
      borderVisible: false,
    });
    prices.setData(data);
    candleApi.current = prices;
    (["SMA", "EMA"] as const).forEach((indicator) => {
      if (!enabled.includes(indicator)) return;
      settings[indicator].forEach((period, index) => {
        const line = chart.addLineSeries({
          color: COLORS[indicator][index],
          lineWidth: 1,
          priceLineVisible: false,
          lastValueVisible: false,
        });
        line.setData(
          seriesData(
            indicator === "SMA"
              ? calculateSma(values, period)
              : calculateEma(values, period),
          ),
        );
      });
    });
    const rsi =
      showRsi && rsiContainer.current
        ? createChart(rsiContainer.current, {
            autoSize: true,
            timeScale: { visible: false },
            rightPriceScale: { minimumWidth: 68 },
            handleScroll: false,
            handleScale: false,
          })
        : null;
    rsiApi.current = rsi;
    if (rsi) {
      const line = rsi.addLineSeries({
        color: "#7c3aed",
        priceLineVisible: false,
        autoscaleInfoProvider: () => ({
          priceRange: { minValue: 0, maxValue: 100 },
        }),
      });
      line.setData(seriesData(calculateRsi(values, settings.RSI[0])));
      [30, 70].forEach((price) =>
        line.createPriceLine({ price, color: "#64748b", title: String(price) }),
      );
    }
    const indexByTime = new Map(data.map(({ time }, index) => [time, index]));
    chart.subscribeCrosshairMove(({ time, point }) => {
      const index = indexByTime.get(time as UTCTimestamp);
      setFocused(index);
      setCursor(index !== undefined ? point : undefined);
    });
    let profileFrame = 0;
    const sync = () => {
      const visible = chart.timeScale().getVisibleLogicalRange();
      if (!visible) return;
      savedRange.current = visible;
      const next = visibleCandleWindow(candles.length, visible);
      setVisibleWindow((current) =>
        current?.start === next.start && current.end === next.end
          ? current
          : next,
      );
      rsi?.timeScale().setVisibleLogicalRange(visible);
      if (enabled.includes("Volume Profile")) {
        const slice = candles.slice(next.start, next.end);
        cancelAnimationFrame(profileFrame);
        profileFrame = requestAnimationFrame(() => {
          setProfile(
            calculateVolumeProfile(
              slice,
              settings["Volume Profile"][0],
            ).flatMap(({ low, high, volume }) => {
              const top = prices.priceToCoordinate(high);
              const bottom = prices.priceToCoordinate(low);
              return top === null || bottom === null
                ? []
                : [{ low, volume, top, height: Math.max(1, bottom - top) }];
            }),
          );
        });
      }
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(sync);
    chart
      .timeScale()
      .setVisibleLogicalRange(savedRange.current ?? initialRange);
    sync();
    return () => {
      cancelAnimationFrame(profileFrame);
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(sync);
      rsi?.remove();
      chart.remove();
      rsiApi.current = null;
      chartApi.current = null;
      candleApi.current = null;
    };
  }, [candles, enabled, highContrast, initialRange, settings, showRsi, table]);

  const candle = candles[focused ?? candles.length - 1];
  const details = candle
    ? `Open ${formatPrice(candle.open)} · High ${formatPrice(candle.high)} · Low ${formatPrice(candle.low)} · Close ${formatPrice(candle.close)} · Volume ${formatVolume(candle.volume)}`
    : "No candles in this range";
  const peakVolume = Math.max(1, ...profile.map(({ volume }) => volume));

  function download() {
    const image = chartApi.current?.takeScreenshot();
    if (!image) return;
    const lower = rsiApi.current?.takeScreenshot();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height + (lower?.height ?? 0);
    const context = canvas.getContext("2d");
    context?.drawImage(image, 0, 0);
    const plotWidth = container.current?.clientWidth;
    if (context && plotWidth && enabled.includes("Volume Profile")) {
      const scale = image.width / plotWidth;
      context.fillStyle = "rgba(37, 99, 235, 0.3)";
      profile.forEach((bucket) => {
        const width = (bucket.volume / peakVolume) * 80;
        context.fillRect(
          (plotWidth - 68 - width) * scale,
          bucket.top * scale,
          width * scale,
          bucket.height * scale,
        );
      });
    }
    if (lower) context?.drawImage(lower, 0, image.height);
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `${symbol}-${timeframe}.png`;
    link.click();
  }

  return (
    <section
      aria-label={`${symbol} price chart`}
      className={`space-y-3 rounded-xl border border-slate-200 bg-white p-3 ${expanded ? "fixed inset-0 z-40 overflow-auto" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {CHART_TIMEFRAMES.map((range) => (
          <button
            key={range}
            type="button"
            aria-pressed={timeframe === range}
            className="rounded border px-2 py-1 aria-pressed:bg-brand-100"
            onClick={() => {
              if (range === timeframe) return;
              savedRange.current = null;
              setVisibleWindow(undefined);
              setTimeframe(range);
              setFocused(undefined);
              setCursor(undefined);
            }}
          >
            {range}
          </button>
        ))}
        <button
          type="button"
          className="rounded border px-2 py-1"
          onClick={() => setTable(!table)}
        >
          {table ? "Show chart" : "Show data table"}
        </button>
        <button
          type="button"
          className="rounded border px-2 py-1"
          disabled={table}
          onClick={download}
        >
          Download PNG
        </button>
        <button
          type="button"
          aria-pressed={expanded}
          className="rounded border px-2 py-1"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Exit full screen" : "Full screen"}
        </button>
        <button
          type="button"
          aria-pressed={highContrast}
          className="rounded border px-2 py-1"
          onClick={() => setHighContrast(!highContrast)}
        >
          High contrast
        </button>
      </div>
      <div className="flex flex-wrap gap-3 text-sm">
        {INDICATORS.map((name) => (
          <label key={name} className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={enabled.includes(name)}
              onChange={({ target }) =>
                setEnabled((previous) =>
                  target.checked
                    ? [...previous, name]
                    : previous.filter((item) => item !== name),
                )
              }
            />
            {name}
          </label>
        ))}
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer">Indicator settings</summary>
        <div className="mt-2 flex flex-wrap gap-3">
          {INDICATORS.flatMap((name) =>
            settings[name].map((value, index) => (
              <label
                key={`${name}-${index}`}
                className="flex items-center gap-1"
              >
                {name}{" "}
                {name === "Bollinger Bands" && index === 1
                  ? "multiplier"
                  : `parameter ${index + 1}`}
                <input
                  type="number"
                  min={1}
                  max={name === "Volume Profile" ? 100 : 300}
                  value={value}
                  className="w-16 rounded border px-1"
                  onChange={({ target }) => {
                    const next = target.valueAsNumber;
                    if (
                      Number.isInteger(next) &&
                      next >= 1 &&
                      next <= (name === "Volume Profile" ? 100 : 300)
                    )
                      setSettings((previous) => ({
                        ...previous,
                        [name]: previous[name].map((current, position) =>
                          position === index ? next : current,
                        ),
                      }));
                  }}
                />
              </label>
            )),
          )}
        </div>
      </details>
      {(["SMA", "EMA"] as const).some((name) => enabled.includes(name)) && (
        <ul className="flex flex-wrap gap-3 text-xs">
          {(["SMA", "EMA"] as const)
            .filter((name) => enabled.includes(name))
            .flatMap((name) =>
              settings[name].map((period, index) => (
                <li
                  key={`${name}-${index}`}
                  style={{ color: COLORS[name][index] }}
                >
                  {name} {period}
                </li>
              )),
            )}
        </ul>
      )}
      <p className="text-xs tabular-nums text-slate-700">{details}</p>
      {visibleDates && (
        <p
          className="text-xs tabular-nums text-slate-600"
          aria-label="Visible date range"
        >
          {visibleDates}
        </p>
      )}
      <p className="sr-only" role="status">
        {announcement}
      </p>
      {table ? (
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-left text-sm tabular-nums">
            <caption className="sr-only">Historical prices and volume</caption>
            <thead>
              <tr>
                {["Date", "Open", "High", "Low", "Close", "Volume"].map(
                  (label) => (
                    <th key={label} scope="col" className="p-2">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {candles.slice(window.start, window.end).map((row) => (
                <tr key={row.time}>
                  <th scope="row" className="p-2">
                    {candleDate(row.time)}
                  </th>
                  {[row.open, row.high, row.low, row.close].map(
                    (value, index) => (
                      <td
                        key={["open", "high", "low", "close"][index]}
                        className="p-2"
                      >
                        {formatPrice(value)}
                      </td>
                    ),
                  )}
                  <td className="p-2">{formatVolume(row.volume)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="relative">
            <div
              ref={container}
              className="h-[min(54dvh,32rem)] min-h-60"
              role="application"
              aria-label="Candlestick plot. Use arrow keys to inspect candles and Enter to hear their values."
              tabIndex={0}
              onDoubleClick={() =>
                chartApi.current
                  ?.timeScale()
                  .setVisibleLogicalRange(initialRange)
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  setAnnouncement(details);
                  return;
                }
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
                  return;
                event.preventDefault();
                const index = Math.max(
                  0,
                  Math.min(
                    candles.length - 1,
                    (focused ?? candles.length - 1) +
                      (event.key === "ArrowLeft" ? -1 : 1),
                  ),
                );
                setFocused(index);
                setCursor(undefined);
                const selected = candles[index];
                if (selected && candleApi.current)
                  chartApi.current?.setCrosshairPosition(
                    selected.close,
                    selected.time as UTCTimestamp,
                    candleApi.current,
                  );
              }}
            />
            {cursor && candle && (
              <div
                role="tooltip"
                className="pointer-events-none absolute z-20 w-48 whitespace-normal rounded border border-slate-200 bg-white p-2 text-xs tabular-nums text-slate-800 shadow-sm"
                style={{
                  left: Math.max(
                    0,
                    Math.min(
                      cursor.x + 12,
                      (container.current?.clientWidth ?? 192) - 192,
                    ),
                  ),
                  top: Math.max(
                    0,
                    Math.min(
                      cursor.y + 12,
                      (container.current?.clientHeight ?? 108) - 108,
                    ),
                  ),
                }}
              >
                <span className="block font-semibold">
                  {candleDate(candle.time)}
                </span>
                {details}
              </div>
            )}
            {enabled.includes("Volume Profile") && (
              <div
                aria-label="Volume profile"
                className="pointer-events-none absolute bottom-7 right-[68px] top-0 w-20 overflow-hidden"
              >
                {profile.map((bucket) => (
                  <span
                    key={bucket.low}
                    className="absolute right-0 border-y border-white/40 bg-brand-500/30"
                    style={{
                      top: bucket.top,
                      height: bucket.height,
                      width: `${(bucket.volume / peakVolume) * 100}%`,
                    }}
                  />
                ))}
              </div>
            )}
          </div>
          {showRsi && (
            <div>
              <p className="text-xs text-slate-600">RSI {settings.RSI[0]}</p>
              <div ref={rsiContainer} className="h-32" />
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default function StockChart({ symbol }: { symbol: string }) {
  const history = useQuery({
    queryKey: ["stocks", symbol, "history"],
    queryFn: ({ signal }) => loadHistory(symbol, signal),
  });
  if (history.isPending) return <p role="status">Loading price history…</p>;
  if (history.isError)
    return (
      <div role="alert">
        <p>Price history could not load.</p>
        <button
          type="button"
          onClick={async () => {
            await history.refetch();
          }}
        >
          Retry
        </button>
      </div>
    );
  return <ChartView symbol={symbol} history={history.data} />;
}
