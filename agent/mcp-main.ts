import { createInspector, createInspectorHttp, stderrLogger } from './mcp';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod/v4';

const transport = z.enum(['stdio', 'http']).parse(process.argv[2] ?? 'stdio');
const root = process.cwd();
if (transport === 'stdio') {
  serveStdio(() => createInspector(root), { legacy: 'reject', onerror: stderrLogger.error });
  console.error('Lab 6 UI inspector started on stdio.');
} else {
  const port = z.coerce.number().int().min(1024).max(65535).parse(process.env.LAB_MCP_PORT ?? 4318);
  const server = createInspectorHttp(root, process.env.LAB_MCP_ORIGIN);
  server.listen(port, '127.0.0.1', () => console.error('Lab 6 UI inspector listening on http://127.0.0.1:' + port + '/mcp'));
}
