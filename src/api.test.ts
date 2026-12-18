import { afterEach, expect, it, vi } from 'vitest';
import { requestJson, submitEvidence, uploadToProvider, validateFile } from './api';
import type { UploadGrant } from '../shared/media';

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

const grant = {
  uploadUrl: 'https://fixture.r2.cloudflarestorage.com/staging/a?X-Amz-Signature=fixture',
  headers: { 'Content-Type': 'image/png', 'If-None-Match': '*' },
  ticket: 'fixture-ticket',
  mediaUrl: 'https://cdn.example.test/posts/a',
} satisfies UploadGrant;

function mockUpload(onSend: (file: File, xhr: TestXHR) => void) {
  class XHR extends TestXHR {
    send(file: File) { onSend(file, this); }
  }
  vi.stubGlobal('XMLHttpRequest', XHR);
}

class TestXHR extends EventTarget {
  readonly upload = new EventTarget();
  readonly open = vi.fn();
  readonly setRequestHeader = vi.fn();
  status = 200;
  abort() { this.dispatchEvent(new Event('abort')); this.dispatchEvent(new Event('loadend')); }
}

it('reports upload progress and accepts a bodyless successful PUT', async () => {
  const file = new File(['x'], 'e.png', { type: 'image/png' });
  mockUpload((body, xhr) => {
    expect(body).toBe(file);
    expect(xhr.open).toHaveBeenCalledWith('PUT', grant.uploadUrl);
    expect(xhr.setRequestHeader.mock.calls).toEqual(Object.entries(grant.headers));
    xhr.upload.dispatchEvent(Object.assign(new Event('progress'), { lengthComputable: true, loaded: 1, total: 2 }));
    xhr.status = 204;
    xhr.dispatchEvent(new Event('load'));
    xhr.dispatchEvent(new Event('loadend'));
  });
  const onProgress = vi.fn();
  await expect(uploadToProvider(grant, file, new AbortController().signal, onProgress)).resolves.toBeUndefined();
  expect(onProgress).toHaveBeenCalledWith(50);
});

it('aborts the active provider transfer', async () => {
  mockUpload(() => {});
  const controller = new AbortController();
  const pending = uploadToProvider(grant, new File(['x'], 'e.png'), controller.signal, vi.fn());
  controller.abort();
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
});

it('signs, uploads directly, and finalizes a single authenticated post', async () => {
  const api = 'https://evidence.example.test';
  const post = { _id: 'a', author: 'Viewer', caption: 'Evidence', verified: false,
    createdAt: '2026-12-18T08:00:00Z' };
  const operations: string[] = [];
  vi.stubEnv('VITE_API_BASE_URL', api);
  vi.resetModules();
  const { submitEvidence: submitWithApi } = await import('./api');
  mockUpload((file, xhr) => {
    operations.push('PUT');
    expect(file.name).toBe('e.png');
    expect(xhr.setRequestHeader.mock.calls).toEqual(Object.entries(grant.headers));
    xhr.dispatchEvent(new Event('load'));
    xhr.dispatchEvent(new Event('loadend'));
  });
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    operations.push(url);
    const request = new Request(url, init);
    expect(request.headers.get('Authorization')).toBe('Bearer fixture-token');
    if (url === api + '/api/v2/media/sign') {
      expect(await request.json()).toEqual({ mime: 'image/png', bytes: 1 });
      return Response.json(grant);
    }
    expect(url).toBe(api + '/api/v2/posts');
    expect(await request.json()).toEqual({ caption: 'Evidence', mediaUrl: grant.mediaUrl, ticket: grant.ticket });
    return Response.json(post);
  }));
  const file = new File(['x'], 'e.png', { type: 'image/png' });
  await expect(submitWithApi(file, 'Evidence', async () => 'fixture-token', new AbortController().signal))
    .resolves.toEqual(post);
  expect(operations).toEqual([api + '/api/v2/media/sign', 'PUT', api + '/api/v2/posts']);
});

it('rejects an invalid caption before getting a token or uploading', async () => {
  const getToken = vi.fn();
  const file = new File(['x'], 'e.png', { type: 'image/png' });
  await expect(submitEvidence(file, '   ', getToken, new AbortController().signal)).rejects.toThrow();
  expect(getToken).not.toHaveBeenCalled();
});

it('does not finalize when storage rejects the PUT', async () => {
  vi.stubEnv('VITE_API_BASE_URL', 'https://evidence.example.test');
  vi.resetModules();
  const { submitEvidence: submitWithApi } = await import('./api');
  const fetchMock = vi.fn(async () => Response.json(grant));
  vi.stubGlobal('fetch', fetchMock);
  mockUpload((_file, xhr) => {
    xhr.status = 403;
    xhr.dispatchEvent(new Event('load'));
    xhr.dispatchEvent(new Event('loadend'));
  });
  await expect(submitWithApi(new File(['x'], 'e.png', { type: 'image/png' }), 'Evidence', async () => 'token',
    new AbortController().signal)).rejects.toThrow('Storage rejected');
  expect(fetchMock).toHaveBeenCalledOnce();
});
