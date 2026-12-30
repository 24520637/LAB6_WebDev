# HW6 - AI Failure Audit

## HW6 - Full-Stack CI Quality Pipeline and Sentry Observability failures

These three defects were reproduced and verified on December 31, 2026 during Homework 6 implementation on branch `HW6`.

### 1. PerformanceObserver crashed in headless jsdom environments without a guard

- **Original prompt** - T92.1 in [AI_PROMPTS.md](AI_PROMPTS.md) required adding `PerformanceObserver` Core Web Vitals telemetry in `src/lib/observability.ts`.
- **AI-generated code** - Instantiating `new PerformanceObserver(...)` without checking `typeof PerformanceObserver === 'undefined'` or catching unsupported entry types.
- **Detection** - Reviewing unit test environments showed jsdom and older browsers throw when observing `largest-contentful-paint` unguarded.
- **Root cause** - Browser-only performance observer APIs must degrade gracefully outside Chromium runtime contexts.
- **Correction** - Guard with `if (typeof PerformanceObserver === 'undefined') return () => {};`, wrap `observe()` in `try/catch`, and disconnect observers on unmount.
- **Retest** - `npx vitest run src/lib/observability.test.ts` and `npx playwright test tests/streak.spec.ts` passed with zero console errors. Correction commit `12c6ca8`.

### 2. Core Web Vitals boundary equality misclassified exact threshold values as good

- **Original prompt** - T92.1 in [AI_PROMPTS.md](AI_PROMPTS.md) specified strict upper bounds `LCP < 2500 ms`, `INP < 200 ms`, and `CLS < 0.1`.
- **AI-generated code** - Using `<=` instead of strict `<` in `evaluateWebVital` classified `2500 ms` and `0.1` as `'good'`.
- **Detection** - Boundary assertions in `src/lib/observability.test.ts` checked both `2499`/`2500`, `199`/`200`, and `0.09`/`0.1`.
- **Root cause** - Off-by-one comparison operator did not match the strict inequality contract.
- **Correction** - Use strict `metric.value < WEB_VITAL_THRESHOLDS[metric.name]` in `evaluateWebVital`.
- **Retest** - `npx vitest run src/lib/observability.test.ts` passed all six boundary assertions. Correction commit `12c6ca8`.

### 3. CI workflow omitted the workspace MCP audit step from the quality-gate job

- **Original prompt** - T92.1 in [AI_PROMPTS.md](AI_PROMPTS.md) required preserving the full local and CI security/accessibility verification chain.
- **AI-generated code** - Replacing `.github/workflows/ci.yml` with only typecheck, lint, test, and Playwright steps dropped `npm run audit:workspace` and `npm run build`.
- **Detection** - Reviewing `.github/workflows/ci.yml` against root `AGENTS.md` caught the missing build and MCP workspace audit gates.
- **Root cause** - Copying a minimal CI template without reconciling against the repository's mandatory verification pipeline weakened merge protection.
- **Correction** - Include explicit named steps for `Workspace MCP Audit` and `Production Build` inside `quality-gate`.
- **Retest** - Ran all six local pipeline steps in sequence; all exited with code 0. Correction commit `12c6ca8`.
