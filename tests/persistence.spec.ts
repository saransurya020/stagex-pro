import { expect, test } from '@playwright/test';
import { openApp } from './helpers';

test('save and load project preserve edited panel counts', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: /Data Routing/ }).click();
  const columns = page.getByLabel('Columns');
  await columns.fill('9');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await columns.fill('7');
  await page.getByRole('button', { name: 'Load', exact: true }).click();
  await expect(page.getByLabel('Columns')).toHaveValue('9');
});
