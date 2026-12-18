import { createServer } from 'node:http';
import { S3Client } from '@aws-sdk/client-s3';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import mongoose from 'mongoose';
import { z } from 'zod';
import { createApi } from './app';
import { mongoPosts, Post } from './posts';
import { createR2Storage } from './storage';
import { createTickets } from './tickets';

const env = z.object({
  API_HOST: z.string().min(1).default('127.0.0.1'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  APP_ORIGIN: z.url({ protocol: /^https?$/ }).transform((value) => new URL(value).origin),
  FIREBASE_PROJECT_ID: z.string().min(1),
  MONGODB_URI: z.string().startsWith('mongodb://'),
  R2_ACCOUNT_ID: z.string().regex(/^[0-9a-f]{32}$/),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  R2_STAGING_BUCKET: z.string().regex(/^[a-z0-9-]{3,63}$/),
  R2_MEDIA_BUCKET: z.string().regex(/^[a-z0-9-]{3,63}$/),
  R2_CDN_BASE_URL: z.url({ protocol: /^https$/ }).refine((value) => {
    const url = new URL(value);
    return !url.search && !url.hash && !url.username && !url.password;
  }),
  UPLOAD_TICKET_SECRET: z.string().min(32),
}).parse(process.env);

const parameters = new URLSearchParams(env.MONGODB_URI.split('?')[1]);
for (const [name, value] of parameters) {
  if (name.toLowerCase() === 'authmechanism' && !['SCRAM-SHA-256', 'SCRAM-SHA-1'].includes(value)) {
    throw new Error('Use a standard MongoDB URI with SCRAM authentication.');
  }
}
const client = new S3Client({
  endpoint: 'https://' + env.R2_ACCOUNT_ID + '.r2.cloudflarestorage.com',
  region: 'auto',
  forcePathStyle: true,
  requestChecksumCalculation: 'WHEN_REQUIRED',
  credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY },
});
const firebase = getAuth(initializeApp({ credential: applicationDefault(), projectId: env.FIREBASE_PROJECT_ID }));
const app = createApi({
  verifyToken: (token) => firebase.verifyIdToken(token),
  posts: mongoPosts,
  storage: createR2Storage(client, env.R2_STAGING_BUCKET, env.R2_MEDIA_BUCKET, env.R2_CDN_BASE_URL),
  tickets: createTickets(env.UPLOAD_TICKET_SECRET),
  browserOrigin: env.APP_ORIGIN,
});
await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5_000 });
await Post.init();
const server = createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, app);
server.listen(env.API_PORT, env.API_HOST);
