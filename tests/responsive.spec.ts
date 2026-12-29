import { expect, test } from '@playwright/test';
import { openApp } from './helpers';

for (const viewport of [{ width: 1366, height: 768 }, { width: 1024, height: 768 }, { width: 390, height: 844 }]) {
  test(`keeps primary navigation and workspace mounted at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openApp(page);
    await expect(page.getByRole('button', { name: /2D Pixel Map/ })).toBeVisible();
    await expect(page.locator('canvas').first()).toBeVisible();
  });
}
