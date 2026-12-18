import { auditReportSchema } from './audit-files';
import { auditNames } from './audit-tools';
import { callTool, connectStdioInspector } from './mcp-client';

try {
  const client = await connectStdioInspector(process.cwd());
  try {
    const audits = await Promise.all(auditNames.map(async (name) => {
      const result = await callTool(client, name);
      return { name, isError: result.isError === true, ...auditReportSchema.parse(result.structuredContent) };
    }));
    process.stdout.write(JSON.stringify({ audits }, null, 2) + '\n');
    if (audits.some(({ status }) => status !== 'clean')) process.exitCode = 1;
  } finally {
    await client.close();
  }
} catch {
  console.error('The local MCP audit could not complete.');
  process.exitCode = 1;
}
