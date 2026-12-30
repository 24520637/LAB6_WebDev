# HW2 - Custom Web-Dev MCP Server and QA Agent work breakdown

**UIT - VNUHCM / S3T | Custom Web-Dev MCP Server & QA Agent (MCP 2026-07-28) | Branch HW2**

Branch `HW2` extends `HW1` with a 3-tool MCP v2 server (`scan_env_secrets`, `audit_wcag_route`, `propose_a11y_patch`) and a bounded `ToolLoopAgent` controller (`stopWhen: isStepCount(15)`, `toolApproval: { propose_a11y_patch: 'user-approval' }`).

## T51 - HW2 rules and planning

### T51.1 - Define HW2 MCP and agent governance plan

- **Files and work** - Update `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md` with HW2 contracts and master prompt.
- **Test and expected result** - English prose with short hyphens only, aligned with root AAIF `AGENTS.md`.

## T52 - 3-Tool MCP v2 server and bounded QA agent

### T52.1 - Implement 3-tool MCP v2 server over stdio and loopback HTTP

- **Files and work** - Add `agent/hw2-mcp.ts`, `agent/hw2-main.ts`, and npm scripts in `package.json`. Register `scan_env_secrets` (`readOnlyHint: true`), `audit_wcag_route` (`readOnlyHint: true`), and `propose_a11y_patch` (`readOnlyHint: false`, unified diff generator requiring user approval). Enforce stderr-only logging for stdio and `127.0.0.1` + `Origin` 403 checks for Streamable HTTP.
- **Test and expected result** - `npm run typecheck` and `npm test` pass stdio JSON-RPC framing and HTTP 403 origin checks.

### T52.2 - Build bounded ToolLoopAgent with 15-step cap and HITL approval

- **Files and work** - Add `agent/hw2-agent.ts`, `agent/hw2.test.ts`, and update `README.md`. Configure `ToolLoopAgent` with `stopWhen: isStepCount(15)` and `toolApproval: { propose_a11y_patch: 'user-approval' }`.
- **Test and expected result** - Vitest verifies 15-step termination, approval pause on `propose_a11y_patch`, and zero autonomous writes.

## T53 - Verification gates

### T53.1 - Run full HW2 verification pipeline

- **Files and work** - Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run audit:workspace`, and `npm run build`.
- **Test and expected result** - All gates exit 0 with zero errors or audit findings.

## T54 - HW2 AI failure audit and publication

### T54.1 - Record verified HW2 failures and push branch HW2

- **Files and work** - Append three reproduced HW2 failures with exact correction hashes to `AI_FAILURE_AUDIT.md` and push `HW2`.
- **Test and expected result** - Clean working tree and matching local and remote `HW2` refs.
