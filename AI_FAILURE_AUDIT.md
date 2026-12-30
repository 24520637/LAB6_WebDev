# HW2 - AI Failure Audit

## HW2 - Custom Web-Dev MCP Server and QA Agent failures

These three defects were reproduced and verified on December 31, 2026 during Homework 2 implementation on branch `HW2`.

### 1. Imported deprecated StdioServerTransport from the MCP v2 root package

- **Original prompt** - T52.1 in [AI_PROMPTS.md](AI_PROMPTS.md) requested an MCP v2 stdio entrypoint using `@modelcontextprotocol/server`.
- **AI-generated code** - `import { StdioServerTransport } from '@modelcontextprotocol/server';` in `agent/hw2-main.ts`.
- **Detection** - `npm run typecheck` failed with `TS2305: Module '"@modelcontextprotocol/server"' has no exported member 'StdioServerTransport'`.
- **Root cause** - The draft mixed MCP v1 transport class imports with the split v2 server package, which exposes `serveStdio` from `@modelcontextprotocol/server/stdio`.
- **Correction** - Replace the import with `import { serveStdio } from '@modelcontextprotocol/server/stdio';` and start the server via `serveStdio(() => createHw2McpServer(root), { legacy: 'reject', onerror: stderrLogger.error })`.
- **Retest** - `npm run typecheck` and `npm run lint` exited with 0 errors. Correction commit `a4ea8dd`.

### 2. Assumed non-existent audit helper names instead of existing workspace exports

- **Original prompt** - T52.1 in [AI_PROMPTS.md](AI_PROMPTS.md) requested reusing the repository's environment and JSX audit scanners inside `scan_env_secrets` and `audit_wcag_route`.
- **AI-generated code** - `import { auditEnvLeaks } from './env-audit';` and `import { auditButtonSemantics } from './button-audit';` in `agent/hw2-mcp.ts`.
- **Detection** - `npm run typecheck` failed with `TS2305` for both identifiers.
- **Root cause** - The draft guessed function names instead of checking the actual exported names in `agent/env-audit.ts` (`checkEnvLeaks`) and `agent/button-audit.ts` (`auditWcagButtons`).
- **Correction** - Import `checkEnvLeaks`, `auditWcagButtons`, and `auditReportSchema` directly from the repository modules.
- **Retest** - `npx vitest run agent/hw2.test.ts` passed `scan_env_secrets` and `audit_wcag_route` with typed `structuredContent`. Correction commit `a4ea8dd`.

### 3. Read component source from the wrong field name when generating unified diffs

- **Original prompt** - T52.1 in [AI_PROMPTS.md](AI_PROMPTS.md) required `propose_a11y_patch` to read an allowlisted component and produce a unified diff.
- **AI-generated code** - `const source = await readComponent(root, path); const first = source.content.indexOf(before);` in `agent/hw2-mcp.ts`.
- **Detection** - `npm run typecheck` reported `TS2339: Property 'content' does not exist on type '{ path: ...; sha256: string; source: string; }'`.
- **Root cause** - The draft assumed `readComponent` returned a `content` property instead of its actual `source` property defined in `agent/components.ts`.
- **Correction** - Read `component.source` and `component.sha256` when constructing the unified diff via `createTwoFilesPatch`.
- **Retest** - `npx vitest run agent/hw2.test.ts` verified unified diff generation and `requiresUserApproval: true` alongside the 15-step `ToolLoopAgent` cap in `e302a65`. Correction commit `a4ea8dd`.
