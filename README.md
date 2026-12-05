# Stock Screener

A Next.js stock screener for exploring 5,000 simulated Indian equities. The
foundation includes a sortable, resizable results grid and a stock detail page.

## Run locally

Use Node.js 20, as specified in `.nvmrc`. From the repository root, run:

```sh
npm ci
npm run dev
```

Open [the screener](http://localhost:3000/screener). No API keys or environment
variables are needed for the foundation. All stock prices and fundamentals are
simulated.

## Checks

| Command             | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm test`          | Runs the Vitest suite.                    |
| `npm run lint`      | Runs ESLint with zero warnings allowed.   |
| `npm run typecheck` | Checks TypeScript without emitting files. |
| `npm run build`     | Builds the production application.        |
| `npm start`         | Serves the production build locally.      |

## Mock data API

Try [the first 50 stocks](http://localhost:3000/api/stocks?page=1&pageSize=50).
Stock detail, OHLCV history, and fundamentals are available under
`/api/stocks/:symbol`. The API also exposes `/api/sectors`, `/api/indices`, and
`/api/filters/presets`.

## Architecture and progress

- [Architecture](ARCHITECTURE.md) documents the component hierarchy, data and
  state flow, and framework decisions.
- [Days 1–3 progress](progress/day-01-03.md) records Tasks 1.1–1.6.
- [Day 7 progress](progress/day-07.md) records the December 5 volume filter follow-up and chart milestone.

Use the filter panel to combine criteria, apply a screener preset, or remove
individual criteria. The result count updates as criteria change. Use **Go to
row** to jump within those results, the column menu to pin columns, and **?**
inside the grid to see keyboard shortcuts. Select a stock to open its
candlestick chart beside the grid on desktop or on its detail page on narrower
screens. Switch timeframes, toggle indicators, or view the OHLCV
table. The 1D view shows the most recent daily candle because the simulated
history API supplies daily records. The 5Y view groups candles by calendar
week. The OHLCV table and Volume Profile follow the visible chart range.
Double-click the plot to restore the selected timeframe. WebSocket updates
are scheduled for a later milestone.

Run `npm run test:coverage` for Vitest coverage. For the browser regression,
install Google Chrome, run `npm run build`, then run `npm run test:e2e`.
Playwright starts the production build on port 3000.
