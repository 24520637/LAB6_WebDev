# HW5 - AI Failure Audit

## HW5 - 3-Tool MCP Dev Agent and Playwright QA failures

These three defects were reproduced and verified on December 31, 2026 during Homework 5 implementation on branch `HW5`.

### 1. Vitest config excluded the new mcp-dev-agent test directory

- **Original prompt** - T82.1 in [AI_PROMPTS.md](AI_PROMPTS.md) requested Vitest coverage in `mcp-dev-agent/mcp-dev-agent.test.ts`.
- **AI-generated code** - Added `mcp-dev-agent/mcp-dev-agent.test.ts` without extending `test.include` in `vite.config.ts`.
- **Detection** - Running `npx vitest run mcp-dev-agent/mcp-dev-agent.test.ts` exited with code 1 and reported `No test files found`.
- **Root cause** - `vite.config.ts` explicitly listed `src`, `server`, and `agent` test globs and silently skipped new top-level directories.
- **Correction** - Add `'mcp-dev-agent/**/*.test.ts'` to `test.include` in `vite.config.ts`.
- **Retest** - `npx vitest run mcp-dev-agent/mcp-dev-agent.test.ts` discovered and passed all 3 tests. Correction commit `5825537`.

### 2. TypeScript include list omitted mcp-dev-agent from strict typecheck

- **Original prompt** - T82.1 in [AI_PROMPTS.md](AI_PROMPTS.md) required strict TypeScript checking across the new MCP dev agent directory.
- **AI-generated code** - Creating files under `mcp-dev-agent/` without updating `tsconfig.json` left the directory unchecked by `tsc --noEmit`.
- **Detection** - Inspecting `tsconfig.json` showed an explicit `include` array lacking `"mcp-dev-agent"`.
- **Root cause** - Strict typecheck only validates folders enumerated in `tsconfig.json`.
- **Correction** - Add `"mcp-dev-agent"` to `tsconfig.json` `include`.
- **Retest** - `npm run typecheck` validated `mcp-dev-agent/` with 0 errors. Correction commit `5825537`.

### 3. Legacy page.accessibility.snapshot() replaced with modern Playwright ariaSnapshot()

- **Original prompt** - T82.1 in [AI_PROMPTS.md](AI_PROMPTS.md) required inspecting the live DOM accessibility tree with Playwright 1.66+.
- **AI-generated code** - Calling deprecated `page.accessibility.snapshot()` fails under modern Playwright typings in strict mode.
- **Detection** - Verified against installed `@playwright/test` 1.66 API surface before wiring `registerWcagTool`.
- **Root cause** - Older Playwright tutorials reference the removed `page.accessibility` namespace instead of locator ARIA snapshots.
- **Correction** - Use `await page.locator('body').ariaSnapshot()` and parse ARIA tree lines in `parseA11ySnapshot`.
- **Retest** - Real headless Chromium test detected `unlabeled-button`, `unlabeled-textbox`, and `missing-h1` in 908 ms. Correction commit `5825537`.
