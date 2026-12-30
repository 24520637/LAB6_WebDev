import { createHash, createHmac } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { createPusherRealtime, noopRealtime } from './realtime';

const samplePost = {
  _id: '0'.repeat(24),
  author: 'Viewer',
  caption: 'Round 4 frame',
  createdAt: '2026-12-31T02:00:00Z',
  verified: false,
  imageUrl: 'https://cdn.example.test/posts/demo',
};

const sampleStory = {
  _id: '1'.repeat(24),
  title: 'Tournament referee review started',
  createdAt: '2026-12-31T02:05:00Z',
};

it('signs and posts Pusher REST events with deterministic HMAC-SHA256 query parameters', async () => {
  const fetchSpy = vi.fn<typeof fetch>(async () => new Response('{}', { status: 200 }));
  const pusher = createPusherRealtime({
    appId: '12345',
    key: 'fixture-pusher-key',
    secret: 'example-fixture-secret-for-realtime-tests',
    cluster: 'ap1',
  }, fetchSpy, () => 1798680000);

  await pusher.publishPostCreated(samplePost);
  expect(fetchSpy).toHaveBeenCalledOnce();
  const [rawUrl, init] = fetchSpy.mock.calls[0]!;
  const url = new URL(String(rawUrl));
  expect(url.origin).toBe('https://api-ap1.pusher.com');
  expect(url.pathname).toBe('/apps/12345/events');
  const body = String(init?.body ?? '');
  expect(JSON.parse(body)).toEqual({
    name: 'post-created',
    channel: 'evidence-feed',
    data: JSON.stringify(samplePost),
  });

  const expectedMd5 = createHash('md5').update(body, 'utf8').digest('hex');
  expect(url.searchParams.get('body_md5')).toBe(expectedMd5);
  expect(url.searchParams.get('auth_key')).toBe('fixture-pusher-key');
  expect(url.searchParams.get('auth_timestamp')).toBe('1798680000');
  expect(url.searchParams.get('auth_version')).toBe('1.0');

  const query = new URLSearchParams([
    ['auth_key', 'fixture-pusher-key'],
    ['auth_timestamp', '1798680000'],
    ['auth_version', '1.0'],
    ['body_md5', expectedMd5],
  ]).toString();
  const expectedSignature = createHmac('sha256', 'example-fixture-secret-for-realtime-tests')
    .update('POST\n/apps/12345/events\n' + query, 'utf8')
    .digest('hex');
  expect(url.searchParams.get('auth_signature')).toBe(expectedSignature);
});

it('rejects when Pusher responds with an error status and leaves noopRealtime side-effect free', async () => {
  const fetchSpy = vi.fn<typeof fetch>(async () => new Response('fail', { status: 500 }));
  const pusher = createPusherRealtime({
    appId: '12345',
    key: 'fixture-pusher-key',
    secret: 'example-fixture-secret-for-realtime-tests',
    cluster: 'ap1',
  }, fetchSpy, () => 1798680000);

  await expect(pusher.publishStoryCreated(sampleStory)).rejects.toThrow('HTTP 500');
  await expect(noopRealtime.publishPostCreated(samplePost)).resolves.toBeUndefined();
  await expect(noopRealtime.publishPostUpdated(samplePost)).resolves.toBeUndefined();
  await expect(noopRealtime.publishStoryCreated(sampleStory)).resolves.toBeUndefined();
});
