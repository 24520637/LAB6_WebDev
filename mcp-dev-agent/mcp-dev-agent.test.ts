import { createServer } from 'node:http';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport, McpServer } from '@modelcontextprotocol/server';
import { describe, expect, it } from 'vitest';
import { parseA11ySnapshot, registerWcagTool } from './tools/auditWcag';
import { assertAutonomousPermission, toolPermissionContract } from './tools/permissionContract';

describe('HW5 3-Tool MCP Dev Agent and Playwright accessibility tree contract', () => {
  it('enforces readOnlyHint and blocks autonomous execution of propose_a11y_patch', () => {
    expect(toolPermissionContract.scan_env_secrets.readOnlyHint).toBe(true);
    expect(toolPermissionContract.audit_wcag_route.readOnlyHint).toBe(true);
    expect(toolPermissionContract.propose_a11y_patch.readOnlyHint).toBe(false);
    expect(toolPermissionContract.propose_a11y_patch.toolApproval).toBe('user-approval');

    expect(() => assertAutonomousPermission('scan_env_secrets')).not.toThrow();
    expect(() => assertAutonomousPermission('audit_wcag_route')).not.toThrow();
    expect(() => assertAutonomousPermission('propose_a11y_patch', false)).toThrow('blocked from autonomous execution');
    expect(() => assertAutonomousPermission('propose_a11y_patch', true)).not.toThrow();
  });

  it('captures a real Playwright accessibility tree snapshot and detects unlabeled buttons and missing h1', async () => {
    const htmlServer = createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><html><body><button></button><input type="text" /></body></html>');
    });
    htmlServer.listen(0, '127.0.0.1');
    await once(htmlServer, 'listening');
    const url = 'http://127.0.0.1:' + (htmlServer.address() as AddressInfo).port + '/';

    const mcp = new McpServer({ name: 'hw5-mcp-dev-agent', version: '2.0.0' });
    registerWcagTool(mcp);
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: 'hw5-test-client', version: '1.0.0' });
    await Promise.all([mcp.connect(serverTransport), client.connect(clientTransport)]);

    try {
      const result = await client.callTool({ name: 'audit_wcag_route', arguments: { url } });
      expect(result.isError).toBe(true);
      const data = result.structuredContent as { violationCount: number; violations: Array<{ rule: string }> };
      expect(data.violationCount).toBe(3);
      expect(data.violations.map((v) => v.rule)).toEqual(['unlabeled-button', 'unlabeled-textbox', 'missing-h1']);
    } finally {
      await client.close();
      await mcp.close();
      await new Promise<void>((resolve, reject) => htmlServer.close((err) => err ? reject(err) : resolve()));
    }
  }, 30_000);

  it('reports zero violations for a compliant accessibility tree snapshot', () => {
    const cleanSnapshot = [
      '- heading "Himass & TanVuu" [level=1]',
      '- textbox "Description"',
      '- button "Publish evidence"',
    ].join('\n');
    expect(parseA11ySnapshot(cleanSnapshot)).toEqual([]);
  });
});
