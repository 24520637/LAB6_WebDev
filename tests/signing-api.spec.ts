import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { S3Client } from '@aws-sdk/client-s3';
import { expect, test } from '@playwright/test';
import { createApi } from '../server/app';
import { createR2Storage } from '../server/storage';
import { createTickets } from '../server/tickets';
import { uploadGrantSchema } from '../shared/media';

test('Express signing returns 401 for guests, 400 for invalid metadata and 200 for a bounded R2 grant',
  async ({ request }, testInfo) => {
    const signer = new S3Client({
      region: 'auto', endpoint: 'https://fixture.r2.cloudflarestorage.com', forcePathStyle: true,
      requestChecksumCalculation: 'WHEN_REQUIRED',
      credentials: { accessKeyId: 'fixture-access-key', secretAccessKey: 'fixture-secret-key' },
    });
    const app = createApi({
      browserOrigin: 'http://localhost:5173',
      verifyToken: async (token) => {
        if (token !== 'signed-in-fixture') throw new Error('Invalid fixture token');
        return { uid: 'viewer' };
      },
      posts: {
        list: async () => [],
        findUpload: async () => null,
        create: async () => { throw new Error('Signing must not create a post.'); },
        verify: async () => null,
      },
      storage: createR2Storage(signer, 'staging', 'publication', 'https://cdn.example.test'),
      tickets: createTickets('sample-signing-api-test-secret-not-for-use'),
    });
    const server = app.listen(0, '127.0.0.1');
    if (!server.listening) await once(server, 'listening');
    try {
      const endpoint = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api/v2/media/sign';
      const headers = { Authorization: 'Bearer signed-in-fixture' };
      const guest = await request.post(endpoint, { data: { mime: 'image/png', bytes: 120 } });
      const oversized = await request.post(endpoint, { headers, data: { mime: 'image/png', bytes: 5 * 1024 * 1024 + 1 } });
      const signed = await request.post(endpoint, { headers, data: { mime: 'image/png', bytes: 120 } });
      expect(guest.status()).toBe(401);
      expect(oversized.status()).toBe(400);
      expect(signed.status()).toBe(200);
      const grant = uploadGrantSchema.parse(await signed.json());
      const query = new URL(grant.uploadUrl).searchParams;
      const expires = query.get('X-Amz-Expires');
      const signedHeaders = query.get('X-Amz-SignedHeaders');
      expect(expires).toBe('120');
      expect(signedHeaders?.split(';')).toEqual(expect.arrayContaining(['content-type', 'content-length', 'if-none-match']));
      await testInfo.attach('Observed signing responses (fixture credentials)', {
        contentType: 'application/json',
        body: JSON.stringify({
          endpoint: '/api/v2/media/sign', guest: guest.status(), oversized: oversized.status(),
          signed: signed.status(), expiresSeconds: Number(expires), signedHeaders,
        }, null, 2),
      });
    } finally {
      signer.destroy();
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  });
