# HW6 - AI Prompt Record

## HW6 master prompt - Generate the Homework 6 WBS

> Read `AGENTS.md`, `PROJECT_RULES.md`, `.github/workflows/ci.yml`, `src/lib/observability.ts`, and `src/ManDanTracker.tsx` in this repository. Extend `TASK_DECOMPOSITION.md` with work packages `T91` through `T93` for Homework 6 (Full-Stack CI Quality Pipeline and Sentry Core Web Vitals Observability) on branch `HW6`. Write in English with short hyphens (`-`) only.
>
> Cover:
> 1. **T91 - HW6 rules and planning.** Document the Full-Stack CI Quality Pipeline and Core Web Vitals threshold contract in `PROJECT_RULES.md` and `TASK_DECOMPOSITION.md`.
> 2. **T92 - CI Quality Pipeline and Core Web Vitals telemetry.** Update `.github/workflows/ci.yml` with explicit named quality gate steps, add `WEB_VITAL_THRESHOLDS`, `evaluateWebVital`, and `observeCoreWebVitals` in `src/lib/observability.ts` with unit tests in `src/lib/observability.test.ts`, and render live telemetry targets in `src/ManDanTracker.tsx`.
> 3. **T93 - Verification and AI failure audit.** Run all CI checks + Lighthouse >= 95, record three verified HW6 failures in `AI_FAILURE_AUDIT.md`, and push `HW6`.

## HW6 subtask execution prompts

### T91.1 - Define HW6 CI quality gate and Core Web Vitals telemetry plan

> **Prerequisites and files** - `HW3` baseline. Edit `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md`.
>
> **Implementation** - Record HW6 rules, WBS, and master prompt in English with short hyphens only.
>
> **Verification** - Confirm English prose and short hyphens only.

### T92.1 - Upgrade GitHub Actions CI pipeline and Core Web Vitals telemetry

> **Prerequisites and files** - T91.1. Edit `.github/workflows/ci.yml`, `src/lib/observability.ts`, `src/ManDanTracker.tsx`, `src/styles.css`, `README.md`, and add `src/lib/observability.test.ts`.
>
> **Implementation** - Update `.github/workflows/ci.yml` to run the named Full-Stack CI Quality Pipeline (`TypeScript Strict Check`, `Linter Check`, `Unit & Integration Tests`, `Workspace MCP Audit`, `Production Build`, `End-to-End Tests`). Add `WEB_VITAL_THRESHOLDS`, `evaluateWebVital`, and `observeCoreWebVitals` in `src/lib/observability.ts`, render live Core Web Vitals telemetry in `ManDanTracker`, and add unit tests in `src/lib/observability.test.ts`.
>
> **Verification** - Run `npm run typecheck`, `npm run lint`, `npx vitest run src/lib/observability.test.ts src/streak.test.ts`, `npm run audit:workspace`, `npm run build`, and `npx playwright test tests/streak.spec.ts`.

### T93.1 - Record verified HW6 failures and push branch HW6

> **Prerequisites and files** - T92.1. Update `AI_FAILURE_AUDIT.md` in the final commit.
>
> **Implementation** - Record three verified HW6 failures with exact correction hashes in `AI_FAILURE_AUDIT.md` and push `HW6`.
>
> **Verification** - Run `git status -sb` and `git ls-remote origin HW6`.
