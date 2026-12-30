# HW3 - Man Dan FC Streak Tracker, CI/CD and Observability work breakdown

**UIT - VNUHCM / S3T | Man Dan FC Crisis & Table Tracker + Sentry RUM | Branch HW3**

## T61 - HW3 rules and planning

### T61.1 - Define HW3 tracker, CI and observability plan

- **Files and work** - Update `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md`.
- **Test and expected result** - Clear English WBS with short hyphens only.

## T62 - Sentry RUM and Man Dan FC Crisis Tracker

### T62.1 - Instrument Sentry RUM and Core Web Vitals

- **Files and work** - Add `@sentry/react`, `src/lib/observability.ts`, `VITE_SENTRY_DSN` in `.env.example`, and initialize observability in `src/main.tsx`.
- **Test and expected result** - `npm run typecheck` passes and unit tests verify `trackCoreWebVitals` calls `Sentry.setMeasurement`.

### T62.2 - Build Man Dan FC streak counter, standings delta and E2E regressions

- **Files and work** - Add `src/streak.ts`, `src/ManDanTracker.tsx`, `src/streak.test.ts`, `tests/streak.spec.ts`, and wire into `src/App.tsx`, `src/styles.css`, and `README.md`.
- **Test and expected result** - Vitest verifies streak-edge regressions (empty history, draw/win reset, 2nd-from-bottom delta) and Playwright verifies WCAG 2.2 AA and zero console warnings.

## T63 - CI verification and Lighthouse

### T63.1 - Execute full verification pipeline and Lighthouse audit

- **Files and work** - Run `typecheck`, `lint`, `vitest`, `audit:workspace`, `build`, `playwright test`, and Lighthouse.
- **Test and expected result** - All checks pass with Lighthouse accessibility >= 95.

## T64 - HW3 AI failure audit and publication

### T64.1 - Record verified HW3 failures and push branch HW3

- **Files and work** - Append three reproduced HW3 failures with exact commit hashes to `AI_FAILURE_AUDIT.md` and push `HW3`.
- **Test and expected result** - Clean working tree and matching local and remote `HW3` heads.
