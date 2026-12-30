import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { MockLanguageModelV3 } from 'ai/test';
import { describe, expect, it, vi } from 'vitest';
import { createHw2QaAgent, hw2MaxSteps, hw2ToolApproval } from './hw2-agent';
import { createHw2McpHttp, createHw2McpServer } from './hw2-mcp';

describe('HW2 custom Web-Dev MCP server and bounded QA agent', () => {
  it('registers all three typed MCP tools and returns structuredContent and unified diffs', async () => {
    const server = createHw2McpServer(process.cwd());
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: 'hw2-test-client', version: '1.0.0' });
    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    try {
      const listed = await client.listTools();
      const names = listed.tools.map((entry) => entry.name);
      expect(names).toEqual(['scan_env_secrets', 'audit_wcag_route', 'propose_a11y_patch']);
      expect(listed.tools.find((t) => t.name === 'scan_env_secrets')?.annotations?.readOnlyHint).toBe(true);
      expect(listed.tools.find((t) => t.name === 'audit_wcag_route')?.annotations?.readOnlyHint).toBe(true);
      expect(listed.tools.find((t) => t.name === 'propose_a11y_patch')?.annotations?.readOnlyHint).toBe(false);

      const envScan = await client.callTool({ name: 'scan_env_secrets', arguments: {} });
      expect(envScan.isError).toBe(false);
      expect(envScan.structuredContent).toMatchObject({ status: 'clean', totalFindings: 0 });

      const wcagScan = await client.callTool({ name: 'audit_wcag_route', arguments: { url: 'http://127.0.0.1:4187/' } });
      expect(wcagScan.isError).toBe(false);
      expect(wcagScan.structuredContent).toMatchObject({ violationCount: 0, violations: [] });

      const badUrl = await client.callTool({ name: 'audit_wcag_route', arguments: { url: 'https://example.com/' } });
      expect(badUrl.isError).toBe(true);

      const proposal = await client.callTool({
        name: 'propose_a11y_patch',
        arguments: {
          path: 'src/ImageUpload.tsx',
          before: 'Evidence upload progress',
          after: 'Direct evidence upload progress',
          reason: 'Clarify accessible progress label',
        },
      });
      expect(proposal.isError).toBeFalsy();
      expect(proposal.structuredContent).toMatchObject({
        path: 'src/ImageUpload.tsx',
        requiresUserApproval: true,
      });
      expect(String((proposal.structuredContent as { diff: string }).diff)).toContain('+      <progress aria-label="Direct evidence upload progress"');
    } finally {
      await client.close();
      await server.close();
    }
  });

  it('binds Streamable HTTP to 127.0.0.1 and rejects mismatched Origin with HTTP 403', async () => {
    const httpServer = createHw2McpHttp(process.cwd(), 'http://127.0.0.1:4187');
    httpServer.listen(0, '127.0.0.1');
    await once(httpServer, 'listening');
    const port = (httpServer.address() as AddressInfo).port;
    try {
      const rejected = await fetch('http://127.0.0.1:' + port + '/mcp', {
        method: 'POST',
        headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
        body: '{}',
      });
      expect(rejected.status).toBe(403);
    } finally {
      await new Promise<void>((resolve, reject) => httpServer.close((err) => err ? reject(err) : resolve()));
    }
  });

  it('caps ToolLoopAgent at 15 steps and pauses propose_a11y_patch for user approval', async () => {
    expect(hw2MaxSteps).toBe(15);
    expect(hw2ToolApproval).toEqual({ propose_a11y_patch: 'user-approval' });

    const scanEnvSecrets = vi.fn(async () => ({ status: 'clean', totalFindings: 0 }));
    const auditWcagRoute = vi.fn(async () => ({ url: 'http://127.0.0.1:4187/', violationCount: 1, violations: [] }));
    const proposeA11yPatch = vi.fn(async () => ({ diff: '--- a\n+++ b', requiresUserApproval: true }));

    let calls = 0;
    const loopingModel = new MockLanguageModelV3({
      doGenerate: async () => {
        calls += 1;
        return {
          content: [{ type: 'tool-call', toolCallId: 'call-' + calls, toolName: 'scan_env_secrets', input: '{}' }],
          finishReason: { unified: 'tool-calls', raw: 'tool_calls' },
          usage: {
            inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
            outputTokens: { total: 10, text: 10, reasoning: 0 },
          },
          warnings: [],
        };
      },
    });
    const boundedAgent = createHw2QaAgent(loopingModel, { scanEnvSecrets, auditWcagRoute, proposeA11yPatch });
    const boundedResult = await boundedAgent.generate({ prompt: 'Keep scanning.' });
    expect(boundedResult.steps).toHaveLength(15);
    expect(scanEnvSecrets).toHaveBeenCalledTimes(15);

    const approvalModel = new MockLanguageModelV3({
      doGenerate: async () => ({
        content: [{
          type: 'tool-call',
          toolCallId: 'patch-1',
          toolName: 'propose_a11y_patch',
          input: JSON.stringify({
            path: 'src/ImageUpload.tsx',
            before: 'Evidence upload progress',
            after: 'Direct evidence upload progress',
            reason: 'Clarify label',
          }),
        }],
        finishReason: { unified: 'tool-calls', raw: 'tool_calls' },
        usage: {
          inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
          outputTokens: { total: 10, text: 10, reasoning: 0 },
        },
        warnings: [],
      }),
    });
    const approvalAgent = createHw2QaAgent(approvalModel, { scanEnvSecrets, auditWcagRoute, proposeA11yPatch });
    const approvalResult = await approvalAgent.generate({ prompt: 'Propose an accessibility fix.' });
    expect(proposeA11yPatch).not.toHaveBeenCalled();
    expect(approvalResult.content.some((part) => part.type === 'tool-approval-request')).toBe(true);
  });
});
