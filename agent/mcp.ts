import { createServer } from 'node:http';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { z } from 'zod/v4';
import { componentPaths, readComponent, sourceSchema } from './components';
import { registerAudits } from './audit-tools';

export const protocolRevision = '2026-07-28';
const metadata = { name: 'lab6-ui-inspector', version: '1.0.0' };
const readOnly = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
export const stderrLogger = {
  debug: () => {}, info: () => {}, warn: () => {},
  error: () => console.error('MCP encountered a protocol or transport error.'),
};

export function createInspector(root: string) {
  const server = new McpServer(metadata, { logger: stderrLogger });
  server.registerTool('list_components', {
    description: 'List the Lab 6 frontend source files available for local QA.',
    inputSchema: z.strictObject({}),
    outputSchema: z.object({ paths: z.array(z.enum(componentPaths)) }),
    annotations: readOnly,
  }, () => ({
    structuredContent: { paths: [...componentPaths] },
    content: [{ type: 'text', text: componentPaths.join('\n') }],
  }));

  server.registerTool('read_component', {
    description: 'Read a listed Lab 6 component and return the SHA-256 digest of that exact source.',
    inputSchema: z.strictObject({ path: z.string().min(1).max(128) }),
    outputSchema: sourceSchema,
    annotations: readOnly,
  }, async ({ path }) => {
    try {
      const source = await readComponent(root, path);
      return { structuredContent: source, content: [{ type: 'text', text: source.path + ' (' + source.sha256 + ')' }] };
    } catch {
      return { isError: true, content: [{ type: 'text', text: 'Component is unavailable. Use a path returned by list_components.' }] };
    }
  });
  registerAudits(server, root);
  return server;
}

export function createInspectorHttp(root: string, browserOrigin?: string) {
  if (browserOrigin) {
    const url = new URL(browserOrigin);
    if (url.origin !== browserOrigin || url.protocol !== 'http:'
      || !['localhost', '127.0.0.1'].includes(url.hostname)) throw new Error('Use an exact local HTTP browser origin.');
  }
  const handle = toNodeHandler(createMcpHandler(() => createInspector(root), {
    legacy: 'reject', logger: stderrLogger,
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
