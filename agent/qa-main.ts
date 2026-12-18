import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { GoogleGenAI } from '@google/genai';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { z } from 'zod/v4';
import { inspectLayout, inspectRuntime } from './browser-qa';
import { digest, sourceSchema } from './components';
import { callTool, connectHttpInspector, connectStdioInspector } from './mcp-client';
import { createQaAgent } from './qa-agent';
import { nativeReadOnlyTools } from './native-gemini';
import { reviewRepair } from './repair';
import { auditReportSchema } from './audit-files';

const mode = z.enum(['observe', 'review', 'gemini-http']).parse(process.argv[2] ?? 'observe');
const model = process.env.LAB_GEMINI_MODEL ?? 'gemini-2.5-flash';

const terminalSafe = (text: string) => [...text].map((char) =>
  ['\n', '\t'].includes(char) || !/\p{C}/u.test(char) ? char : '\\u{' + char.codePointAt(0)?.toString(16) + '}').join('');

async function requireApproval(diff: string) {
  const confirmation = 'apply ' + digest(diff).slice(0, 10);
  stdout.write('\nProposed patch\n' + terminalSafe(diff) + '\n');
  if (!stdin.isTTY || !stdout.isTTY) return false;
  const terminal = createInterface({ input: stdin, output: stdout });
  try {
    return await terminal.question('Type ' + confirmation + ' to approve this exact patch: ',
      { signal: AbortSignal.timeout(60_000) }) === confirmation;
  } catch {
    return false;
  } finally {
    terminal.close();
  }
}

async function main() {
  if (mode === 'observe') {
    const layout = await inspectLayout();
    const runtime = await inspectRuntime();
    stdout.write(JSON.stringify({ layout, runtime }, null, 2) + '\n');
    return;
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('Set GEMINI_API_KEY to run a model-driven review. Use observe for local evidence.');
  const endpoint = process.env.LAB_MCP_HTTP_URL;
  const inspector = endpoint || mode === 'gemini-http'
    ? await connectHttpInspector(endpoint ?? 'http://127.0.0.1:4318/mcp')
    : await connectStdioInspector(process.cwd());
  try {
    const envAudit = auditReportSchema.parse((await callTool(inspector, 'check_env_leaks')).structuredContent);
    if (envAudit.status !== 'clean') throw new Error('The workspace environment audit must pass before sending source to Gemini.');
    if (mode === 'gemini-http') {
      const gemini = new GoogleGenAI({ apiKey, httpOptions: { timeout: 30_000 } });
      const response = await gemini.models.generateContent({
        model,
        contents: 'Use the read-only MCP inspector to list Lab 6 components and summarize the accessible evidence upload controls.',
        config: { tools: [nativeReadOnlyTools(inspector)], automaticFunctionCalling: { maximumRemoteCalls: 4 },
          abortSignal: AbortSignal.timeout(60_000), maxOutputTokens: 1_000 },
      });
      stdout.write(terminalSafe(response.text ?? 'Gemini did not produce a text summary.') + '\n');
      return;
    }
    const google = createGoogleGenerativeAI({ apiKey });
    let layout: ReturnType<typeof inspectLayout> | undefined;
    let runtime: ReturnType<typeof inspectRuntime> | undefined;
    const agent = createQaAgent(google(model), {
      async audits() {
        const jsx = auditReportSchema.parse((await callTool(inspector, 'audit_wcag_buttons')).structuredContent);
        return { environment: envAudit, buttons: jsx };
      },
      layout: () => layout ??= inspectLayout(),
      runtime: () => runtime ??= inspectRuntime(),
      async component(path) {
        const reply = await callTool(inspector, 'read_component', { path });
        if (reply.isError) return { error: 'Component unavailable. Choose a listed Lab 6 component.' };
        return sourceSchema.parse(reply.structuredContent);
      },
    });
    const result = await agent.generate({
      prompt: 'Inspect the desktop and mobile sample Evidence Desk. Review accessible controls, console, request and trace evidence. Propose a repair only for a specific verified issue.',
      abortSignal: AbortSignal.timeout(120_000),
    });
    stdout.write(terminalSafe(result.text) + '\nSteps: ' + result.steps.length + '\n');
    const requests = result.steps.flatMap(({ content }) => content.flatMap((item) =>
      item.type === 'tool-approval-request' && item.toolCall.toolName === 'applyPatch' ? [item.toolCall.input] : []));
    if (requests.length === 1) {
      const outcome = await reviewRepair(process.cwd(), requests[0], requireApproval);
      stdout.write(outcome.applied ? 'Applied reviewed patch to ' + outcome.path + '\n' : 'Patch declined.\n');
    } else if (requests.length > 1) {
      stdout.write('Multiple repair proposals were returned. No patch was applied.\n');
    }
  } finally {
    await inspector.close();
  }
}

try {
  await main();
} catch (error) {
  const message = error instanceof Error ? error.message : 'Unknown failure';
  const apiKey = process.env.GEMINI_API_KEY;
  console.error(terminalSafe(apiKey ? message.replaceAll(apiKey, '[redacted]') : message));
  process.exitCode = 1;
}
