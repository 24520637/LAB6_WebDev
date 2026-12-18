import { afterEach, expect, it, vi } from 'vitest';
import { requestJson, submitEvidence, uploadToProvider, validateFile } from './api';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([401, 500])('handles HTTP %d without reporting a successful request', async (status) => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status })));
  await expect(requestJson('https://example.test')).rejects.toThrow(
    status === 401 ? 'Sign in again' : 'The service could not complete');
});

function installAbortableFetch() {
  vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
    const signal = init.signal!;
    if (signal.aborted) reject(signal.reason);
    else signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  })));
}

it('reports a bounded request timeout', async () => {
  installAbortableFetch();
  await expect(requestJson('https://example.test', {}, 5)).rejects.toThrow('timed out');
});

it('preserves caller cancellation', async () => {
  installAbortableFetch();
  const controller = new AbortController();
  const promise = requestJson('https://example.test', { signal: controller.signal });
  controller.abort();
  await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
});

it('rejects unsupported, empty, and oversized files before signing', async () => {
  const getToken = vi.fn();
  const controller = new AbortController();
  for (const file of [
    new File(['x'], 'e.gif', { type: 'image/gif' }),
    new File([], 'e.png', { type: 'image/png' }),
    new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'e.png', { type: 'image/png' }),
  ]) {
    await expect(submitEvidence(file, 'Evidence', getToken, controller.signal)).rejects.toThrow();
  }
  expect(getToken).not.toHaveBeenCalled();
  expect(() => validateFile(new File(['x'], 'e.webp', { type: 'image/webp' }))).not.toThrow();
});

it('uses the generated multipart boundary and includes the original file', async () => {
  const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
    const request = new Request(url, init);
    expect(request.headers.get('content-type')).toMatch(/^multipart\/form-data; boundary=/);
    const body = await request.formData();
    expect(body.get('file')).toMatchObject({ name: 'e.png', type: 'image/png' });
    expect(body.get('signature')).toBe('signed');
    return Response.json({ public_id: 'evidence/a' });
  });
  vi.stubGlobal('fetch', fetchMock);
  await expect(uploadToProvider('https://api.cloudinary.com/v1_1/demo/image/upload',
    { public_id: 'evidence/a', timestamp: '100', api_key: 'public-id', signature: 'signed' },
    new File(['x'], 'e.png', { type: 'image/png' }), new AbortController().signal)).resolves.toEqual({ public_id: 'evidence/a' });
  expect(fetchMock).toHaveBeenCalledOnce();
});

it('signs, uploads directly, and finalizes a single authenticated post', async () => {
  const api = 'https://evidence.example.test';
  const provider = 'https://api.cloudinary.com/v1_1/demo/image/upload';
  const fields = { public_id: 'evidence/a', timestamp: '100', signature: 'signed', api_key: 'public-id' };
  const post = { _id: 'a', author: 'Viewer', caption: 'Evidence', verified: false,
    createdAt: '2026-12-18T08:00:00Z' };
  const urls: string[] = [];
  vi.stubEnv('VITE_API_BASE_URL', api);
  vi.resetModules();
  const { submitEvidence: submitWithApi } = await import('./api');
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    urls.push(url);
    const request = new Request(url, init);
    if (url === provider) {
      expect(request.headers.has('Authorization')).toBe(false);
      expect((await request.formData()).get('public_id')).toBe(fields.public_id);
      return Response.json({ public_id: fields.public_id });
    }
    expect(request.headers.get('Authorization')).toBe('Bearer fixture-token');
    if (url === api + '/uploads/sign') {
      expect(await request.json()).toEqual({ mime: 'image/png', bytes: 1 });
      return Response.json({ uploadUrl: provider, fields });
    }
    expect(url).toBe(api + '/posts');
    expect(await request.json()).toEqual({ caption: 'Evidence', publicId: fields.public_id });
    return Response.json(post);
  }));
  const file = new File(['x'], 'e.png', { type: 'image/png' });
  await expect(submitWithApi(file, 'Evidence', async () => 'fixture-token', new AbortController().signal))
    .resolves.toEqual(post);
  expect(urls).toEqual([api + '/uploads/sign', provider, api + '/posts']);
});
