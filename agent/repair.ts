import { randomUUID } from 'node:crypto';
import { rename, rm, stat, writeFile } from 'node:fs/promises';
import { createTwoFilesPatch } from 'diff';
import { z } from 'zod/v4';
import { componentFile, componentPaths, digest, readComponent, sourceLimit } from './components';

const editText = z.string().max(1_200).refine((text) =>
  [...text].every((char) => !/\p{C}/u.test(char) || ['\t', '\r', '\n'].includes(char)));
export const repairSchema = z.strictObject({
  path: z.enum(componentPaths),
  sha256: z.string().regex(/^[a-f\d]{64}$/),
  before: editText.min(1),
  after: editText,
});
export type Repair = z.infer<typeof repairSchema>;

async function preview(root: string, repair: Repair) {
  const current = await readComponent(root, repair.path);
  if (current.sha256 !== repair.sha256) throw new Error('Component changed. Request a fresh repair proposal.');
  const index = current.source.indexOf(repair.before);
  if (index < 0 || current.source.indexOf(repair.before, index + 1) >= 0) {
    throw new Error('The original text must occur exactly once.');
  }
  if (repair.before === repair.after) throw new Error('The replacement must change the source.');
  const next = current.source.slice(0, index) + repair.after + current.source.slice(index + repair.before.length);
  if (Buffer.byteLength(next) > sourceLimit) throw new Error('The replacement exceeds the source budget.');
  return {
    next,
    diff: createTwoFilesPatch('a/' + repair.path, 'b/' + repair.path, current.source, next, '', '', { context: 2 }),
  };
}

export async function reviewRepair(root: string, raw: unknown, approve: (diff: string) => Promise<boolean>) {
  const repair = repairSchema.parse(raw);
  const proposed = await preview(root, repair);
  if (!await approve(proposed.diff)) return { applied: false, path: repair.path };
  const { expected } = await componentFile(root, repair.path);
  const mode = (await stat(expected)).mode & 0o777;
  const temporary = expected + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, proposed.next, { flag: 'wx', mode });
    const latest = await readComponent(root, repair.path);
    if (latest.sha256 !== repair.sha256 || digest(proposed.next) === latest.sha256) {
      throw new Error('Component changed after review. No source was replaced.');
    }
    await rename(temporary, expected);
  } finally {
    await rm(temporary, { force: true });
  }
  return { applied: true, path: repair.path };
}
