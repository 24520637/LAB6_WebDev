import { Readable } from 'node:stream';
import { S3Client, CopyObjectCommand, GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { afterEach, expect, it, vi } from 'vitest';
import { createR2Storage, assertImageSignature } from './storage';
import { createTickets } from './tickets';

const png = Buffer.from('89504e470d0a1a0a00000000', 'hex');
const metadata = { mime: 'image/png', bytes: png.length } as const;
const client = new S3Client({
  region: 'auto', endpoint: 'https://fixture.r2.cloudflarestorage.com', forcePathStyle: true,
  requestChecksumCalculation: 'WHEN_REQUIRED', credentials: { accessKeyId: 'fixture', secretAccessKey: 'fixture' },
});
const storage = createR2Storage(client, 'staging', 'publication', 'https://cdn.example.test');

afterEach(() => vi.restoreAllMocks());

it('signs a private R2 PUT with a two-minute lifetime and bound metadata', async () => {
  const grant = await storage.sign('fixture', metadata);
  const url = new URL(grant.uploadUrl);
  expect(url.pathname).toBe('/staging/incoming/fixture');
  expect(url.searchParams.get('X-Amz-Expires')).toBe('120');
  expect(url.searchParams.get('X-Amz-SignedHeaders')?.split(';')).toEqual(
    expect.arrayContaining(['content-length', 'content-type', 'if-none-match', 'host']));
  expect(grant.headers).toEqual({ 'Content-Type': 'image/png', 'If-None-Match': '*' });
  expect(grant.mediaUrl).toBe('https://cdn.example.test/posts/fixture');
});

it('checks only an image prefix and conditionally copies the inspected object', async () => {
  const send = vi.spyOn(client, 'send');
  send.mockResolvedValueOnce({ ContentType: 'image/png', ContentLength: png.length, ETag: '"etag"' } as never);
  send.mockResolvedValueOnce({ $metadata: { httpStatusCode: 206 }, ContentLength: png.length,
    Body: { transformToByteArray: async () => png } } as never);
  send.mockResolvedValueOnce({} as never);

  await storage.publish('fixture', metadata);
  const commands = send.mock.calls.map(([command]) => command);
  expect(commands[0]).toBeInstanceOf(HeadObjectCommand);
  expect(commands[1]).toBeInstanceOf(GetObjectCommand);
  expect(commands[1]?.input).toMatchObject({ Range: 'bytes=0-11', IfMatch: '"etag"' });
  expect(commands[2]).toBeInstanceOf(CopyObjectCommand);
  expect(commands[2]?.input).toMatchObject({ Bucket: 'publication', Key: 'posts/fixture',
    CopySource: 'staging/incoming/fixture', CopySourceIfMatch: '"etag"', ContentType: 'image/png' });
});

it('rejects mismatched metadata and never copies the object', async () => {
  const send = vi.spyOn(client, 'send').mockResolvedValueOnce({
    ContentType: 'image/png', ContentLength: png.length + 1, ETag: '"etag"',
  } as never);
  await expect(storage.publish('fixture', metadata)).rejects.toMatchObject({ status: 400 });
  expect(send).toHaveBeenCalledOnce();
});

it('closes an unexpectedly unbounded Node response without copying', async () => {
  const body = Readable.from([png]);
  const send = vi.spyOn(client, 'send');
  send.mockResolvedValueOnce({ ContentType: 'image/png', ContentLength: png.length, ETag: '"etag"' } as never);
  send.mockResolvedValueOnce({ $metadata: { httpStatusCode: 200 }, ContentLength: png.length, Body: body } as never);
  await expect(storage.publish('fixture', metadata)).rejects.toThrow('bounded image prefix');
  expect(body.destroyed).toBe(true);
  expect(send).toHaveBeenCalledTimes(2);
});

it('recognizes PNG, JPEG and WebP headers and rejects a signature mismatch', () => {
  expect(() => assertImageSignature(png, 'image/png')).not.toThrow();
  expect(() => assertImageSignature(Buffer.from('ffd8ff', 'hex'), 'image/jpeg')).not.toThrow();
  expect(() => assertImageSignature(Buffer.from('RIFF\u0000\u0000\u0000\u0000WEBP'), 'image/webp')).not.toThrow();
  expect(() => assertImageSignature(png, 'image/jpeg')).toThrow('signature');
});

it('binds upload tickets to their owner and expiration', () => {
  let now = 1_000;
  const tickets = createTickets('example-fixture-secret-for-unit-tests', () => now);
  const issued = tickets.issue('owner', metadata);
  expect(tickets.verify(issued.ticket, 'owner')).toMatchObject({ id: issued.id, ...metadata });
  expect(() => tickets.verify(issued.ticket, 'other')).toThrow('another account');
  expect(() => tickets.verify('invalid.' + issued.ticket.split('.')[1], 'owner')).toThrow('Invalid upload ticket');
  now += 15 * 60_000;
  expect(() => tickets.verify(issued.ticket, 'owner')).toThrow('expired');
});
