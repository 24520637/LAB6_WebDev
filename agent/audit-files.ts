import { execFile } from 'node:child_process';
import { lstat, open, realpath } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { promisify } from 'node:util';
import { z } from 'zod/v4';

const run = promisify(execFile);
const maxSourceBytes = 256 * 1024;
const maxPaths = 2_000;
const maxFindings = 100;

export const auditReportSchema = z.strictObject({
  status: z.enum(['clean', 'findings', 'incomplete']),
  scannedFiles: z.number().int().nonnegative(),
  totalFindings: z.number().int().nonnegative(),
  findings: z.array(z.strictObject({
    path: z.string(),
    line: z.number().int().positive(),
    rule: z.string(),
    message: z.string(),
  })).max(maxFindings),
});
export type AuditReport = z.infer<typeof auditReportSchema>;
export type Finding = AuditReport['findings'][number];

export function summarize(scannedFiles: number, findings: Finding[]): AuditReport {
  return { status: findings.length ? 'findings' : 'clean', scannedFiles,
    totalFindings: findings.length, findings: findings.slice(0, maxFindings) };
}

export function isMissing(error: unknown) {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT';
}

export async function auditFiles(root: string) {
  root = await realpath(root);
  const top = (await run('git', ['rev-parse', '--show-toplevel'], { cwd: root, windowsHide: true })).stdout.trim();
  if (await realpath(top) !== root) throw new Error('Audit requires the repository root.');
  const list = async (...options: string[]) => {
    const { stdout } = await run('git', ['ls-files', '-z', ...options], {
      cwd: root, windowsHide: true, maxBuffer: 2 * 1024 * 1024, timeout: 5_000,
    });
    return stdout.split('\0').filter(Boolean);
  };
  const [tracked, unignored] = await Promise.all([list('--cached'), list('--others', '--exclude-standard')]);
  const paths = [...new Set([...tracked, ...unignored])].sort();
  if (paths.length > maxPaths) throw new Error('Audit file budget exceeded.');
  return { root, paths, tracked: new Set(tracked) };
}

export function isPrivateEnv(path: string) {
  const name = basename(path);
  return /^\.env(?:\.|$)/i.test(name) && !/^\.env\.(?:example|sample|template)$/i.test(name);
}

export function isTestSource(path: string) {
  return /(?:^|\/)(?:tests|__tests__|__fixtures__)(?:\/|$)|\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(path);
}

export async function readAuditSource(root: string, path: string) {
  const expected = resolve(root, path);
  try {
    if ((await lstat(expected)).isSymbolicLink() || await realpath(expected) !== expected) {
      throw new Error('Audited source must be a regular workspace file.');
    }
    const handle = await open(expected, 'r');
    try {
      const file = await handle.stat();
      if (!file.isFile() || file.size > maxSourceBytes) throw new Error('Audit source exceeds the read budget.');
      const buffer = Buffer.alloc(maxSourceBytes + 1);
      const { bytesRead } = await handle.read(buffer);
      if (bytesRead !== file.size) throw new Error('Audit source size changed while reading.');
      return new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, bytesRead));
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}
