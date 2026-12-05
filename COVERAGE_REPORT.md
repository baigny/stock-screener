# Test coverage

Measured on December 5, 2026, against merged commit `3b5c47f` with the chart interaction, visible range, and regression follow-ups. Vitest 1.6.1 ran 146 tests across 25 files using Node.js 20 and V8 coverage.

| Metric     | Covered | Total | Coverage |
| ---------- | ------: | ----: | -------: |
| Statements |   3,719 | 3,790 |   98.12% |
| Branches   |     887 |   953 |   93.07% |
| Functions  |     161 |   168 |   95.83% |
| Lines      |   3,719 | 3,790 |   98.12% |

The current `src/app`, `src/components/Layout`, and `src/hooks` files reached 100% across all four metrics. The `src/components/Chart` directory reached 99.21% lines, 88.11% branches, and 95.45% functions. Vitest measures the chart component with a mocked renderer. Playwright separately exercises the canvas in Chrome.

Every measured source file exceeds 80% on all four metrics. The lowest result is 80.95% branch coverage for `StockResults.tsx`.

Run `npm run test:coverage` to regenerate the console summary, `coverage/coverage-summary.json`, and `coverage/index.html`. Coverage includes executable TypeScript and TSX under `src`, including files without tests. Test files and type-only source are excluded.

This milestone exceeds the project brief's 70% target (page 64). Rerun coverage after subsequent milestones to verify the submission build.
