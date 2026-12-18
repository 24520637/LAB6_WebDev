import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { resolve } from 'node:path';
import { protocolRevision } from './mcp';

const clientInfo = { name: 'lab6-local-qa', version: '1.0.0' };
export const modernClient = () => new Client(clientInfo, { versionNegotiation: { mode: { pin: protocolRevision } } });

export async function connectHttpInspector(endpoint: string) {
  const url = new URL(endpoint);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port || url.pathname !== '/mcp'
    || url.search || url.hash || url.username || url.password) throw new Error('Use a loopback /mcp endpoint.');
  const client = modernClient();
  try {
    await client.connect(new StreamableHTTPClientTransport(url, { redirectPolicy: 'same-origin',
      requestInit: { redirect: 'error' } }), { timeout: 5_000 });
    return client;
  } catch (error) {
    await client.close();
    throw error;
  }
}

export async function connectProcess(client: Client, parameters: ConstructorParameters<typeof StdioClientTransport>[0]) {
  const transport = new StdioClientTransport({ ...parameters, stderr: 'pipe' });
  transport.stderr?.on('data', () => {});
  try {
    await client.connect(transport, { timeout: 8_000 });
    return client;
  } catch (error) {
    await client.close();
    throw error;
  }
}

export function connectStdioInspector(root: string) {
  return connectProcess(modernClient(), { command: process.execPath,
    cwd: root, args: ['--import', 'tsx', resolve(root, 'agent/mcp-main.ts'), 'stdio'] });
}

export async function callTool(client: Client, name: string, args: Record<string, unknown> = {}, timeout = 15_000) {
  return client.callTool({ name, arguments: args }, { timeout });
}
