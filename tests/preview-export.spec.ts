import { expect, test } from '@playwright/test';
import { hoverMainDisplay, openApp } from './helpers';

test('3D stage renders an accessible live display preview', async ({ page }) => {
  await openApp(page);
  await hoverMainDisplay(page);
  await page.getByTitle('Edit LED Display').click();
  const preview = page.getByRole('img', { name: /CENTER LED display/ });
  await expect(preview).toBeVisible();
  await page.getByRole('button', { name: 'REAR' }).click();
  await expect(page.getByRole('img', { name: /rear view/ })).toBeVisible();
  await page.getByTitle('Reset Camera').click();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
});

test('export panel offers production files and can close cleanly', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Export & Share' }).click();
  await expect(page.getByText('Export Production Deliverables')).toBeVisible();
  await expect(page.getByRole('button', { name: /PNG Pixel Map/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Resolume Arena Screen Setup/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Rental House BOM/ })).toBeVisible();
  await page.getByText('Export Production Deliverables').locator('..').getByRole('button').click();
  await expect(page.getByText('Export Production Deliverables')).toHaveCount(0);
});
