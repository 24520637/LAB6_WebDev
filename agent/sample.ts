import { build, preview } from 'vite';
import { sampleOrigin } from './browser-qa';

// Isolate the browser QA run from credentials or live API overrides in local env files.
for (const name of [
  'VITE_API_BASE_URL', 'VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_PUSHER_KEY', 'VITE_PUSHER_CLUSTER',
]) process.env[name] = '';
const url = new URL(sampleOrigin);
await build({ build: { outDir: '.qa-sample', emptyOutDir: true } });
const server = await preview({
  build: { outDir: '.qa-sample' },
  preview: { host: url.hostname, port: Number(url.port), strictPort: true },
});
server.printUrls();
