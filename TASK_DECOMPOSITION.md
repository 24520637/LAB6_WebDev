# HW5 - 3-Tool MCP Dev Agent and Playwright QA Contract work breakdown

**UIT - VNUHCM / S3T | Playwright Accessibility Tree Snapshot Agent | Branch HW5**

## T81 - HW5 rules and planning

### T81.1 - Define HW5 Playwright MCP tool and 3-tool permission contract plan

- **Files and work** - Update `PROJECT_RULES.md`, `TASK_DECOMPOSITION.md`, and `AI_PROMPTS.md`.
- **Test and expected result** - English prose with short hyphens only.

## T82 - Playwright WCAG tool and 3-tool permission contract

### T82.1 - Implement registerWcagTool with Playwright ariaSnapshot and permission contract

- **Files and work** - Add `mcp-dev-agent/tools/auditWcag.ts`, `mcp-dev-agent/tools/permissionContract.ts`, `mcp-dev-agent/mcp-dev-agent.test.ts`, and update `README.md`.
- **Test and expected result** - `npx vitest run mcp-dev-agent/mcp-dev-agent.test.ts` launches a local HTTP fixture, runs headless Playwright via `audit_wcag_route`, detects unlabeled button and missing heading violations in `structuredContent`, and blocks autonomous `propose_a11y_patch` execution.

## T83 - HW5 verification and audit

### T83.1 - Record verified HW5 failures and push branch HW5

- **Files and work** - Append three reproduced HW5 failures with exact commit hashes to `AI_FAILURE_AUDIT.md` and push `HW5`.
- **Test and expected result** - Clean working tree and matching local and remote `HW5` heads.
