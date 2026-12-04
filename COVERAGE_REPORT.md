# Test coverage

Measured on December 4, 2026, on `feat/filter-engine` with the filter engine, filter panel, presets, and grid integration. Vitest 1.6.1 ran 89 tests across 15 test files using Node.js 20 and the V8 coverage provider.

| Metric     | Covered | Total | Coverage |
| ---------- | ------: | ----: | -------: |
| Statements |   2,317 | 2,357 |   98.30% |
| Branches   |     508 |   541 |   93.90% |
| Functions  |      96 |   102 |   94.11% |
| Lines      |   2,317 | 2,357 |   98.30% |

The current `src/app` and `src/hooks` files reached 100% across all four metrics.

Run `npm run test:coverage` to regenerate the console summary, `coverage/coverage-summary.json`, and `coverage/index.html`. Coverage includes executable TypeScript and TSX under `src`, including files without tests. Test files and type-only source are excluded.

This milestone exceeds the project brief's 70% target (page 64). Rerun coverage after subsequent milestones to verify the submission build.
