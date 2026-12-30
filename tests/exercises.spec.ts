import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('mounts a clean evidence feed with keyboard controls and stable, shareable post links', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) errors.push(message.text());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Evidence feed' })).toBeVisible();
  const prevStory = page.getByRole('button', { name: 'Previous story' });
  const nextStory = page.getByRole('button', { name: 'Next story' });
  await expect(prevStory).toBeDisabled();
  await expect(nextStory).toBeEnabled();
  await nextStory.click();
  await expect(prevStory).toBeEnabled();
  await expect(page.locator('.story-status')).toContainText('Incident 2 of 3');
  await prevStory.click();
  await expect(prevStory).toBeDisabled();
  await expect(page.locator('article')).toHaveCount(2);
  const post = page.locator('#post-sample-2');
  const like = post.getByRole('button', { name: 'Like post by Community Desk' });
  await like.focus();
  await like.press('Enter');
  await expect(post.getByRole('button', { name: 'Liked post by Community Desk' }))
    .toHaveAttribute('aria-pressed', 'true');
  await expect(post.getByRole('link', { name: /08:30/ })).toHaveAttribute('href', '#post-sample-2');
  await expect(post.getByRole('button', { name: /Verify/ })).toBeDisabled();
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await post.getByRole('button', { name: 'Share post by Community Desk' }).click();
  await expect(post.getByRole('status')).toHaveText('Post link copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('#post-sample-2');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('native auth dialog accepts keyboard submission and reports schema errors', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Sign in', exact: true });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Sign in' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Email').fill('reader@example.com');
  await dialog.getByLabel('Password').fill('x');
  await dialog.getByLabel('Password').press('Enter');
  await expect(dialog.getByRole('alert')).toHaveText('Use at least six characters.');
  expect((await new AxeBuilder({ page }).include('dialog').analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('narrow feed has no page overflow or axe WCAG A/AA violations', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Stories' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations).toEqual([]);
});
