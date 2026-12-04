# Project Brief Errata

This document records corrections as the relevant features are implemented and verified, following Section A11.3 of the project brief.

## 1. TypeScript filter configuration

**Source:** Task 1.2, PDF page 51.

**Issue:** The example defines the filter field, operator, and value independently. TypeScript therefore allows a text operator such as `contains` on a numeric field or a string value for a numeric comparison.

**Correction:** [`src/types/filters.ts`](src/types/filters.ts) defines a union keyed by field. Numeric fields accept compatible numeric operators and operands. A range requires a two-number tuple, and boolean fields accept boolean equality operands.

**Verification:** The foundation passes strict TypeScript checking with the corrected contract.

## 2. RSI loss smoothing

**Source:** Indicator formula reference, PDF page 77.

**Issue:** Step 4 smooths average gains but omits the corresponding average-loss update.

**Correction:** Starting after the initial 14-period arithmetic averages, smooth both sides with `(previous * 13 + current) / 14`. The grid and future chart can use the same calculation. A flat history is treated as neutral (50).

**Verification:** The indicator tests cover smoothing, rising and falling series, a flat series, and agreement with the grid for the seeded history.

## 3. WebSocket reconnect cleanup

**Source:** Client hook example, PDF page 12.

**Issue:** Effect cleanup closes the socket, but the close handler can schedule a reconnect after unmount. Pending reconnect timers and animation frames also survive cleanup.

**Correction for the streaming milestone:** Mark the connection as disposed before closing it, detach its handlers, and cancel pending timers and animation frames. Reconnect only after an unexpected close on the current connection. The sector simulation example on page 11 must also pass its computed correlated shock into the price calculation.

**Verification:** Pending the WebSocket implementation and lifecycle tests.
