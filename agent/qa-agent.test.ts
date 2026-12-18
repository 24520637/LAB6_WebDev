import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MockLanguageModelV4 } from 'ai/test';
import { afterEach, expect, it, vi } from 'vitest';
import { digest } from './components';
import { createQaAgent } from './qa-agent';
import { reviewRepair } from './repair';

const keep = 'export const label = "Old";\n';
const path = 'src/App.tsx';
const edits = { path, before: '"Old"', after: '"New"', sha256: digest(keep) };
const cleanup: string[] = [];

async function sourceFixture() {
  const root = await mkdtemp(join(tmpdir(), 'lab6-approval-'));
  cleanup.push(root);
  await mkdir(join(root, 'src'));
  await writeFile(join(root, path), keep);
  return { root, getSource: () => readFile(join(root, path), 'utf8') };
}

afterEach(async () => {
  for (const root of cleanup.splice(0)) await rm(root, { recursive: true, force: true });
});

function fixtureModel(toolName: string, input: object) {
  let call = 0;
  return new MockLanguageModelV4({ doGenerate: async () => ({
    content: [{ type: 'tool-call', toolCallId: 'fixture-' + ++call, toolName, input: JSON.stringify(input) }],
    finishReason: { unified: 'tool-calls', raw: undefined },
    usage: { inputTokens: { total: 4, noCache: 4, cacheRead: 0, cacheWrite: 0 },
      outputTokens: { total: 2, text: 2, reasoning: 0 } },
    warnings: [],
  }) });
}

const localEvidence = () => ({
  layout: vi.fn(async () => ({ desktop: 'Evidence feed' })),
  runtime: vi.fn(async () => ({})),
  component: vi.fn(async () => ({})),
});

it('stops a repeatedly tool-calling fixture model after exactly 20 steps', async () => {
  const model = fixtureModel('inspectLayout', {});
  const evidence = localEvidence();
  const result = await createQaAgent(model, evidence).generate({ prompt: 'Review the local feed.' });
  expect(result.steps).toHaveLength(20);
  expect(model.doGenerateCalls).toHaveLength(20);
  expect(evidence.layout).toHaveBeenCalledTimes(20);
});

it('pauses an attempted model mutation for approval before any write', async () => {
  const { getSource } = await sourceFixture();
  const model = fixtureModel('applyPatch', edits);
  const result = await createQaAgent(model, localEvidence()).generate({ prompt: 'Propose one replacement.' });
  const request = result.steps.flatMap((step) => step.content).find((item) => item.type === 'tool-approval-request');
  expect(request).toMatchObject({ toolCall: { toolName: 'applyPatch', input: edits } });
  expect(await getSource()).toBe(keep);
});

it('a denied replacement changes nothing and an approved diff changes only the reviewed text', async () => {
  const { root, getSource } = await sourceFixture();
  const deny = vi.fn(async () => false);
  await expect(reviewRepair(root, edits, deny)).resolves.toEqual({ applied: false, path });
  expect(await getSource()).toBe(keep);
  await expect(reviewRepair(root, edits, async (diff) => {
    expect(diff).toContain('-export const label = "Old";');
    expect(diff).toContain('+export const label = "New";');
    return true;
  })).resolves.toEqual({ applied: true, path });
  expect(await getSource()).toBe('export const label = "New";\n');
});

it('rejects unknown, ambiguous, and stale proposals before writing', async () => {
  const { root, getSource } = await sourceFixture();
  const approve = vi.fn(async () => true);
  await expect(reviewRepair(root, { ...edits, path: '.env.local' }, approve)).rejects.toThrow();
  await expect(reviewRepair(root, { ...edits, before: '"' }, approve)).rejects.toThrow('exactly once');
  await expect(reviewRepair(root, { ...edits, sha256: '0'.repeat(64) }, approve)).rejects.toThrow('changed');
  expect(approve).not.toHaveBeenCalled();
  await expect(reviewRepair(root, edits, async () => {
    await writeFile(join(root, path), keep + '// Concurrent change\n');
    return true;
  })).rejects.toThrow('changed after review');
  expect(await getSource()).toBe(keep + '// Concurrent change\n');
});
