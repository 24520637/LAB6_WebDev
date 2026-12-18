import { mcpToTool } from '@google/genai';
import type { Client } from '@modelcontextprotocol/client';
import { callTool } from './mcp-client';

const readTools = new Set(['list_components', 'read_component']);

export function nativeReadOnlyTools(client: Client) {
  return mcpToTool({
    async listTools() {
      const { tools } = await client.listTools({}, { timeout: 5_000 });
      return { tools: tools.filter(({ name }) => readTools.has(name)) };
    },
    async callTool({ name, arguments: args }: { name: string; arguments?: Record<string, unknown> }) {
      if (!readTools.has(name)) throw new Error('Only component inspection is enabled.');
      return callTool(client, name, args, 5_000);
    },
  });
}
