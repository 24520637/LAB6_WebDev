import { isStepCount, tool, ToolLoopAgent, type LanguageModel } from 'ai';
import { z } from 'zod/v4';
import { componentPaths } from './components';

export const hw2MaxSteps = 15;
export const hw2ToolApproval = { propose_a11y_patch: 'user-approval' } as const;

export interface Hw2AgentTools {
  scanEnvSecrets(): Promise<unknown>;
  auditWcagRoute(url: string): Promise<unknown>;
  proposeA11yPatch(input: {
    path: (typeof componentPaths)[number];
    before: string;
    after: string;
    reason: string;
  }): Promise<unknown>;
}

export function createHw2QaAgent(model: LanguageModel, handlers: Hw2AgentTools) {
  return new ToolLoopAgent({
    model,
    stopWhen: isStepCount(hw2MaxSteps),
    maxRetries: 0,
    maxOutputTokens: 2_000,
    instructions: [
      'Autonomously audit project files for WCAG 2.2 AA violations and secret leaks.',
      'Use scan_env_secrets and audit_wcag_route before proposing any fix.',
      'Never apply patches without explicit developer approval.',
    ].join('\n'),
    tools: {
      scan_env_secrets: tool({
        description: 'Scan workspace source and environment configuration for leaked credentials.',
        inputSchema: z.strictObject({}),
        execute: () => handlers.scanEnvSecrets(),
      }),
      audit_wcag_route: tool({
        description: 'Audit a local frontend route for WCAG 2.2 AA accessibility violations.',
        inputSchema: z.strictObject({ url: z.url() }),
        execute: ({ url }) => handlers.auditWcagRoute(url),
      }),
      propose_a11y_patch: tool({
        description: 'Generate a unified diff patch for an accessibility fix. Requires explicit user approval.',
        inputSchema: z.strictObject({
          path: z.enum(componentPaths),
          before: z.string().min(1).max(2000),
          after: z.string().min(1).max(2000),
          reason: z.string().min(1).max(300),
        }),
        needsApproval: hw2ToolApproval.propose_a11y_patch === 'user-approval',
        execute: (input) => handlers.proposeA11yPatch(input),
      }),
    },
  });
}
