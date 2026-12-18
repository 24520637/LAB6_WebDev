import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { afterEach, expect, it } from 'vitest';
import { createInspectorHttp, protocolRevision } from './mcp';

const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

function inspectorClient() {
  const client = new Client({ name: 'lab6-test', version: '1.0.0' }, {
    versionNegotiation: { mode: { pin: protocolRevision } },
  });
  cleanups.push(() => client.close());
  return client;
}

it('negotiates MCP 2026-07-28 over stdio and returns structured component data', async () => {
  const client = inspectorClient();
  const transport = new StdioClientTransport({
    command: process.execPath, args: ['--import', 'tsx', 'agent/mcp-main.ts', 'stdio'], stderr: 'pipe',
  });
  let diagnostics = '';
  transport.stderr?.on('data', (part) => { diagnostics += String(part); });
  await client.connect(transport, { timeout: 3_000 });
  expect(client.getProtocolEra()).toBe('modern');
  expect(client.getDiscoverResult()).toBeDefined();
  const tools = (await client.listTools({}, { timeout: 3_000 })).tools;
  expect(tools.map(({ name }) => name)).toEqual(['list_components', 'read_component']);
  expect(tools[1]?.outputSchema).toMatchObject({ type: 'object' });
  const reply = await client.callTool({ name: 'read_component', arguments: { path: 'src/App.tsx' } }, { timeout: 3_000 });
  expect(reply.structuredContent).toMatchObject({ path: 'src/App.tsx', sha256: expect.stringMatching(/^[a-f0-9]{64}$/),
    source: expect.stringContaining('EvidenceUploadForm') });
  expect(diagnostics).toContain('started on stdio');
}, 12_000);

it('rejects mismatched Origin and supports modern HTTP tool recovery', async () => {
  const server = createInspectorHttp(process.cwd(), 'http://localhost:5173');
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  cleanups.push(() => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const url = new URL('http://127.0.0.1:' + (server.address() as AddressInfo).port + '/mcp');
  const invalid = await fetch(url, { method: 'POST', headers: { Origin: 'http://localhost:6299' } });
  expect(invalid.status).toBe(403);
  await invalid.text();
  const client = inspectorClient();
  await client.connect(new StreamableHTTPClientTransport(url, { requestInit: { headers: { Origin: 'http://localhost:5173' } } }));
  expect(client.getProtocolEra()).toBe('modern');
  const invalidPath = await client.callTool({ name: 'read_component', arguments: { path: 'unknown.tsx' } });
  expect(invalidPath).toMatchObject({ isError: true, content: [{ type: 'text', text: expect.stringContaining('unavailable') }] });
  const invalidType = await client.callTool({ name: 'read_component', arguments: { path: 42 } });
  expect(invalidType).toMatchObject({ isError: true });
  const reply = await client.callTool({ name: 'list_components', arguments: {} });
  expect(reply.structuredContent).toMatchObject({ paths: expect.arrayContaining(['src/AuthDialog.tsx']) });
});
