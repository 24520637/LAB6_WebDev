import { postSchema, snapshotSchema } from './feed';
import { captionSchema, finalizationSchema, imageTypeSchema, maxImageBytes, uploadGrantSchema, type UploadGrant } from '../shared/media';

const apiBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? '';
export const hasApi = Boolean(apiBase);

export function validateFile(file: File) {
  if (file.size === 0 || file.size > maxImageBytes) {
    throw new Error('Choose an image between 1 byte and 5 MiB.');
  }
  const type = imageTypeSchema.safeParse(file.type);
  if (!type.success) throw new Error('Choose a JPEG, PNG, or WebP image.');
  return type.data;
}

export async function requestJson(url: string, init: RequestInit = {}, timeout = 15_000): Promise<unknown> {
  const deadline = AbortSignal.timeout(timeout);
  const signal = init.signal ? AbortSignal.any([init.signal, deadline]) : deadline;
  try {
    const response = await fetch(url, { ...init, signal });
    if (response.status === 401) throw new Error('Sign in again to continue.');
    if (response.status === 403) throw new Error('You do not have permission for this action.');
    if (!response.ok) throw new Error('The service could not complete the request. Try again.');
    return await response.json();
  } catch (error) {
    if (init.signal?.aborted) throw init.signal.reason;
    if (deadline.aborted) throw new Error('The request timed out. Try again.');
    throw error;
  }
}

export async function loadFeed(signal: AbortSignal) {
  return snapshotSchema.parse(await requestJson(apiBase + '/api/v2/posts', { signal }));
}

async function mutate(path: string, token: string, body: unknown, signal: AbortSignal, method = 'POST') {
  if (!hasApi) throw new Error('The evidence service is unavailable.');
  return requestJson(apiBase + '/api/v2' + path, {
    method, signal, body: JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
  });
}

export function uploadToProvider(grant: UploadGrant, file: File, signal: AbortSignal,
  onProgress: (percent: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', grant.uploadUrl);
    xhr.timeout = 90_000;
    for (const [name, value] of Object.entries(grant.headers)) xhr.setRequestHeader(name, value);
    const abort = () => xhr.abort();
    xhr.addEventListener('loadend', () => signal.removeEventListener('abort', abort), { once: true });
    xhr.upload.addEventListener('progress', ({ lengthComputable, loaded, total }) => {
      if (lengthComputable && total > 0) onProgress(Math.min(100, Math.round(loaded * 100 / total)));
    });
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error('Storage rejected the image. Try again.'));
    });
    xhr.addEventListener('error', () => reject(new Error('Could not reach image storage. Try again.')));
    xhr.addEventListener('timeout', () => reject(new Error('The upload timed out. Try again.')));
    xhr.addEventListener('abort', () => reject(signal.reason ?? new DOMException('Upload canceled', 'AbortError')));
    signal.addEventListener('abort', abort, { once: true });
    try {
      xhr.send(file);
    } catch (error) {
      signal.removeEventListener('abort', abort);
      reject(error);
    }
  });
}

export async function submitEvidence(file: File, caption: string, getToken: () => Promise<string>, signal: AbortSignal,
  onProgress: (percent: number | null) => void = () => {}) {
  const mime = validateFile(file);
  const text = captionSchema.safeParse(caption);
  if (!text.success) throw new Error('Enter a description up to 500 characters.');
  signal.throwIfAborted();
  const token = await getToken();
  signal.throwIfAborted();
  const grant = uploadGrantSchema.parse(await mutate('/media/sign', token, { mime, bytes: file.size }, signal));
  if (grant.headers['Content-Type'] !== mime) throw new Error('Storage returned an invalid upload ticket.');
  onProgress(0);
  await uploadToProvider(grant, file, signal, onProgress);
  signal.throwIfAborted();
  onProgress(null);
  const metadata = finalizationSchema.parse({ caption: text.data, ticket: grant.ticket, mediaUrl: grant.mediaUrl });
  return postSchema.parse(await mutate('/posts', token, metadata, signal));
}

export async function setVerification(post: string, verified: boolean, token: string, signal: AbortSignal) {
  return postSchema.parse(await mutate('/posts/' + encodeURIComponent(post) + '/verification',
    token, { verified }, signal, 'PATCH'));
}
