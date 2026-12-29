import { expect, test } from '@playwright/test';
import { openApp } from './helpers';

test('switches between 2D, 3D stage, and data routing views', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: /3D Stage/ }).click();
  await expect(page.getByText('Object library')).toBeVisible();
  await expect(page.getByRole('button', { name: 'CENTER', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'IMAG Left Wing', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Data Routing/ }).click();
  await expect(page.getByText(/SURFACE ENGINEERING/)).toBeVisible();
  await page.getByRole('button', { name: /2D Pixel Map/ }).click();
  await expect(page.getByText('LED Parameters')).toBeVisible();
});
