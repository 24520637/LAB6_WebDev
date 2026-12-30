import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { createApi } from './app';
import type { Posts } from './posts';
import { CLOUDINARY_TTL_SECONDS, signCloudinaryParams } from './routes/cloudinarySign';
import type { MediaStorage } from './storage';
import { createTickets } from './tickets';

const storage: MediaStorage = {
  mediaUrl: (id) => 'https://cdn.example.test/posts/' + id,
  sign: vi.fn(),
  publish: vi.fn(),
  putAvatar: vi.fn(),
};
const posts: Posts = {
  list: vi.fn(async () => []),
  findUpload: vi.fn(async () => null),
  create: vi.fn(),
  verify: vi.fn(),
};
const verifyToken = vi.fn(async (token: string) => {
  if (token !== 'viewer') throw new Error('Invalid token');
  return { uid: 'viewer', name: 'Viewer', moderator: false };
});

const app = createApi({
  storage,
  posts,
  verifyToken,
  browserOrigin: 'http://localhost:5173',
  tickets: createTickets('example-fixture-secret-for-http-tests'),
  cloudinary: {
    cloudName: 'fixture-cloud',
    apiKey: 'fixture-api-key',
    apiSecret: 'example-fixture-cloudinary-secret',
  },
  cloudinaryClock: () => 1798680000,
});
const server = app.listen(0, '127.0.0.1');
let base: string;

beforeAll(async () => {
  if (!server.listening) await once(server, 'listening');
  base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/v2';
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
});

it('rejects unauthenticated Cloudinary sign requests with HTTP 401', async () => {
  const missing = await fetch(base + '/media/sign-cloudinary', { method: 'POST' });
  expect(missing.status).toBe(401);
  const invalid = await fetch(base + '/media/sign-cloudinary', {
    method: 'POST',
    headers: { Authorization: 'Bearer bad-token' },
  });
  expect(invalid.status).toBe(401);
});

it('issues deterministic Cloudinary signed parameters with a strict 3600s TTL', async () => {
  const response = await fetch(base + '/media/sign-cloudinary', {
    method: 'POST',
    headers: { Authorization: 'Bearer viewer', 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  expect(response.status).toBe(200);
  const body = await response.json();
  expect(body).toEqual({
    signature: signCloudinaryParams({ folder: 'evidence-feed', timestamp: 1798680000 }, 'example-fixture-cloudinary-secret'),
    timestamp: 1798680000,
    folder: 'evidence-feed',
    apiKey: 'fixture-api-key',
    cloudName: 'fixture-cloud',
    ttl: CLOUDINARY_TTL_SECONDS,
  });
});
