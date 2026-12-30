import type { McpServer } from '@modelcontextprotocol/server';
import { chromium } from '@playwright/test';
import { z } from 'zod/v4';
import { assertLoopbackUrl } from '../../agent/hw2-mcp';
import { toolPermissionContract } from './permissionContract';

export interface A11yViolation {
  rule: 'unlabeled-button' | 'missing-h1' | 'unlabeled-textbox';
  detail: string;
}

export function parseA11ySnapshot(ariaSnapshot: string): A11yViolation[] {
  const violations: A11yViolation[] = [];
  const lines = ariaSnapshot.split(/\r?\n/).map((line) => line.trim());

  let hasH1 = false;
  for (const line of lines) {
    if (/^-\s+heading\s+"[^"]+"\s+\[level=1\]/.test(line)) {
      hasH1 = true;
    }
    if (/^-\s+button(?:\s+\[[^\]]+\])*$/.test(line) || /^-\s+button\s+""/.test(line)) {
      violations.push({
        rule: 'unlabeled-button',
        detail: 'Detected a button without an accessible name in the accessibility tree.',
      });
    }
    if (/^-\s+textbox(?:\s+\[[^\]]+\])*$/.test(line) || /^-\s+textbox\s+""/.test(line)) {
      violations.push({
        rule: 'unlabeled-textbox',
        detail: 'Detected a textbox without an accessible label in the accessibility tree.',
      });
    }
  }

  if (!hasH1) {
    violations.push({
      rule: 'missing-h1',
      detail: 'Page accessibility tree is missing a level-1 heading.',
    });
  }
  return violations;
}

export function registerWcagTool(server: McpServer) {
  const policy = toolPermissionContract.audit_wcag_route;
  server.registerTool('audit_wcag_route', {
    description: 'Inspects DOM accessibility tree snapshot for unlabeled buttons, missing labels, and broken headings.',
    inputSchema: z.strictObject({ url: z.url() }),
    outputSchema: z.object({
      violationCount: z.number().int().nonnegative(),
      violations: z.array(z.object({
        rule: z.enum(['unlabeled-button', 'missing-h1', 'unlabeled-textbox']),
        detail: z.string(),
      })),
    }),
    annotations: { readOnlyHint: policy.readOnlyHint, destructiveHint: false, openWorldHint: false },
  }, async ({ url }) => {
    try {
      assertLoopbackUrl(url);
      const browser = await chromium.launch({ headless: true });
      try {
        const page = await browser.newPage();
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        const snapshot = await page.locator('body').ariaSnapshot();
        const violations = parseA11ySnapshot(snapshot);
        return {
          isError: violations.length > 0,
          content: [{ type: 'text', text: JSON.stringify(violations) }],
          structuredContent: { violationCount: violations.length, violations },
        };
      } finally {
        await browser.close();
      }
    } catch (error) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'Playwright WCAG audit failed: ' + (error instanceof Error ? error.message : 'unknown error') }],
      };
    }
  });
}
