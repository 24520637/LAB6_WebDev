export type DevAgentToolName = 'scan_env_secrets' | 'audit_wcag_route' | 'propose_a11y_patch';

export interface ToolPermissionPolicy {
  name: DevAgentToolName;
  readOnlyHint: boolean;
  autonomousPolicy: 'allowed' | 'blocked';
  toolApproval?: 'user-approval';
  scope: string;
}

export const toolPermissionContract: Record<DevAgentToolName, ToolPermissionPolicy> = {
  scan_env_secrets: {
    name: 'scan_env_secrets',
    readOnlyHint: true,
    autonomousPolicy: 'allowed',
    scope: 'Static AST and regex scan across .env, config, and source directories to detect leaked credentials.',
  },
  audit_wcag_route: {
    name: 'audit_wcag_route',
    readOnlyHint: true,
    autonomousPolicy: 'allowed',
    scope: 'Connects to headless Playwright browser to capture live accessibility tree states.',
  },
  propose_a11y_patch: {
    name: 'propose_a11y_patch',
    readOnlyHint: false,
    autonomousPolicy: 'blocked',
    toolApproval: 'user-approval',
    scope: 'Applies source code modifications and JSX refactors directly to repository files.',
  },
};

export function assertAutonomousPermission(toolName: DevAgentToolName, userApproved = false): void {
  const policy = toolPermissionContract[toolName];
  if (policy.autonomousPolicy === 'blocked' && !userApproved) {
    throw new Error(
      `Tool "${toolName}" is blocked from autonomous execution and requires explicit ${policy.toolApproval ?? 'user-approval'}.`,
    );
  }
}
