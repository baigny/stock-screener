# Test coverage

Measured on December 4, 2026, on `feat/filter-engine` after the PDF audit fixes. Vitest 1.6.1 ran 102 tests across 18 test files using Node.js 20 and the V8 coverage provider.

| Metric     | Covered | Total | Coverage |
| ---------- | ------: | ----: | -------: |
| Statements |   2,812 | 2,913 |   96.53% |
| Branches   |     650 |   707 |   91.93% |
| Functions  |     121 |   134 |   90.29% |
| Lines      |   2,812 | 2,913 |   96.53% |

The current `src/app` files reached 100% across all four metrics. The `src/hooks` files reached 100% line, statement, and function coverage.

Run `npm run test:coverage` to regenerate the console summary, `coverage/coverage-summary.json`, and `coverage/index.html`. Coverage includes executable TypeScript and TSX under `src`, including files without tests. Test files and type-only source are excluded.

This milestone exceeds the project brief's 70% target (page 64). Rerun coverage after subsequent milestones to verify the submission build.
