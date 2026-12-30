# HW6 - Full-Stack CI Quality Pipeline and Sentry Observability work breakdown

**UIT - VNUHCM / S3T | GitHub Actions CI & Core Web Vitals Telemetry | Branch HW6**

## T91 - HW6 rules and planning

### T91.1 - Define HW6 CI quality gate and Core Web Vitals telemetry plan

- **Files and work** - Update `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md`.
- **Test and expected result** - English prose with short hyphens only.

## T92 - CI Quality Pipeline and Core Web Vitals instrumentation

### T92.1 - Upgrade GitHub Actions CI pipeline and Core Web Vitals telemetry

- **Files and work** - Update `.github/workflows/ci.yml`, `src/lib/observability.ts`, `src/ManDanTracker.tsx`, `src/styles.css`, `README.md`, and add `src/lib/observability.test.ts`.
- **Test and expected result** - Vitest verifies Core Web Vitals threshold boundaries (`LCP < 2500`, `INP < 200`, `CLS < 0.1`), Playwright passes streak-edge E2E assertions with zero console errors, and Lighthouse achieves accessibility >= 95.

## T93 - HW6 verification and audit

### T93.1 - Record verified HW6 failures and push branch HW6

- **Files and work** - Append three reproduced HW6 failures with exact commit hashes to `AI_FAILURE_AUDIT.md` and push `HW6`.
- **Test and expected result** - Clean working tree and matching local and remote `HW6` heads.
