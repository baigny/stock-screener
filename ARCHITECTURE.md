# Stock Screener architecture

## Component hierarchy

```mermaid
flowchart TD
    Root["Root layout (server)"] --> Screener["Screener page (server)"]
    Root --> Detail["Stock detail page (server)"]
    Screener --> Provider["AppProviders (client)"]
    Provider --> Results["StockResults"]
    Results --> Status["Loading or retry"]
    Results --> Grid["DataGrid"]
    Grid --> SymbolLink["Symbol link"]
    SymbolLink --> Detail
    Grid --> Table["TanStack Table"]
```

## State and data flow

```mermaid
flowchart LR
    subgraph Server["Next.js server"]
        Seed["Seeded stock and OHLCV generator"]
        API["Mock stock API"]
        Detail["Stock detail page"]
        Seed --> API
        Seed --> Detail
    end
    subgraph Browser["Browser"]
        Hook["useStockData"]
        Cache["TanStack Query cache"]
        Results["StockResults (loading, error or rows)"]
        Filters["FilterPanel"]
        Engine["Filter engine"]
        Grid["DataGrid"]
        UI["Zustand UI store"]
        Table["Local grid state (page and column widths)"]
        Disk["Browser local storage"]
        Prices["Zustand / Immer quote store"]
        Results -->|useQuery| Hook
        Hook <-->|Cache, retry and refresh| Cache
        Hook -->|Result state and stock rows| Results
        Results -->|Stock universe| Engine
        Filters -->|Criteria and presets| UI
        UI -->|Active criteria and watchlist| Engine
        Prices -->|Quote timestamps| Engine
        Engine -->|Matching stock rows| Grid
        Engine -->|Match count| Filters
        Grid -->|Sort and symbol selection| UI
        UI -->|Selectors| Grid
        UI <-->|Watchlist persistence| Disk
        Grid <-->|Column sizing and pinning| Table
        Grid -->|Sorted row count and scroll element| Virtual["TanStack Virtual"]
        Virtual -->|Visible row indexes and spacer heights| Grid
    end
    Hook -->|GET /api/stocks| API
    API -->|HTTP status and typed stock payload| Hook
    Stream["Future streaming milestone"] -.->|Quote batches| Prices
```

Next.js owns routing, metadata, and mock HTTP endpoints. The detail route calls the
same generator as the API. Prices, prior closes, and volumes come from the same
history generator, so the quote and chart data use a common baseline. The universe
allocates the PDF?s B5 cap bands and sector groups before calibrating P/E, beta,
and dividend yield to their group averages. The beta adjustment keeps each
stock within its cap-band limits.

## Decision log

| Choice                             | Rationale                                                                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Next.js 14 App Router and React 18 | Render the shell and symbol metadata on the server while keeping sorting, resizing, and selection interactive.               |
| Strict TypeScript                  | Tie each filter field to its allowed operator and value. Share a discriminated API response contract with the client.        |
| TanStack Table and Virtual         | Use TanStack Table for sorting, sizing, and pinning, and TanStack Virtual to render the visible window of fixed-height rows. |
| TanStack Query                     | Cache the universe and expose request status, cancellation, and retry through a testable hook.                               |
| Zustand and Immer                  | Keep UI state independent of quote batches. Persist only the watchlist and scope future subscriptions to individual symbols. |
| Lightweight Charts and ws          | Use a financial candlestick library and a real WebSocket transport in the chart and streaming milestones.                    |
| Tailwind and Vitest                | Keep style rules near their components and run React Testing Library tests locally.                                          |

## Case studies from the brief

- **Zerodha Kite.** The brief describes batching market data before rendering. The separate quote store accepts batch updates, providing the state boundary for animation-frame batching in the streaming milestone.
- **Screener.in.** The brief emphasizes expressive screening queries. The typed field, operator, and value contracts support nested AND and OR groups for the filter-engine milestone.
