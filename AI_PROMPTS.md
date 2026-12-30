# HW3 - AI Prompt Record

## HW3 master prompt - Generate the Homework 3 WBS

> Read `AGENTS.md`, `PROJECT_RULES.md`, `src/App.tsx`, `src/main.tsx`, and `.github/workflows/ci.yml` in this repository. Extend `TASK_DECOMPOSITION.md` with work packages `T61` through `T64` for Homework 3 (Man Dan FC Streak Tracker, CI/CD and Sentry Observability) on branch `HW3`. Write in English with short hyphens (`-`) only.
>
> Cover:
> 1. **T61 - HW3 rules and planning.** Document Man Dan FC tracker, Sentry RUM, and CI requirements in `PROJECT_RULES.md` and `TASK_DECOMPOSITION.md`.
> 2. **T62 - Sentry RUM and Man Dan FC Crisis Tracker.** Instrument `@sentry/react` with `browserTracingIntegration()` and Core Web Vitals (`LCP`, `INP`, `CLS`), build the Zod-validated Man Dan FC consecutive losing-streak counter, 2nd-from-bottom standings delta table, and post-match fan reaction stories, plus Vitest streak-edge regression tests and headless Playwright E2E tests.
> 3. **T63 - Verification and Lighthouse.** Run the full CI pipeline and verify Lighthouse accessibility >= 95.
> 4. **T64 - AI failure audit and publication.** Record at least three verified HW3 failures with exact commit hashes in `AI_FAILURE_AUDIT.md` and push `HW3`.

## HW3 subtask execution prompts

### T61.1 - Define HW3 tracker, CI and observability plan

> **Prerequisites and files** - `HW1` baseline. Edit `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md`.
>
> **Implementation** - Record the Man Dan FC Crisis Tracker, `@sentry/react` telemetry, and CI/CD requirements in `PROJECT_RULES.md` and `TASK_DECOMPOSITION.md`.
>
> **Verification** - Confirm English prose and short hyphens only.

### T62.1 - Instrument Sentry RUM and Core Web Vitals

> **Prerequisites and files** - T61.1. Edit `package.json`, `package-lock.json`, `.env.example`, `src/main.tsx`, and add `src/lib/observability.ts`.
>
> **Implementation** - Install `@sentry/react` and implement `initObservability` (using `Sentry.browserTracingIntegration()` when `VITE_SENTRY_DSN` is set) and `trackCoreWebVitals` (calling `Sentry.setMeasurement` with `millisecond` for LCP/INP and `none` for CLS).
>
> **Verification** - Run `npm run typecheck` and unit tests confirming `Sentry.init` is skipped when DSN is blank and called with tracing when configured.
