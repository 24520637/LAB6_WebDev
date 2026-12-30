# HW5 - AI Prompt Record

## HW5 master prompt - Generate the Homework 5 WBS

> Read `AGENTS.md`, `PROJECT_RULES.md`, `agent/hw2-mcp.ts`, and `agent/hw2-agent.ts` in this repository. Extend `TASK_DECOMPOSITION.md` with work packages `T81` through `T83` for Homework 5 (3-Tool MCP Dev Agent and Playwright Accessibility Tree Snapshot QA) on branch `HW5`. Write in English with short hyphens (`-`) only.
>
> Cover:
> 1. **T81 - HW5 rules and planning.** Document the Playwright accessibility snapshot tool and 3-tool permission contract in `PROJECT_RULES.md` and `TASK_DECOMPOSITION.md`.
> 2. **T82 - Playwright WCAG tool and permission contract.** Add `mcp-dev-agent/tools/auditWcag.ts` (`registerWcagTool` + `parseA11ySnapshot` using headless Playwright `ariaSnapshot()`) and `mcp-dev-agent/tools/permissionContract.ts` enforcing `readOnlyHint: true` for `scan_env_secrets` and `audit_wcag_route`, and `readOnlyHint: false` + blocked autonomous execution for `propose_a11y_patch`. Verify with Vitest against a real local HTML fixture.
> 3. **T83 - Verification and AI failure audit.** Run `typecheck`, `lint`, `vitest`, and `audit:workspace`, record three verified HW5 failures in `AI_FAILURE_AUDIT.md`, and push `HW5`.

## HW5 subtask execution prompts

### T81.1 - Define HW5 Playwright MCP tool and 3-tool permission contract plan

> **Prerequisites and files** - `HW2` baseline. Edit `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md`.
>
> **Implementation** - Record HW5 rules, WBS, and master prompt in English with short hyphens only.
>
> **Verification** - Confirm English prose and short hyphens only.

### T82.1 - Implement registerWcagTool with Playwright ariaSnapshot and permission contract

> **Prerequisites and files** - T81.1. Add `mcp-dev-agent/tools/auditWcag.ts`, `mcp-dev-agent/tools/permissionContract.ts`, `mcp-dev-agent/mcp-dev-agent.test.ts`, and update `tsconfig.json`, `vite.config.ts`, and `README.md`.
>
> **Implementation** - Register `audit_wcag_route` with headless Playwright `ariaSnapshot()` restricted to loopback URLs and enforce the 3-tool `readOnlyHint` and `user-approval` permission contract in `permissionContract.ts`.
>
> **Verification** - Run `npm run typecheck`, `npm run lint`, `npx vitest run mcp-dev-agent/mcp-dev-agent.test.ts`, and `npm run audit:workspace`.

### T83.1 - Record verified HW5 failures and push branch HW5

> **Prerequisites and files** - T82.1. Update `AI_FAILURE_AUDIT.md` in the final commit.
>
> **Implementation** - Record three verified HW5 failures with exact correction hashes in `AI_FAILURE_AUDIT.md` and push `HW5`.
>
> **Verification** - Run `git status -sb` and `git ls-remote origin HW5`.
