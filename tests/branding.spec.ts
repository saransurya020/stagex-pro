import { expect, test } from '@playwright/test';
import { openApp } from './helpers';

test('STAGEX PRO brand logo, home action, browser metadata, and app icon are connected', async ({ page }) => {
  await openApp(page);
  const homeLogo = page.getByRole('link', { name: 'STAGEX PRO home' }).first();
  await expect(homeLogo).toBeVisible();
  await expect(page).toHaveTitle('STAGEX PRO | LED Pixel Mapping');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/brand/stagex-pro-app-icon.svg');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');

  const widths = await page.locator('.stagex-logo-full, .stagex-logo-compact').evaluateAll((images) => images.map((image) => (image as HTMLImageElement).naturalWidth));
  expect(widths.length).toBe(2);
  expect(widths.every((width) => width > 0)).toBe(true);

  await page.getByRole('button', { name: /3D Stage/ }).click();
  await expect(page).toHaveTitle('STAGEX PRO | 3D Stage Design');
  await homeLogo.click();
  await expect(page.getByText('LED Parameters')).toBeVisible();
  await expect(page).toHaveTitle('STAGEX PRO | LED Pixel Mapping');
});
