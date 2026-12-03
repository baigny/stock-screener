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

The grid scrolls through all 5,000 stocks with virtual rows. Use **Go to row**
to jump within the current sort order, the column menu to pin columns, and
**?** while using the grid to see keyboard shortcuts. Symbol stays pinned on
the left. Advanced filters, candlestick charts, and WebSocket updates are
later milestones.
