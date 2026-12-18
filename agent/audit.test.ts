import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { auditReportSchema } from './audit-files';
import { auditWcagButtons } from './button-audit';
import { checkEnvLeaks } from './env-audit';
import { createInspectorHttp } from './mcp';
import { callTool, connectHttpInspector } from './mcp-client';

const fixtures: string[] = [];
const fakeToken = 'ghp_' + 'S'.repeat(36);
const fakeSigningSecret = ['unit-test-value', 'with-no-authority'].join('-');

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'lab6-ex3-audit-'));
  fixtures.push(root);
  await mkdir(join(root, 'src'));
  execFileSync('git', ['init', '-q'], { cwd: root, windowsHide: true });
  await writeFile(join(root, '.gitignore'), '.env.local\n.env.production\n');
  return root;
}

afterEach(async () => {
  for (const directory of fixtures.splice(0)) await rm(directory, { recursive: true, force: true });
});

it('finds provider tokens, generic signing literals, and tracked or visible env paths without returning values', async () => {
  const root = await fixture();
  await writeFile(join(root, 'src/media.ts'), 'const x = "' + fakeToken + '";\n'
    + 'export const config = { secretAccessKey: "' + fakeSigningSecret + '" };\n');
  await writeFile(join(root, '.env'), 'PRIVATE_KEY=' + fakeToken);
  await writeFile(join(root, '.env.production'), 'SECRET=' + fakeToken);
  await writeFile(join(root, '.env.local'), 'SECRET=' + fakeToken);
  await writeFile(join(root, '.env.example'), 'VITE_FIREBASE_API_KEY=\nR2_SECRET_ACCESS_KEY=\n');
  execFileSync('git', ['add', '-f', '.env.production'], { cwd: root, windowsHide: true });
  const result = await checkEnvLeaks(root);
  expect(result.status).toBe('findings');
  expect(result.totalFindings).toBe(4);
  expect(result.findings.map(({ path, line, rule }) => [path, line, rule])).toEqual([
    ['.env', 1, 'unignored-private-env'], ['.env.production', 1, 'tracked-private-env'],
    ['src/media.ts', 1, 'hardcoded-credential'], ['src/media.ts', 2, 'hardcoded-credential'],
  ]);
  expect(JSON.stringify(result)).not.toContain(fakeToken);
  expect(JSON.stringify(result)).not.toContain(fakeSigningSecret);
});

it('detects a named synthetic credential in a JSON configuration file', async () => {
  const root = await fixture();
  await writeFile(join(root, 'config.json'), JSON.stringify({ clientSecret: fakeSigningSecret }));
  const result = await checkEnvLeaks(root);
  expect(result.findings).toMatchObject([{ path: 'config.json', line: 1, rule: 'hardcoded-credential' }]);
  expect(JSON.stringify(result)).not.toContain(fakeSigningSecret);
});

it('flags non-native, unnamed and malformed toggle actions', async () => {
  const root = await fixture();
  await writeFile(join(root, 'src/Defect.tsx'), [
    'const onClick = () => {};',
    'export const demo = <><div onClick={onClick}>Open</div>',
    '<button><svg aria-hidden="true" /></button>',
    '<button aria-label="Like evidence" aria-pressed="maybe">Like</button>',
    '<button aria-label="Verify post by reader">Verify</button></>;',
  ].join('\n'));
  const report = await auditWcagButtons(root);
  expect(report.findings.map(({ line, rule }) => [line, rule])).toEqual([
    [2, 'non-native-button'], [3, 'button-name-missing'], [4, 'invalid-aria-pressed'], [5, 'missing-aria-pressed'],
  ]);
});

it('accepts visible and programmatic names, a named icon, a real link, and a supported toggle', async () => {
  const root = await fixture();
  await writeFile(join(root, 'src/Controls.tsx'), [
    'const onClick = () => {};',
    'export const demo = <><button onClick={onClick}>Open</button>',
    '<button aria-label="Dismiss"><svg aria-hidden="true" /></button>',
    '<button aria-labelledby="title" /><button><img alt="Download" src="/download.png" /></button>',
    '<button aria-label="Like evidence" aria-pressed={false}>Like</button>',
    '<a href="/posts" onClick={onClick}>Posts</a></>;',
  ].join('\n'));
  expect(await auditWcagButtons(root)).toEqual({ status: 'clean', scannedFiles: 1, totalFindings: 0, findings: [] });
});

it('returns structured findings with MCP isError and supports a clean follow-up', async () => {
  const root = await fixture();
  const source = join(root, 'src', 'Controls.tsx');
  await writeFile(source, 'const secret = "' + fakeToken + '";\nexport const control = <button />;\n');
  const server = createInspectorHttp(root).listen(0, '127.0.0.1');
  if (!server.listening) await once(server, 'listening');
  try {
    const client = await connectHttpInspector('http://127.0.0.1:' + (server.address() as AddressInfo).port + '/mcp');
    try {
      for (const name of ['check_env_leaks', 'audit_wcag_buttons']) {
        const result = await callTool(client, name);
        expect(result.isError).toBe(true);
        expect(auditReportSchema.parse(result.structuredContent)).toMatchObject({ status: 'findings', totalFindings: 1 });
        expect(JSON.stringify(result)).not.toContain(fakeToken);
      }
      await writeFile(source, 'export const control = <button>Dismiss</button>;\n');
      const clean = await callTool(client, 'audit_wcag_buttons');
      expect(clean.isError).not.toBe(true);
      expect(auditReportSchema.parse(clean.structuredContent)).toMatchObject({ status: 'clean', totalFindings: 0 });
    } finally {
      await client.close();
    }
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
