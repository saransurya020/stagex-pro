import { expect, test } from '@playwright/test';
import { openApp } from './helpers';

test('loads the LED planner without uncaught page errors or horizontal overflow', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await openApp(page);

  await expect(page.getByText('LED Parameters')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Redo' })).toBeDisabled();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow, 'page should not have document-level horizontal overflow').toBe(false);
  expect(pageErrors).toEqual([]);
});
