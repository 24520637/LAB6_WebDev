import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod/v4';
import { createHw2McpHttp, createHw2McpServer } from './hw2-mcp';
import { stderrLogger } from './mcp';

const mode = z.enum(['stdio', 'http']).parse(process.argv[2] ?? 'stdio');
const root = process.cwd();

if (mode === 'stdio') {
  serveStdio(() => createHw2McpServer(root), { legacy: 'reject', onerror: stderrLogger.error });
  console.error('HW2 Web-Dev MCP server started on stdio.');
} else {
  const port = z.coerce.number().int().min(1024).max(65535).parse(process.env.LAB_MCP_PORT ?? 4319);
  const httpServer = createHw2McpHttp(root, process.env.LAB_MCP_ORIGIN);
  httpServer.listen(port, '127.0.0.1', () => {
    console.error('HW2 MCP Streamable HTTP listening on http://127.0.0.1:' + port + '/mcp');
  });
}
