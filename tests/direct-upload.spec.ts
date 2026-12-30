import { expect, test } from '@playwright/test';
import { join } from 'node:path';

const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+iM5sAAAAASUVORK5CYII=', 'base64');
const appOrigin = 'http://127.0.0.1:4174';
const uploadUrl = 'https://fixture.r2.cloudflarestorage.com/staging/demo?signature=fixture';
const mediaUrl = 'https://cdn.example.test/posts/demo';

test('uploads evidence directly and publishes only after storage succeeds', async ({ page }) => {
  const now = Math.floor(Date.now() / 1000);
  const encode = (data: object) => Buffer.from(JSON.stringify(data)).toString('base64url');
  const token = encode({ alg: 'RS256' }) + '.' + encode({
    sub: 'viewer', iat: now, exp: now + 3600, firebase: { sign_in_provider: 'password' },
  }) + '.fixture';
  const ordering: string[] = [];
  let releaseStorage!: () => void;
  const storageGate = new Promise<void>((resolve) => { releaseStorage = resolve; });

  await page.route('https://identitytoolkit.googleapis.com/**', async (route) => {
    if (route.request().url().includes('accounts:lookup')) {
      await route.fulfill({ json: { users: [{ localId: 'viewer', email: 'reader@example.com' }] } });
    } else {
      await route.fulfill({ json: { localId: 'viewer', email: 'reader@example.com',
        idToken: token, refreshToken: 'fixture', expiresIn: '3600' } });
    }
  });
  await page.route(appOrigin + '/api/v2/**', async (route) => {
    const request = route.request();
    if (request.method() === 'GET') {
      await route.fulfill({ json: { posts: [], stories: [] } });
      return;
    }
    expect(request.headers()['authorization']).toBe('Bearer ' + token);
    if (request.url().endsWith('/media/sign')) {
      ordering.push('sign');
      expect(request.postDataJSON()).toEqual({ mime: 'image/png', bytes: image.length });
      await route.fulfill({ json: { uploadUrl, mediaUrl, ticket: 'fixture-ticket',
        headers: { 'Content-Type': 'image/png', 'If-None-Match': '*' } } });
    } else {
      ordering.push('finalize');
      expect(request.postDataJSON()).toEqual({ caption: 'Round 3 screenshot', mediaUrl, ticket: 'fixture-ticket' });
      await route.fulfill({ status: 201, json: { _id: 'demo', author: 'Viewer', caption: 'Round 3 screenshot',
        imageUrl: mediaUrl, createdAt: '2026-12-18T08:00:00Z', verified: false } });
    }
  });
  await page.route(uploadUrl, async (route) => {
    const request = route.request();
    const headers = {
      'Access-Control-Allow-Origin': appOrigin,
      'Access-Control-Allow-Methods': 'PUT',
      'Access-Control-Allow-Headers': 'content-type, if-none-match',
    };
    if (request.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    ordering.push('PUT');
    expect(request.method()).toBe('PUT');
    expect(request.headers()['authorization']).toBeUndefined();
    expect(request.headers()['if-none-match']).toBe('*');
    expect(request.postDataBuffer()).toEqual(image);
    await storageGate;
    await route.fulfill({ status: 204, headers });
  });
  await page.route(mediaUrl, (route) => route.fulfill({ contentType: 'image/png', body: image }));

  await page.goto(appOrigin);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const auth = page.getByRole('dialog', { name: 'Sign in' });
  await auth.getByLabel('Email').fill('reader@example.com');
  await auth.getByLabel('Password').fill('fixture-password');
  await auth.getByRole('button', { name: 'Sign in' }).click();
  await expect(auth).toBeHidden();
  await page.getByLabel('Description').fill('Round 3 screenshot');
  await page.getByLabel('Evidence image').setInputFiles({ name: 'round.png', mimeType: 'image/png', buffer: image });
  await page.getByRole('button', { name: 'Publish evidence' }).click();
  const evidence = process.env.LAB6_CAPTURE_EVIDENCE;
  try {
    await expect(page.getByRole('progressbar', { name: 'Evidence upload progress' })).toBeVisible();
    await expect.poll(() => ordering).toEqual(['sign', 'PUT']);
    const optimistic = page.locator('article[data-optimistic="true"]');
    await expect(optimistic).toHaveCount(1);
    await expect(optimistic).toContainText('Round 3 screenshot');
    await expect(optimistic).toHaveAttribute('aria-busy', 'true');
    if (evidence) await page.screenshot({ path: join(evidence, 'ex-1-1-direct-upload-progress.png'), fullPage: true });
  } finally {
    releaseStorage();
  }
  await expect(page.locator('article[data-optimistic="true"]')).toHaveCount(0);
  await expect(page.locator('#post-demo')).toContainText('Round 3 screenshot');
  await expect(page.getByText('Evidence published.')).toBeVisible();
  expect(ordering).toEqual(['sign', 'PUT', 'finalize']);
  if (evidence) await page.screenshot({ path: join(evidence, 'ex-1-1-published-evidence.png'), fullPage: true });
});

test('rolls back the optimistic evidence card when direct storage upload fails', async ({ page }) => {
  const now = Math.floor(Date.now() / 1000);
  const encode = (data: object) => Buffer.from(JSON.stringify(data)).toString('base64url');
  const token = encode({ alg: 'RS256' }) + '.' + encode({
    sub: 'viewer', iat: now, exp: now + 3600, firebase: { sign_in_provider: 'password' },
  }) + '.fixture';

  await page.route('https://identitytoolkit.googleapis.com/**', async (route) => {
    if (route.request().url().includes('accounts:lookup')) {
      await route.fulfill({ json: { users: [{ localId: 'viewer', email: 'reader@example.com' }] } });
    } else {
      await route.fulfill({ json: { localId: 'viewer', email: 'reader@example.com',
        idToken: token, refreshToken: 'fixture', expiresIn: '3600' } });
    }
  });
  await page.route(appOrigin + '/api/v2/**', async (route) => {
    const request = route.request();
    if (request.method() === 'GET') {
      await route.fulfill({ json: { posts: [], stories: [] } });
      return;
    }
    await route.fulfill({ json: { uploadUrl, mediaUrl, ticket: 'fixture-ticket',
      headers: { 'Content-Type': 'image/png', 'If-None-Match': '*' } } });
  });
  await page.route(uploadUrl, async (route) => {
    const headers = {
      'Access-Control-Allow-Origin': appOrigin,
      'Access-Control-Allow-Methods': 'PUT',
      'Access-Control-Allow-Headers': 'content-type, if-none-match',
    };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    await route.fulfill({ status: 500, headers });
  });

  await page.goto(appOrigin);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const auth = page.getByRole('dialog', { name: 'Sign in' });
  await auth.getByLabel('Email').fill('reader@example.com');
  await auth.getByLabel('Password').fill('fixture-password');
  await auth.getByRole('button', { name: 'Sign in' }).click();
  await expect(auth).toBeHidden();
  await page.getByLabel('Description').fill('Failed upload test');
  await page.getByLabel('Evidence image').setInputFiles({ name: 'round.png', mimeType: 'image/png', buffer: image });
  await page.getByRole('button', { name: 'Publish evidence' }).click();
  await expect(page.getByText('Storage rejected the image. Try again.')).toBeVisible();
  await expect(page.locator('article')).toHaveCount(0);
});
