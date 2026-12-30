import { createServer } from 'node:http';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { createTwoFilesPatch } from 'diff';
import { z } from 'zod/v4';
import { auditReportSchema } from './audit-files';
import { auditWcagButtons } from './button-audit';
import { componentPaths, readComponent } from './components';
import { checkEnvLeaks } from './env-audit';
import { stderrLogger } from './mcp';

const readOnlyAnnotations = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const mutatingAnnotations = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };

export const a11yViolationSchema = z.object({
  rule: z.string(),
  location: z.string(),
  message: z.string(),
});

export const wcagRouteResultSchema = z.object({
  url: z.string(),
  violationCount: z.number().int().nonnegative(),
  violations: z.array(a11yViolationSchema),
});

export const patchProposalSchema = z.object({
  path: z.enum(componentPaths),
  sha256: z.string(),
  diff: z.string(),
  requiresUserApproval: z.literal(true),
});

export type RouteAuditor = (url: string) => Promise<z.infer<typeof wcagRouteResultSchema>>;

export function assertLoopbackUrl(rawUrl: string): URL {
  const url = new URL(rawUrl);
  if (!['http:', 'https:'].includes(url.protocol) || !['127.0.0.1', 'localhost'].includes(url.hostname)) {
    throw new Error('Only loopback http://127.0.0.1 or http://localhost routes are permitted for local WCAG audits.');
  }
  return url;
}

export function createStaticRouteAuditor(root: string): RouteAuditor {
  return async (url: string) => {
    assertLoopbackUrl(url);
    const report = await auditWcagButtons(root);
    return {
      url,
      violationCount: report.totalFindings,
      violations: report.findings.map((finding) => ({
        rule: finding.rule,
        location: finding.path + (finding.line ? ':' + finding.line : ''),
        message: finding.message,
      })),
    };
  };
}

export function createHw2McpServer(root: string, routeAuditor: RouteAuditor = createStaticRouteAuditor(root)) {
  const server = new McpServer({ name: 'hw2-webdev-mcp-server', version: '2.0.0' }, { logger: stderrLogger });

  server.registerTool('scan_env_secrets', {
    description: 'Read-only AST and regex scanner inspecting project files for exposed API keys, unmasked tokens, or uncommitted .env configurations.',
    inputSchema: z.strictObject({}),
    outputSchema: auditReportSchema,
    annotations: readOnlyAnnotations,
  }, async () => {
    console.error('[INFO] Running scan_env_secrets across workspace...');
    try {
      const report = await checkEnvLeaks(root);
      return {
        isError: report.status !== 'clean',
        structuredContent: report,
        content: [{ type: 'text', text: JSON.stringify(report) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Scan failed: ' + (error instanceof Error ? error.message : 'unknown error') }],
      };
    }
  });

  server.registerTool('audit_wcag_route', {
    description: 'Inspects a local frontend route accessibility tree for WCAG 2.2 AA violations.',
    inputSchema: z.strictObject({ url: z.url() }),
    outputSchema: wcagRouteResultSchema,
    annotations: readOnlyAnnotations,
  }, async ({ url }) => {
    console.error('[INFO] Running audit_wcag_route on ' + url);
    try {
      const result = wcagRouteResultSchema.parse(await routeAuditor(url));
      return {
        isError: result.violationCount > 0,
        structuredContent: result,
        content: [{ type: 'text', text: JSON.stringify(result) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'WCAG route audit failed: ' + (error instanceof Error ? error.message : 'invalid URL') }],
      };
    }
  });

  server.registerTool('propose_a11y_patch', {
    description: 'Generates a unified diff patch for an allowlisted component accessibility fix. Strictly requires explicit human approval before any write.',
    inputSchema: z.strictObject({
      path: z.enum(componentPaths),
      before: z.string().min(1).max(2000),
      after: z.string().min(1).max(2000),
      reason: z.string().min(1).max(300),
    }),
    outputSchema: patchProposalSchema,
    annotations: mutatingAnnotations,
  }, async ({ path, before, after, reason }) => {
    console.error('[INFO] Generating unified a11y patch proposal for ' + path);
    try {
      const component = await readComponent(root, path);
      const first = component.source.indexOf(before);
      if (first === -1 || component.source.indexOf(before, first + 1) !== -1) {
        return {
          isError: true,
          content: [{ type: 'text', text: 'Target snippet must match exactly once in ' + path + '.' }],
        };
      }
      const nextContent = component.source.slice(0, first) + after + component.source.slice(first + before.length);
      const diff = createTwoFilesPatch(path, path, component.source, nextContent, 'original', 'proposed (' + reason + ')');
      const proposal: z.infer<typeof patchProposalSchema> = {
        path,
        sha256: component.sha256,
        diff,
        requiresUserApproval: true,
      };
      return {
        structuredContent: proposal,
        content: [{ type: 'text', text: diff }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Patch proposal failed: ' + (error instanceof Error ? error.message : 'unknown error') }],
      };
    }
  });

  return server;
}

export function createHw2McpHttp(root: string, browserOrigin?: string, routeAuditor?: RouteAuditor) {
  if (browserOrigin) {
    const parsed = new URL(browserOrigin);
    if (parsed.origin !== browserOrigin || parsed.protocol !== 'http:'
      || !['localhost', '127.0.0.1'].includes(parsed.hostname)) {
      throw new Error('Use an exact local HTTP browser origin.');
    }
  }
  const handle = toNodeHandler(createMcpHandler(() => createHw2McpServer(root, routeAuditor), {
    legacy: 'reject',
    logger: stderrLogger,
  }));
  const server = createServer({ requestTimeout: 10_000, headersTimeout: 5_000 }, (req, res) => {
    const address = server.address();
    const expectedHost = typeof address === 'object' && address ? '127.0.0.1:' + address.port : '';
    if (req.headers.host !== expectedHost || (req.headers.origin !== undefined && req.headers.origin !== browserOrigin)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    if (req.url !== '/mcp') {
      res.writeHead(404).end('Not found');
      return;
    }
    if (req.headers.origin) {
      res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, MCP-Protocol-Version, Mcp-Method, Mcp-Name');
      res.writeHead(204).end();
      return;
    }
    void handle(req, res).catch(() => {
      stderrLogger.error();
      if (res.headersSent) res.destroy();
      else res.writeHead(500).end('MCP request failed.');
    });
  });
  return server;
}
