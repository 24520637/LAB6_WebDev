# HW2 - AI Prompt Record

## HW2 master prompt - Generate the Homework 2 WBS

> Read `AGENTS.md`, `PROJECT_RULES.md`, `agent/mcp.ts`, `agent/audit-tools.ts`, `agent/qa-agent.ts`, and `agent/repair.ts` in this repository. Extend `TASK_DECOMPOSITION.md` with work packages `T51` through `T54` for Homework 2 (Custom Web-Dev MCP Server and QA Agent targeting MCP `2026-07-28`) on branch `HW2`. Write in English with short hyphens (`-`) only in prose.
>
> Cover these deliverables:
> 1. **T51 - HW2 rules and planning.** Add Homework 2 requirements to `PROJECT_RULES.md` and the WBS to `TASK_DECOMPOSITION.md`.
> 2. **T52 - 3-Tool MCP v2 server and bounded QA agent.** Register `scan_env_secrets` (`readOnlyHint: true`), `audit_wcag_route` (`readOnlyHint: true` Playwright accessibility audit), and `propose_a11y_patch` (`readOnlyHint: false` unified diff generator) using `@modelcontextprotocol/server` and `zod/v4`. Bind Streamable HTTP to `127.0.0.1` with strict `Origin` 403 validation, keep stdio logs on `stderr`, and build a `ToolLoopAgent` with `stopWhen: isStepCount(15)` and `toolApproval: { propose_a11y_patch: 'user-approval' }`.
> 3. **T53 - Verification gates.** Run `typecheck`, `lint`, `vitest`, `audit:workspace`, and `build`.
> 4. **T54 - AI failure audit and publication.** Record at least three verified HW2 failures with exact commit hashes in `AI_FAILURE_AUDIT.md` and push `HW2`.

## HW2 subtask execution prompts

### T51.1 - Define HW2 MCP and agent governance plan

> **Prerequisites and files** - `HW1` baseline. Edit `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md`.
>
> **Implementation** - Document the 3-tool MCP v2 server contract, 15-step `ToolLoopAgent` bound, HITL `propose_a11y_patch` gate, and transport security rules in `PROJECT_RULES.md` and `TASK_DECOMPOSITION.md`. Record the HW2 master WBS prompt in `AI_PROMPTS.md`.
>
> **Verification** - Confirm English prose, short hyphens only, and alignment with root `AGENTS.md`.

### T52.1 - Implement 3-tool MCP v2 server over stdio and loopback HTTP

> **Prerequisites and files** - T51.1. Add `agent/hw2-mcp.ts`, `agent/hw2-main.ts`, and update `package.json`.
>
> **Implementation** - Use `@modelcontextprotocol/server`, `@modelcontextprotocol/server/stdio` (`serveStdio`), and `zod/v4` to register `scan_env_secrets` (`readOnlyHint: true`), `audit_wcag_route` (`readOnlyHint: true`, restricted to loopback URLs), and `propose_a11y_patch` (`readOnlyHint: false`, unified diff generator with `requiresUserApproval: true`). Route all diagnostics to `console.error` and enforce `127.0.0.1` binding plus `Origin` 403 checks in Streamable HTTP.
>
> **Verification** - Run `npm run typecheck` and `npm run lint`. Confirm all three tools expose strict schemas and `structuredContent`.

### T52.2 - Build bounded ToolLoopAgent with 15-step cap and HITL approval

> **Prerequisites and files** - T52.1. Add `agent/hw2-agent.ts`, `agent/hw2.test.ts`, and update `README.md`.
>
> **Implementation** - Build `createHw2QaAgent` using `ToolLoopAgent` from `ai` with `stopWhen: isStepCount(15)` and `toolApproval: { propose_a11y_patch: 'user-approval' }`. Cover all three MCP tools, Streamable HTTP 403 origin rejection, 15-step termination, and HITL approval pause in `agent/hw2.test.ts`.
>
> **Verification** - Run `npx vitest run agent/hw2.test.ts` and `npm run audit:workspace`. Confirm all assertions pass with zero audit findings.

### T53.1 - Run full HW2 verification pipeline

> **Prerequisites and files** - T52.2. Repository root.
>
> **Implementation** - Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run audit:workspace`, and `npm run build`.
>
> **Verification** - Confirm every gate exits with status 0.

### T54.1 - Record verified HW2 failures and push branch HW2

> **Prerequisites and files** - T53.1. Update `AI_FAILURE_AUDIT.md` in the final commit.
>
> **Implementation** - Record the three reproduced HW2 TypeScript and MCP v2 defects with original prompts, excerpts, root causes, fixes, retests, and exact correction commit hashes, then push `HW2`.
>
> **Verification** - Run `git status -sb` and `git ls-remote origin HW2`.
