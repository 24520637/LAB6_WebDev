import { z } from 'zod';
import { postSchema, snapshotSchema } from './feed';

const apiBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? '';
export const hasApi = Boolean(apiBase);
export const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

export function validateFile(file: File) {
  if (file.size === 0 || file.size > 5 * 1024 * 1024) {
    throw new Error('Choose an image between 1 byte and 5 MiB.');
  }
  if (!allowedMimeTypes.includes(file.type)) throw new Error('Choose a JPEG, PNG, or WebP image.');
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
  return snapshotSchema.parse(await requestJson(apiBase + '/posts', { signal }));
}

async function mutate(path: string, token: string, body: unknown, signal: AbortSignal, method = 'POST') {
  if (!hasApi) throw new Error('The evidence service is unavailable.');
  return requestJson(apiBase + path, {
    method, signal, body: JSON.stringify(body),
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
  });
}

const ticketSchema = z.object({
  uploadUrl: z.url().refine((value) => /^https:\/\/api\.cloudinary\.com\/v1_1\/[\w-]+\/image\/upload$/.test(value)),
  fields: z.object({
    api_key: z.string().min(1),
    timestamp: z.string().regex(/^\d+$/),
    signature: z.string().min(1),
    public_id: z.string().min(1),
  }),
});

export async function uploadToProvider(uploadUrl: string, fields: z.infer<typeof ticketSchema>['fields'],
  file: File, signal: AbortSignal) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.set(key, value);
  body.set('file', file);
  return requestJson(uploadUrl, { method: 'POST', body, signal });
}

export async function submitEvidence(file: File, caption: string, getToken: () => Promise<string>, signal: AbortSignal) {
  validateFile(file);
  const token = await getToken();
  signal.throwIfAborted();
  const ticket = ticketSchema.parse(await mutate('/uploads/sign', token, { mime: file.type, bytes: file.size }, signal));
  const asset = z.object({ public_id: z.literal(ticket.fields.public_id) }).parse(
    await uploadToProvider(ticket.uploadUrl, ticket.fields, file, signal));
  return postSchema.parse(await mutate('/posts', token, { caption, publicId: asset.public_id }, signal));
}

export async function setVerification(post: string, verified: boolean, token: string, signal: AbortSignal) {
  return postSchema.parse(await mutate('/posts/' + encodeURIComponent(post) + '/verification',
    token, { verified }, signal, 'PATCH'));
}
