# Test coverage

Measured on December 4, 2026, on `feat/filter-engine` after the PDF audit fixes and layout recovery regression. Vitest 1.6.1 ran 103 tests across 19 test files using Node.js 20 and the V8 coverage provider.

| Metric     | Covered | Total | Coverage |
| ---------- | ------: | ----: | -------: |
| Statements |   2,832 | 2,913 |   97.21% |
| Branches   |     655 |   711 |   92.12% |
| Functions  |     124 |   134 |   92.53% |
| Lines      |   2,832 | 2,913 |   97.21% |

The current `src/app` and `src/components/Layout` files reached 100% across all four metrics. The `src/hooks` files reached 100% line, statement, and function coverage.

Run `npm run test:coverage` to regenerate the console summary, `coverage/coverage-summary.json`, and `coverage/index.html`. Coverage includes executable TypeScript and TSX under `src`, including files without tests. Test files and type-only source are excluded.

This milestone exceeds the project brief's 70% target (page 64). Rerun coverage after subsequent milestones to verify the submission build.
