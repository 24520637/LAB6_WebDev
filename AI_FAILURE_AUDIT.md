# HW3 - AI Failure Audit

## HW3 - Man Dan FC Streak Tracker and Observability failures

These three defects were reproduced and verified on December 31, 2026 during Homework 3 implementation on branch `HW3`.

### 1. CLS metric was recorded with millisecond units instead of dimensionless units

- **Original prompt** - T62.1 in [AI_PROMPTS.md](AI_PROMPTS.md) required recording Core Web Vitals (`LCP`, `INP`, `CLS`) via `Sentry.setMeasurement`.
- **AI-generated code** - `Sentry.setMeasurement(metric.name, metric.value, 'millisecond');` unconditionally in `src/lib/observability.ts`.
- **Detection** - Reviewing Core Web Vitals assertions in `src/streak.test.ts` caught that Cumulative Layout Shift (CLS) is a unitless ratio rather than milliseconds.
- **Root cause** - The draft applied a single timing unit across all three metrics instead of distinguishing layout shift ratios from duration metrics.
- **Correction** - Use `const unit = metric.name === 'CLS' ? 'none' : 'millisecond';` before calling `Sentry.setMeasurement`.
- **Retest** - `npx vitest run src/streak.test.ts` passed all three metric assertions. Correction commit `c18f411`.

### 2. Unsorted match arrays miscounted consecutive losing streaks

- **Original prompt** - T62.2 in [AI_PROMPTS.md](AI_PROMPTS.md) required accurate consecutive losing-streak edge-case handling.
- **AI-generated code** - Iterating directly over `for (const match of matches)` without sorting by `playedAt` descending in `src/streak.ts`.
- **Detection** - Testing out-of-order match snapshots showed older losses inflating the streak after a newer draw or win.
- **Root cause** - Assuming callers always pass chronologically sorted arrays broke streak accuracy when live match updates arrived out of order.
- **Correction** - Copy and sort `[...matches].sort((a, b) => Date.parse(b.playedAt) - Date.parse(a.playedAt))` before counting until the first non-loss outcome.
- **Retest** - `npx vitest run src/streak.test.ts` verified empty lists, 4-loss streaks, and immediate resets on wins and draws. Correction commit `d0c4c96`.

### 3. Sentry initialized unconditionally even when VITE_SENTRY_DSN was blank

- **Original prompt** - T62.1 in [AI_PROMPTS.md](AI_PROMPTS.md) required zero console warnings in sample mode when optional DSN settings are blank.
- **AI-generated code** - Calling `Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN, ... })` unconditionally at module top level.
- **Detection** - Running `src/streak.test.ts` and local Playwright console checks verified that initializing Sentry without a DSN is unnecessary in sample mode.
- **Root cause** - Missing an early guard on empty `VITE_SENTRY_DSN` triggered SDK initialization during credential-free local runs.
- **Correction** - Return `false` immediately from `initObservability` when `dsn` is empty and guard initialization cleanly.
- **Retest** - `npx playwright test tests/streak.spec.ts` passed with zero console warnings and zero errors. Correction commit `c18f411`.
