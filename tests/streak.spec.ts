import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('Man Dan FC tracker updates losing streak, resets on win, and passes WCAG 2.2 AA', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) errors.push(message.text());
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Man Dan FC Crisis & Table Tracker' })).toBeVisible();
  await expect(page.getByTestId('losing-streak')).toHaveText('4');
  await expect(page.getByTestId('relegation-status')).toContainText('2nd from bottom');
  await expect(page.getByTestId('safety-delta')).toHaveText('-4 pts');

  await page.getByRole('button', { name: 'Record defeat' }).click();
  await expect(page.getByTestId('losing-streak')).toHaveText('5');

  await page.getByRole('button', { name: 'Record win' }).click();
  await expect(page.getByTestId('losing-streak')).toHaveText('0');
  await expect(page.getByTestId('safety-delta')).toHaveText('-1 pts');

  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(axe.violations).toEqual([]);
  expect(errors).toEqual([]);
});
