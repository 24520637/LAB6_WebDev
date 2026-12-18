import { createHash } from 'node:crypto';
import { open, realpath } from 'node:fs/promises';
import { resolve } from 'node:path';
import { z } from 'zod/v4';

export const componentPaths = [
  'src/App.tsx',
  'src/AuthDialog.tsx',
  'src/FeedSections.tsx',
  'src/EvidenceUploadForm.tsx',
  'src/ImageUpload.tsx',
  'src/styles.css',
] as const;

export const sourceSchema = z.object({
  path: z.enum(componentPaths),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  source: z.string(),
});

export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const sourceLimit = 32 * 1024;

export async function componentFile(root: string, name: string) {
  const path = z.enum(componentPaths).parse(name);
  const expected = resolve(await realpath(root), path);
  if (await realpath(expected) !== expected) throw new Error('Component path changed.');
  return { path, expected };
}

export async function readComponent(root: string, name: string) {
  const { path, expected } = await componentFile(root, name);
  const handle = await open(expected, 'r');
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > sourceLimit) throw new Error('Component exceeds the source budget.');
    const buffer = Buffer.alloc(sourceLimit + 1);
    const { bytesRead } = await handle.read(buffer);
    if (bytesRead > sourceLimit || bytesRead !== stat.size) throw new Error('Component size changed while reading.');
    const source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer.subarray(0, bytesRead));
    return { path, sha256: digest(source), source };
  } finally {
    await handle.close();
  }
}
