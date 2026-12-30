import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeEach, beforeAll, expect, it, vi } from 'vitest';
import { uploadGrantSchema } from '../shared/media';
import { createApi } from './app';
import { Post, type Posts } from './posts';
import type { RealtimePublisher } from './realtime';
import type { MediaStorage } from './storage';
import { Story, type Stories } from './stories';
import { createTickets } from './tickets';

const auth = { Authorization: 'Bearer viewer' };
const png = Buffer.from('89504e470d0a1a0a00000000', 'hex');
const mediaUrl = (id: string) => 'https://cdn.example.test/posts/' + id;
const post = { _id: '0'.repeat(24), author: 'Viewer', createdAt: '2026-12-18T08:00:00Z', verified: false,
  caption: 'Round three', imageUrl: mediaUrl('fixture') };
const story = { _id: '1'.repeat(24), title: 'Match replay requested', createdAt: '2026-12-18T08:10:00Z' };
const storage = {
  mediaUrl,
  sign: vi.fn<MediaStorage['sign']>(async (id, metadata) => ({
    uploadUrl: 'https://fixture.r2.cloudflarestorage.com/staging/' + id,
    mediaUrl: mediaUrl(id),
    headers: { 'Content-Type': metadata.mime, 'If-None-Match': '*' },
  })),
  publish: vi.fn<MediaStorage['publish']>(async () => {}),
  putAvatar: vi.fn<MediaStorage['putAvatar']>(async () => 'https://cdn.example.test/avatars/fixture'),
};
const posts = {
  list: vi.fn<Posts['list']>(async () => [post]),
  findUpload: vi.fn<Posts['findUpload']>(async () => null),
  create: vi.fn<Posts['create']>(async () => post),
  verify: vi.fn<Posts['verify']>(async (_id, verified) => ({ ...post, verified })),
};
const stories = {
  list: vi.fn<Stories['list']>(async () => [story]),
  create: vi.fn<Stories['create']>(async ({ title }) => ({ ...story, title })),
};
const realtime = {
  publishPostCreated: vi.fn<RealtimePublisher['publishPostCreated']>(async () => {}),
  publishPostUpdated: vi.fn<RealtimePublisher['publishPostUpdated']>(async () => {}),
  publishStoryCreated: vi.fn<RealtimePublisher['publishStoryCreated']>(async () => {}),
};
const verifyToken = vi.fn(async (token: string) => {
  if (!['viewer', 'moderator', 'other'].includes(token)) throw new Error('Token rejected');
  return { uid: token, name: 'Viewer', moderator: token === 'moderator' };
});
const app = createApi({ storage, posts, stories, realtime, verifyToken, browserOrigin: 'http://localhost:5173',
  tickets: createTickets('example-fixture-secret-for-http-tests') });
const server = app.listen(0, '127.0.0.1');
let base: string;

beforeAll(async () => {
  if (!server.listening) await once(server, 'listening');
  base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/v2';
});
beforeEach(() => vi.clearAllMocks());
afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

function json(path: string, body: object, headers: Record<string, string> = auth, method = 'POST') {
  return fetch(base + path, { method, headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

it('requires Firebase authentication on the signing and mutation routes', async () => {
  for (const [path, method] of [
    ['/media/sign', 'POST'], ['/posts', 'POST'], ['/stories', 'POST'], ['/posts/' + post._id + '/verification', 'PATCH'],
  ] as const) {
    expect((await json(path, {}, {}, method)).status).toBe(401);
    expect((await json(path, {}, { Authorization: 'Bearer invalid' }, method)).status).toBe(401);
  }
  expect(storage.sign).not.toHaveBeenCalled();
});

it('rejects invalid signing metadata before contacting storage', async () => {
  for (const body of [
    { mime: 'image/png', bytes: 5 * 1024 * 1024 + 1 },
    { mime: 'image/gif', bytes: 100 },
    { mime: 'image/png', bytes: 0 },
  ]) expect((await json('/media/sign', body)).status).toBe(400);
  expect(storage.sign).not.toHaveBeenCalled();
});

it('binds publication to the ticket owner and trusted CDN URL, then deduplicates retry', async () => {
  const signing = await json('/media/sign', { mime: 'image/png', bytes: png.length });
  expect(signing.status).toBe(200);
  const grant = uploadGrantSchema.parse(await signing.json());
  const draft = { caption: 'Round three', mediaUrl: grant.mediaUrl, ticket: grant.ticket };
  expect((await json('/posts', draft, { Authorization: 'Bearer other' })).status).toBe(403);
  expect((await json('/posts', { ...draft, mediaUrl: 'https://wrong.example.test/image' })).status).toBe(400);
  expect(storage.publish).not.toHaveBeenCalled();
  const finalized = await json('/posts', draft);
  expect(finalized.status).toBe(201);
  expect(await finalized.json()).toEqual(post);
  expect(posts.create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    authorUid: 'viewer', author: 'Viewer', caption: draft.caption, mediaUrl: draft.mediaUrl,
  }));
  posts.findUpload.mockResolvedValueOnce(post);
  expect((await json('/posts', draft)).status).toBe(200);
  expect(storage.publish).toHaveBeenCalledOnce();
  expect(posts.create).toHaveBeenCalledOnce();
});

it('requires the moderator claim to change verification', async () => {
  const path = '/posts/' + post._id + '/verification';
  expect((await json(path, { verified: true }, auth, 'PATCH')).status).toBe(403);
  const response = await json(path, { verified: true }, { Authorization: 'Bearer moderator' }, 'PATCH');
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({ verified: true });
});

it('returns a redacted 500 from a rejected Express 5 async handler', async () => {
  posts.list.mockRejectedValueOnce(new Error('private connection details'));
  const response = await fetch(base + '/posts');
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: 'The service could not complete the request.' });
});

function avatar(bytes: ArrayBuffer, mime = 'image/png', headers = auth) {
  const form = new FormData();
  form.set('avatar', new Blob([bytes], { type: mime }), 'avatar');
  return fetch(base + '/media/avatar', { method: 'POST', headers, body: form });
}

it('authenticates and limits avatar ingestion, then checks the image signature', async () => {
  const image = Uint8Array.from(png).buffer;
  expect((await avatar(image, 'image/png', { Authorization: '' })).status).toBe(401);
  expect((await avatar(new ArrayBuffer(256 * 1024 + 1))).status).toBe(413);
  expect((await avatar(image, 'image/jpeg')).status).toBe(415);
  expect(storage.putAvatar).not.toHaveBeenCalled();
  expect((await avatar(image)).status).toBe(201);
  expect(storage.putAvatar).toHaveBeenCalledExactlyOnceWith(png, 'image/png');
});

it('reports a missing avatar multipart boundary as a client error', async () => {
  const response = await fetch(base + '/media/avatar', { method: 'POST',
    headers: { ...auth, 'Content-Type': 'multipart/form-data' } });
  expect(response.status).toBe(400);
  expect(storage.putAvatar).not.toHaveBeenCalled();
});

it('defines strict persisted metadata with timestamps and a compound order index', () => {
  expect(Post.schema.options).toMatchObject({ strict: 'throw', timestamps: true });
  expect(Post.schema.indexes()).toEqual(expect.arrayContaining([
    [expect.objectContaining({ uploadId: 1 }), expect.objectContaining({ unique: true })],
    [expect.objectContaining({ createdAt: -1, _id: -1 }), expect.any(Object)],
  ]));
  expect(() => new Post({ unknownField: true })).toThrow();
  expect(Story.schema.options).toMatchObject({ strict: 'throw', timestamps: true });
  expect(Story.schema.indexes()).toEqual(expect.arrayContaining([
    [expect.objectContaining({ createdAt: -1, _id: -1 }), expect.any(Object)],
  ]));
  expect(() => new Story({ unknownField: true })).toThrow();
});

it('serves live stories, protects moderator story creation, and broadcasts realtime deltas resiliently', async () => {
  const feedResponse = await fetch(base + '/posts');
  expect(feedResponse.status).toBe(200);
  expect(await feedResponse.json()).toEqual({ posts: [post], stories: [story] });

  expect((await json('/stories', { title: 'Unauthorized update' }, auth)).status).toBe(403);
  expect((await json('/stories', { title: '   ' }, { Authorization: 'Bearer moderator' })).status).toBe(400);
  realtime.publishStoryCreated.mockRejectedValueOnce(new Error('Pusher timeout'));
  const created = await json('/stories', { title: 'Referee audio uploaded' }, { Authorization: 'Bearer moderator' });
  expect(created.status).toBe(201);
  expect(await created.json()).toMatchObject({ title: 'Referee audio uploaded' });
  expect(realtime.publishStoryCreated).toHaveBeenCalledOnce();
});
