import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod/v4';
import { auditReportSchema, type AuditReport } from './audit-files';
import { auditWcagButtons } from './button-audit';
import { checkEnvLeaks } from './env-audit';

export const auditNames = ['check_env_leaks', 'audit_wcag_buttons'] as const;

export function registerAudits(server: McpServer, root: string) {
  const audits = [
    [auditNames[0], 'Inspect Git environment-file hygiene and credential-like literals without returning values.', checkEnvLeaks],
    [auditNames[1], 'Inspect local React JSX for native actions, accessible names, and pressed-state errors.', auditWcagButtons],
  ] as const;
  for (const [name, description, scan] of audits) {
    server.registerTool(name, {
      description, inputSchema: z.strictObject({}), outputSchema: auditReportSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    }, async () => {
      let report: AuditReport;
      try {
        report = await scan(root);
      } catch {
        report = { status: 'incomplete', scannedFiles: 0, totalFindings: 0, findings: [] };
      }
      const text = report.status === 'incomplete'
        ? 'Audit could not complete within its repository and file-read bounds.'
        : name + ' scanned ' + report.scannedFiles + ' files and reported ' + report.totalFindings + ' findings.';
      return { isError: report.status !== 'clean', structuredContent: report, content: [{ type: 'text', text }] };
    });
  }
}
