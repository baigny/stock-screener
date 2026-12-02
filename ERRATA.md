# Project Brief Errata

This document records corrections as the relevant features are implemented and verified, following Section A11.3 of the project brief.

## 1. TypeScript filter configuration

**Source:** Task 1.2, PDF page 51.

**Issue:** The example defines the filter field, operator, and value independently. TypeScript therefore allows a text operator such as `contains` on a numeric field or a string value for a numeric comparison.

**Correction:** [`src/types/filters.ts`](src/types/filters.ts) defines a union keyed by field. Numeric fields accept compatible numeric operators and operands. A range requires a two-number tuple, and boolean fields accept boolean equality operands.

**Verification:** The foundation passes strict TypeScript checking with the corrected contract.
